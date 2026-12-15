const C = require('../generated/constants');
const db = require('../core/db');
const E = require('../core/errors');
const V = require('../core/validate');
const T = require('../core/tripaccess');
const { requireUser, requireMaster } = require('../core/auth');
const { limit } = require('../core/ratelimit');
const It = require('../lib/itinerary');
const D = require('../lib/dates');
const places = require('../services/places');
const claude = require('../services/claude');
const { destinationBySlug } = require('./accounts');
const { tripWeather } = require('./money');

const PACES = Object.keys(C.PACE_ITEMS_PER_DAY);
const itemsOf = (trip) => db.query('ItineraryItem', { trip }).ascending('dayIndex,position').limit(1000).find(db.MASTER);

Parse.Cloud.define('generateItinerary', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'), 'editor');
  const pace = V.oneOf(request.params, 'pace', { values: PACES });
  const interests = V.list(request.params, 'interests', { optional: true, max: 12, of: (x) => typeof x === 'string' && x.length <= 30 }) || [];
  await limit(user, 'itinerary', 'itineraryPerHour');
  const deadline = Date.now() + C.ITINERARY_DEADLINE_MS;

  const destination = (await destinationBySlug(trip.get('destinationSlug'))).attributes;
  const all = await places.candidates(destination, 'generateItinerary', C.PLACES_WAIT_MS);
  if (!all.length) throw E.UPSTREAM('No places could be loaded for this destination, try again later');
  const travelerType = trip.get('travelerType');
  const context = { interests, travelerType, destinationName: destination.name };
  const basic = It.fallbackRank(all, context);
  const shortlist = basic.slice(0, C.CLAUDE.maxCandidates);
  const smart = await claude.rank(shortlist, context, 'generateItinerary', deadline - Date.now() - C.WEATHER_WAIT_MS - 5000);
  // Claude returns its best 30; the rest of the rule ranking fills long trips.
  const picked = new Set((smart || []).map((c) => c.placeKey));
  const ranked = smart ? [...smart, ...basic.filter((c) => !picked.has(c.placeKey))] : basic;

  let rainDays = [];
  try {
    const w = await places.within(tripWeather(trip, 'generateItinerary'), C.WEATHER_WAIT_MS);
    if (w.available) rainDays = w.rainDays;
  } catch (e) {
    console.error('Itinerary without weather:', e.message);
  }
  const estimate = trip.get('estimate');
  const strict = trip.get('budgetType') === 'strict' && trip.get('budgetCents') && estimate;
  const plan = It.buildPlan({
    ranked, pace, days: trip.get('daysOff'), travelers: trip.get('adults') + trip.get('children'),
    rainyDayIndexes: rainDays.map((d) => D.diffDays(trip.get('startDate'), d)),
    activityBudgetCents: strict ? estimate.activities : null,
  });

  await db.destroy(await itemsOf(trip));
  const acl = T.tripAcl(trip.id);
  const rows = plan.items.map((i) => {
    const { popularity, ...fields } = i;
    const row = new Parse.Object('ItineraryItem');
    row.set({ ...fields, trip, status: 'active' });
    row.setACL(acl);
    return row;
  });
  await Parse.Object.saveAll(rows, db.MASTER);
  await db.save(trip, { status: trip.get('status') === 'draft' ? 'planned' : trip.get('status') });
  return {
    source: smart ? 'claude' : 'fallback', items: rows.map(db.json),
    dropped: plan.dropped.slice(0, 20), rainDays, costsAreEstimates: true,
    destinationSummary: await places.within(places.wikiSummary(destination, 'generateItinerary'), 2000).catch(() => null),
  };
});

// Used by scripts/warmCaches.js.
Parse.Cloud.define('warmDestination', async (request) => {
  requireMaster(request);
  const destination = (await destinationBySlug(V.str(request.params, 'slug', { max: 80 }))).attributes;
  return places.warm(destination, 'warmDestination');
});

const opItem = (p, daysOff, partial) => {
  const req = { optional: partial };
  const o = { optional: true };
  const startTime = V.str(p, 'startTime', { ...o, max: 5 });
  if (startTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) throw E.VALIDATION('startTime must be HH:mm');
  return V.compact({
    dayIndex: V.int(p, 'dayIndex', { ...req, max: daysOff - 1 }),
    position: V.int(p, 'position', { ...o, max: 100 }),
    startTime,
    title: V.str(p, 'title', { ...req, max: 120 }),
    category: V.str(p, 'category', { ...o, max: 30 }),
    durationMin: V.int(p, 'durationMin', { ...o, min: 5, max: 1440 }),
    costCents: V.int(p, 'costCents', { ...o, max: 10000000 }),
    indoor: V.bool(p, 'indoor', o),
  });
};

Parse.Cloud.define('editItinerary', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'), 'editor');
  const ops = V.list(request.params, 'ops', { min: 1, max: 50, of: (x) => x && typeof x === 'object' });
  const daysOff = trip.get('daysOff');
  const items = await itemsOf(trip);
  const changed = new Set();
  const added = [];
  // Validate every operation before writing any of them.
  for (const p of ops) {
    const op = V.oneOf(p, 'op', { values: ['add', 'move', 'drop', 'restore'] });
    if (op === 'add') {
      const fields = opItem(p, daysOff, false);
      const row = new Parse.Object('ItineraryItem');
      row.set({ position: items.length + added.length, category: 'other', durationMin: 60, costCents: 0, indoor: false, ...fields, trip, status: 'active' });
      row.setACL(T.tripAcl(trip.id));
      added.push(row);
      continue;
    }
    const row = items.find((i) => i.id === p.itemId);
    if (!row) throw E.NOT_FOUND('Itinerary item not found');
    if (op === 'move') {
      const { dayIndex, position, startTime } = opItem(p, daysOff, true);
      row.set(V.compact({ dayIndex, position, startTime }));
    } else {
      row.set('status', op === 'drop' ? 'dropped' : 'active');
    }
    changed.add(row);
  }
  await Parse.Object.saveAll([...changed, ...added], db.MASTER);
  return { items: (await itemsOf(trip)).map(db.json) };
});
