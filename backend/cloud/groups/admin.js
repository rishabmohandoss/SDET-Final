// Group G. Every function checks the Admin role; every change writes AdminActionLog.
const C = require('../generated/constants');
const db = require('../core/db');
const E = require('../core/errors');
const V = require('../core/validate');
const { requireAdmin, requireMaster, isAdmin, userPointer } = require('../core/auth');
const { compareWithNager } = require('../lib/holidays');
const nager = require('../services/nager');
const { getSetting, setSetting } = require('../core/settings');
const { createNotification } = require('../core/notify');
const push = require('../core/push');
const K = require('../lib/dedupe');
const D = require('../lib/dates');

const PAGE = 50;
const log = (admin, action, targetType, targetId, details = {}) =>
  db.create('AdminActionLog', { admin, action, targetType, targetId, details }, new Parse.ACL());
const pageOf = (request) => V.int(request.params, 'page', { optional: true, max: 10000 }) || 0;
const users = () => new Parse.Query(Parse.User);

Parse.Cloud.define('adminGetDashboard', async (request) => {
  await requireAdmin(request);
  const now = Date.now();
  const mid = new Date(now - 30 * D.DAY);
  const start = new Date(now - 60 * D.DAY);
  const compare = async (make, field) => {
    const [total, current, previous] = await Promise.all([
      make().count(db.MASTER),
      make().greaterThanOrEqualTo(field, mid).count(db.MASTER),
      make().greaterThanOrEqualTo(field, start).lessThan(field, mid).count(db.MASTER),
    ]);
    return { total, last30: current, previous30: previous };
  };
  return {
    users: await compare(users, 'createdAt'),
    trips: await compare(() => db.query('Trip'), 'createdAt'),
    notificationsSent: await compare(() => new Parse.Query('Notification').exists('sentAt'), 'sentAt'),
  };
});

Parse.Cloud.define('adminListUsers', async (request) => {
  await requireAdmin(request);
  const page = pageOf(request);
  const search = V.str(request.params, 'search', { optional: true, max: 60 });
  const q = users().descending('createdAt').skip(page * PAGE).limit(PAGE);
  if (search) q.contains('username', search);
  const rows = await q.find(db.MASTER);
  return {
    page, total: await (search ? users().contains('username', search) : users()).count(db.MASTER),
    users: rows.map((u) => ({
      id: u.id, username: u.get('username'), email: u.get('email'), displayName: u.get('displayName'),
      isDisabled: !!u.get('isDisabled'), disabledReason: u.get('disabledReason'), createdAt: u.createdAt, lastSeenAt: u.get('lastSeenAt'),
    })),
  };
});

Parse.Cloud.define('adminSetUserDisabled', async (request) => {
  const admin = await requireAdmin(request);
  const p = request.params;
  const userId = V.str(p, 'userId');
  const disabled = V.bool(p, 'disabled');
  const reason = V.str(p, 'reason', { optional: !disabled, max: 200 });
  if (userId === admin.id) throw E.VALIDATION('You cannot disable yourself');
  const target = await users().equalTo('objectId', userId).first(db.MASTER);
  if (!target) throw E.NOT_FOUND('User not found');
  if (disabled && await isAdmin(target)) throw E.FORBIDDEN('Remove the Admin role before disabling an admin');
  await db.save(target, { isDisabled: disabled, disabledReason: disabled ? reason : '' });
  if (disabled) await db.destroy(await db.all(db.query('_Session', { user: userPointer(userId) })));
  await log(admin, disabled ? 'disable_user' : 'enable_user', '_User', userId, { reason });
  return { userId, disabled };
});

Parse.Cloud.define('adminListTrips', async (request) => {
  await requireAdmin(request);
  const page = pageOf(request);
  const rows = await db.query('Trip').descending('createdAt').include('owner').skip(page * PAGE).limit(PAGE).find(db.MASTER);
  return {
    page, total: await db.query('Trip').count(db.MASTER),
    trips: rows.map((t) => ({
      id: t.id, title: t.get('title'), destinationSlug: t.get('destinationSlug'), startDate: t.get('startDate'),
      endDate: t.get('endDate'), status: t.get('status'), ownerId: t.get('owner').id, ownerUsername: t.get('owner').get('username'),
    })),
  };
});

const audienceIds = async (audience) => {
  const active = (await users().notEqualTo('isDisabled', true).select('objectId').findAll(db.MASTER)).map((u) => u.id);
  if (audience === 'all') return active;
  if (audience === 'test devices') {
    // "Test devices" are the devices of admins.
    const role = await db.first('_Role', { name: 'Admin' });
    return role ? (await role.getUsers().query().findAll(db.MASTER)).map((u) => u.id) : [];
  }
  const withTrip = new Set((await db.all(db.query('TripMember', { status: 'accepted' }))).map((m) => m.get('user').id));
  return active.filter((id) => withTrip.has(id) === (audience === 'has trip'));
};

Parse.Cloud.define('adminSendPush', async (request) => {
  const admin = await requireAdmin(request);
  const p = request.params;
  const audience = V.oneOf(p, 'audience', { values: ['all', 'has trip', 'no trip yet', 'test devices'] });
  const title = V.str(p, 'title', { max: 50 });
  const body = V.str(p, 'body', { max: 150 });
  const broadcastId = `${Date.now().toString(36)}${admin.id}`;
  const ids = await audienceIds(audience);
  const created = [];
  for (const userId of ids) {
    const r = await createNotification({ userId, type: 'admin_broadcast', title, body, dedupeKey: K.broadcast(broadcastId, userId), send: false });
    if (r.created) created.push(r.notification);
  }
  const result = await push.deliver(created, 'adminSendPush');
  await log(admin, 'send_push', 'Notification', broadcastId, { audience, title, body, recipients: created.length, ...result });
  return { recipients: created.length, ...result };
});

const summarize = (service, rows) => {
  const ok = rows.filter((r) => r.get('ok')).length;
  const successRate = rows.length ? ok / rows.length : null;
  return {
    service, calls: rows.length, successRate,
    averageMs: rows.length ? Math.round(rows.reduce((s, r) => s + r.get('durationMs'), 0) / rows.length) : null,
    flagged: successRate !== null && successRate < C.SERVICE_SUCCESS_FLOOR,
  };
};

Parse.Cloud.define('adminGetApiMonitoring', async (request) => {
  await requireAdmin(request);
  const since = D.midnightIn('America/New_York');
  const rows = await db.all(new Parse.Query('ApiCallLog').greaterThanOrEqualTo('createdAt', since));
  const services = [...new Set(rows.map((r) => r.get('service')))].sort();
  const items = await db.all(new Parse.Query('ItineraryItem').greaterThanOrEqualTo('createdAt', since));
  const failures = await new Parse.Query('ApiCallLog').equalTo('ok', false).descending('createdAt').limit(20).find(db.MASTER);
  return {
    since,
    services: services.map((s) => summarize(s, rows.filter((r) => r.get('service') === s))),
    // Share of today's generated itinerary items that came from the rule based ranking.
    claudeFallbackRate: items.filter((i) => i.get('source')).length
      ? items.filter((i) => i.get('source') === 'fallback').length / items.filter((i) => i.get('source')).length : null,
    recentFailures: failures.map((f) => ({ service: f.get('service'), endpoint: f.get('endpoint'), statusCode: f.get('statusCode'), fnName: f.get('fnName'), at: f.createdAt })),
  };
});

const SETTING_CHECKS = {
  itineraryPerHour: (v) => Number.isInteger(v) && v >= 1 && v <= 1000,
  searchPerHour: (v) => Number.isInteger(v) && v >= 1 && v <= 1000,
  claudeDailyCallLimit: (v) => Number.isInteger(v) && v >= 0 && v <= 100000,
  claudeRankingEnabled: (v) => typeof v === 'boolean',
  windowSuggestionsEnabled: (v) => typeof v === 'boolean',
  windowWatch: (v) => typeof v === 'boolean',
};
const allSettings = async () => Object.fromEntries(await Promise.all(Object.keys(SETTING_CHECKS).map(async (k) => [k, await getSetting(k)])));

Parse.Cloud.define('adminGetSettings', async (request) => {
  await requireAdmin(request);
  return allSettings();
});

Parse.Cloud.define('adminUpdateSettings', async (request) => {
  const admin = await requireAdmin(request);
  const changes = V.obj(request.params, 'settings');
  for (const [k, v] of Object.entries(changes)) {
    if (!Object.prototype.hasOwnProperty.call(SETTING_CHECKS, k) || !SETTING_CHECKS[k](v)) throw E.VALIDATION(`Setting ${k} is unknown or out of range`);
  }
  const before = await allSettings();
  for (const [k, v] of Object.entries(changes)) {
    await setSetting(k, v);
    await log(admin, 'update_setting', 'AppSetting', k, { from: before[k], to: v });
  }
  return allSettings();
});

Parse.Cloud.define('adminListAuditLog', async (request) => {
  await requireAdmin(request);
  const page = pageOf(request);
  const rows = await db.query('AdminActionLog').descending('createdAt').include('admin').skip(page * PAGE).limit(PAGE).find(db.MASTER);
  return {
    page,
    entries: rows.map((r) => ({
      at: r.createdAt, admin: r.get('admin') && r.get('admin').get('username'), action: r.get('action'),
      targetType: r.get('targetType'), targetId: r.get('targetId'), details: r.get('details'),
    })),
  };
});

// Compares the Holiday table with Nager.Date. Reports differences and changes nothing.
Parse.Cloud.define('refreshHolidays', async (request) => {
  requireMaster(request);
  const year = V.int(request.params, 'year', { min: 2020, max: 2100 });
  const rows = (await db.all(db.query('Holiday', { year }))).map((r) => ({ key: r.get('key'), observedDate: r.get('observedDate') }));
  const differences = compareWithNager(rows, await nager.usHolidays(year, 'refreshHolidays'));
  return { year, checked: rows.length, differences };
});
