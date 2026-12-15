const C = require('./generated/constants');
const db = require('./core/db');
const V = require('./core/validate');
const push = require('./core/push');
const { createNotification } = require('./core/notify');
const { requireMaster } = require('./core/auth');
const D = require('./lib/dates');
const K = require('./lib/dedupe');
const W = require('./lib/weather');
const weather = require('./services/weather');

const DAILY_HOUR_UTC = 14;
const members = (trip) => db.all(db.query('TripMember', { trip, status: 'accepted' }));
const liveTrips = (from, to) => db.all(new Parse.Query('Trip')
  .greaterThanOrEqualTo('startDate', from).lessThanOrEqualTo('startDate', to).notEqualTo('status', 'cancelled'));

const removeDuplicateNotifications = async () => {
  const since = new Date(Date.now() - 40 * D.DAY);
  const rows = await db.all(new Parse.Query('Notification').greaterThanOrEqualTo('createdAt', since).select('dedupeKey'));
  rows.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  const extra = K.duplicates(rows, (r) => r.get('dedupeKey'));
  await db.destroy(extra);
  return extra.length;
};

const dailyTripReminders = async (today = D.todayIn('UTC')) => {
  const receipts = await push.checkReceipts('dailyTripReminders');
  const fresh = [];
  for (const offset of C.REMINDER_OFFSETS_DAYS) {
    const date = D.addDays(today, offset);
    for (const trip of await liveTrips(date, date)) {
      for (const m of await members(trip)) {
        const userId = m.get('user').id;
        const r = await createNotification({
          userId, type: 'trip_reminder', title: 'Trip reminder',
          body: `${trip.get('title')} starts ${offset === 1 ? 'tomorrow' : `in ${offset} days`}`,
          data: { tripId: trip.id, offset }, dedupeKey: K.tripReminder(trip.id, userId, offset), send: false,
        });
        if (r.created) fresh.push(r.notification);
      }
    }
  }
  await push.deliver(fresh, 'dailyTripReminders');
  // Housekeeping.
  const now = new Date();
  const expired = await new Parse.Query('APICache').lessThan('expiresAt', now).limit(1000).find(db.MASTER);
  const oldLogs = await new Parse.Query('ApiCallLog').lessThan('createdAt', new Date(now - C.API_LOG_RETENTION_DAYS * D.DAY)).limit(1000).find(db.MASTER);
  await db.destroy([...expired, ...oldLogs]);
  const duplicatesRemoved = await removeDuplicateNotifications();
  return { today, duplicatesRemoved, reminders: fresh.length, receipts, deletedCache: expired.length, deletedLogs: oldLogs.length };
};

const weatherCheck = async (today = D.todayIn('UTC')) => {
  const receipts = await push.checkReceipts('weatherCheck');
  const trips = await liveTrips(today, D.addDays(today, C.WEATHER.horizonDays - 1));
  const fresh = [];
  let changed = 0;
  let failed = 0;
  for (const trip of trips) {
    try {
      const destination = await db.first('Destination', { slug: trip.get('destinationSlug') });
      const days = await weather.forRange(destination.attributes, trip.get('startDate'), trip.get('endDate'), 'weatherCheck');
      if (!days.length) continue;
      const rainDays = days.filter((d) => d.rainy).map((d) => d.date);
      const signature = W.signature(rainDays);
      const previous = trip.get('lastWeatherSig');
      if (previous === signature) continue;
      await db.save(trip, { lastWeatherSig: signature, rainDays });
      if (!W.shouldAlert(previous, signature)) continue;
      changed += 1;
      // One alert per trip and signature, sent to the owner.
      const r = await createNotification({
        userId: trip.get('owner').id, type: 'weather_alert', title: 'Weather changed',
        body: rainDays.length ? `Rain now expected for ${trip.get('title')}: ${rainDays.join(', ')}` : `Rain is no longer expected for ${trip.get('title')}`,
        data: { tripId: trip.id, rainDays, canRegenerate: true }, dedupeKey: K.weather(trip.id, signature), send: false,
      });
      if (r.created) fresh.push(r.notification);
    } catch (e) {
      failed += 1;
      console.error(`weatherCheck failed for trip ${trip.id}: ${e.message}`);
    }
  }
  await push.deliver(fresh, 'weatherCheck');
  const duplicatesRemoved = await removeDuplicateNotifications();
  return { today, duplicatesRemoved, trips: trips.length, changed, failed, notifications: fresh.length, receipts };
};

// The Back4App Free plan allows one scheduled job, so this one covers both:
// schedule it every 6 hours starting at 14:00 UTC.
Parse.Cloud.job('scheduledTasks', async (request) => {
  const result = { weatherCheck: await weatherCheck() };
  if (new Date().getUTCHours() === DAILY_HOUR_UTC) result.dailyTripReminders = await dailyTripReminders();
  request.message(JSON.stringify(result));
});

// Reports the runtime so the Node version can be checked after deploy. Master key only.
Parse.Cloud.define('systemInfo', (request) => {
  requireMaster(request);
  return { node: process.version };
});

for (const [name, run] of [['dailyTripReminders', dailyTripReminders], ['weatherCheck', weatherCheck]]) {
  Parse.Cloud.job(name, async (request) => {
    const result = await run();
    request.message(JSON.stringify(result));
  });
  // Manual trigger for testing. Master key only; `today` can be overridden.
  const manual = `run${name[0].toUpperCase()}${name.slice(1)}`;
  Parse.Cloud.define(manual, async (request) => {
    requireMaster(request);
    return run(V.date(request.params, 'today', { optional: true }));
  });
}
