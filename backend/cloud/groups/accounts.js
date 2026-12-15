const C = require('../generated/constants');
const db = require('../core/db');
const E = require('../core/errors');
const V = require('../core/validate');
const { requireUser, ownerAcl } = require('../core/auth');
const pto = require('../lib/pto');
const { todayIn } = require('../lib/dates');

const PAGE = 25;
const zoneOf = (user) => user.get('timezone') || C.USER_DEFAULTS.timezone;

const ownedTrips = async (user) => (await db.all(db.query('Trip', { owner: user })))
  .map((t) => ({ id: t.id, ptoDays: t.get('ptoDays'), status: t.get('status'), startDate: t.get('startDate'), endDate: t.get('endDate') }));

Parse.Cloud.define('getProfileSummary', async (request) => {
  const user = requireUser(request);
  const trips = await ownedTrips(user);
  const today = todayIn(zoneOf(user));
  const annual = user.get('ptoAnnualDays') ?? C.USER_DEFAULTS.ptoAnnualDays;
  const live = trips.filter((t) => t.status !== 'cancelled');
  return {
    pto: { year: Number(today.slice(0, 4)), ...pto.balance(annual, trips, Number(today.slice(0, 4))) },
    ptoCapPerTrip: user.get('ptoCapPerTrip') ?? C.USER_DEFAULTS.ptoCapPerTrip,
    trips: {
      total: trips.length,
      upcoming: live.filter((t) => t.startDate >= today).length,
      past: live.filter((t) => t.endDate < today).length,
      cancelled: trips.length - live.length,
    },
  };
});

Parse.Cloud.define('updateSettings', async (request) => {
  const user = requireUser(request);
  const p = request.params;
  const o = { optional: true };
  const changes = V.compact({
    displayName: V.str(p, 'displayName', { ...o, max: 60 }),
    timezone: V.str(p, 'timezone', { ...o, max: 60 }),
    ptoAnnualDays: V.int(p, 'ptoAnnualDays', { ...o, min: C.PTO_ANNUAL_RANGE[0], max: C.PTO_ANNUAL_RANGE[1] }),
    ptoCapPerTrip: V.int(p, 'ptoCapPerTrip', { ...o, min: C.PTO_CAP_RANGE[0], max: C.PTO_CAP_RANGE[1] }),
    homeAirportIatas: V.list(p, 'homeAirportIatas', { ...o, max: C.AIRPORTS.max, of: V.isIata }),
    notificationsEnabled: V.bool(p, 'notificationsEnabled', o),
  });
  if (changes.timezone && !V.isTimeZone(changes.timezone)) throw E.VALIDATION('timezone is not recognized');
  if (changes.homeAirportIatas) {
    const found = await new Parse.Query('Airport').containedIn('iata', changes.homeAirportIatas).find(db.MASTER);
    if (found.length !== new Set(changes.homeAirportIatas).size) throw E.VALIDATION('homeAirportIatas has an unknown airport');
  }
  await db.save(user, { ...changes, lastSeenAt: new Date() });
  return { updated: Object.keys(changes) };
});

const TOKEN = /^(Exponent|Expo)PushToken\[[^\]\s]{1,200}\]$/;

Parse.Cloud.define('registerPushToken', async (request) => {
  const user = requireUser(request);
  const token = V.str(request.params, 'token', { max: 250 });
  if (!TOKEN.test(token)) throw E.VALIDATION('token is not an Expo push token');
  const platform = V.oneOf(request.params, 'platform', { values: ['ios', 'android'] });
  const fields = { user, platform, active: true, lastSeenAt: new Date() };
  const { object, created } = await db.createUnique('PushToken', { token }, fields, ownerAcl(user));
  if (!created) { object.setACL(ownerAcl(user)); await db.save(object, fields); }
  return { registered: true };
});

Parse.Cloud.define('unregisterPushToken', async (request) => {
  const user = requireUser(request);
  const token = V.str(request.params, 'token', { max: 250 });
  const row = await db.first('PushToken', { token, user });
  if (row) await db.save(row, { active: false });
  return { registered: false };
});

Parse.Cloud.define('listNotifications', async (request) => {
  const user = requireUser(request);
  const page = V.int(request.params, 'page', { optional: true, max: 1000 }) || 0;
  const rows = await db.query('Notification', { user }).descending('createdAt').skip(page * PAGE).limit(PAGE + 1).find(db.MASTER);
  const unread = await db.query('Notification', { user }).doesNotExist('readAt').count(db.MASTER);
  return { items: rows.slice(0, PAGE).map(db.json), page, hasMore: rows.length > PAGE, unread };
});

Parse.Cloud.define('markNotificationsRead', async (request) => {
  const user = requireUser(request);
  const ids = V.list(request.params, 'ids', { min: 1, max: 100, of: (x) => typeof x === 'string' });
  const rows = await db.query('Notification', { user }).containedIn('objectId', ids).doesNotExist('readAt').find(db.MASTER);
  rows.forEach((r) => r.set('readAt', new Date()));
  await Parse.Object.saveAll(rows, db.MASTER);
  return { marked: rows.length };
});

const destinationBySlug = async (slug) => {
  const d = await db.first('Destination', { slug });
  if (!d || d.get('active') === false) throw E.NOT_FOUND('Destination not found');
  return d;
};

Parse.Cloud.define('toggleFavorite', async (request) => {
  const user = requireUser(request);
  const slug = V.str(request.params, 'slug', { max: 80 });
  await destinationBySlug(slug);
  const existing = await db.query('Favorite', { user, destinationSlug: slug }).find(db.MASTER);
  if (existing.length) { await db.destroy(existing); return { favorite: false }; }
  await db.createUnique('Favorite', { user, destinationSlug: slug }, {}, ownerAcl(user));
  return { favorite: true };
});

Parse.Cloud.define('listFavorites', async (request) => {
  const user = requireUser(request);
  return (await db.all(db.query('Favorite', { user }))).map((f) => f.get('destinationSlug'));
});

// Public.
Parse.Cloud.define('getVisaNote', async (request) => {
  const d = await destinationBySlug(V.str(request.params, 'slug', { max: 80 }));
  return {
    isInternational: !!d.get('isInternational'),
    note: d.get('visaNote') || null, url: d.get('visaUrl') || null, checkedOn: d.get('visaCheckedOn') || null,
  };
});

module.exports = { ownedTrips, zoneOf, destinationBySlug };
