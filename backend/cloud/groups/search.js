const C = require('../generated/constants');
const db = require('../core/db');
const E = require('../core/errors');
const V = require('../core/validate');
const catalog = require('../core/catalog');
const { requireUser, ownerAcl } = require('../core/auth');
const { limit } = require('../core/ratelimit');
const D = require('../lib/dates');
const W = require('../lib/windows');
const T = require('../lib/travel');
const Costs = require('../lib/costs');
const B = require('../lib/budget');
const S = require('../lib/search');
const weather = require('../services/weather');
const currency = require('../services/currency');
const geocoding = require('../services/geocoding');
const { zoneOf } = require('./accounts');

const OBJECTIVES = Object.keys(C.OBJECTIVE_WEIGHTS);
const A = C.AIRPORTS;

const profileFields = (p) => {
  const o = { optional: true };
  const out = V.compact({
    name: V.str(p, 'name', { ...o, max: 60 }),
    mode: V.oneOf(p, 'mode', { ...o, values: ['plan', 'window', 'place', 'both'] }),
    dateMode: V.oneOf(p, 'dateMode', { ...o, values: ['pinned', 'flexible'] }),
    startDate: V.date(p, 'startDate', o),
    endDate: V.date(p, 'endDate', o),
    flexMonths: V.list(p, 'flexMonths', { ...o, max: 12, of: (m) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m) }),
    tripLengthMin: V.int(p, 'tripLengthMin', { ...o, min: 1, max: C.MAX_WINDOW_DAYS }),
    tripLengthMax: V.int(p, 'tripLengthMax', { ...o, min: 1, max: C.MAX_WINDOW_DAYS }),
    ptoCap: V.int(p, 'ptoCap', { ...o, max: C.PTO_CAP_RANGE[1] }),
    objective: V.oneOf(p, 'objective', { ...o, values: OBJECTIVES }),
    placeMode: V.oneOf(p, 'placeMode', { ...o, values: ['pinned', 'flexible'] }),
    destinationSlug: V.str(p, 'destinationSlug', { ...o, max: 80 }),
    interests: V.list(p, 'interests', { ...o, max: 12, of: (x) => typeof x === 'string' && x.length <= 30 }),
    airportIatas: V.list(p, 'airportIatas', { ...o, min: A.min, max: A.max, of: V.isIata }),
    radiusMiles: V.int(p, 'radiusMiles', { ...o, min: A.minRadius, max: A.maxRadius }),
    budgetCents: V.int(p, 'budgetCents', o),
    budgetType: V.oneOf(p, 'budgetType', { ...o, values: ['strict', 'flexible'] }),
    flexPct: V.int(p, 'flexPct', { ...o, max: 100 }),
    travelerType: V.oneOf(p, 'travelerType', { ...o, values: ['solo', 'couple', 'family', 'friends'] }),
    adults: V.int(p, 'adults', { ...o, min: 1, max: 12 }),
    children: V.int(p, 'children', { ...o, max: 12 }),
    isDefault: V.bool(p, 'isDefault', o),
  });
  if (out.dateMode === 'pinned' && !(out.startDate && out.endDate)) throw E.VALIDATION('pinned dates need startDate and endDate');
  if (out.startDate && out.endDate) {
    const days = D.diffDays(out.startDate, out.endDate) + 1;
    if (days < 1 || days > C.MAX_WINDOW_DAYS) throw E.VALIDATION(`dates must span 1 to ${C.MAX_WINDOW_DAYS} days`);
  }
  if (out.tripLengthMin > out.tripLengthMax) throw E.VALIDATION('tripLengthMin is larger than tripLengthMax');
  if (out.placeMode === 'pinned' && !out.destinationSlug) throw E.VALIDATION('a pinned place needs destinationSlug');
  return out;
};

Parse.Cloud.define('getHolidayWindows', async (request) => {
  const user = requireUser(request);
  const p = request.params;
  const year = V.int(p, 'year', { min: 2026, max: 2100 });
  const ptoCap = V.int(p, 'ptoCap', { optional: true, max: C.PTO_CAP_RANGE[1] }) ?? user.get('ptoCapPerTrip') ?? C.USER_DEFAULTS.ptoCapPerTrip;
  const objective = V.oneOf(p, 'objective', { optional: true, values: OBJECTIVES }) || 'balanced';
  return { year, ptoCap, objective, windows: W.scoreWindows(W.findWindows({ year, ptoCap }), objective) };
});

// Stage 1: calendar only.
const candidateWindows = (profile, ptoCap, today) => {
  if (profile.dateMode === 'pinned') {
    const holidays = require('../lib/holidays').observedSet(Number(profile.startDate.slice(0, 4)));
    return W.scoreWindows([W.describe(profile.startDate, profile.endDate, holidays)], profile.objective);
  }
  const year = Number(today.slice(0, 4));
  const months = new Set(profile.flexMonths || []);
  const years = months.size ? [...new Set([...months].map((m) => Number(m.slice(0, 4))))].slice(0, 3) : [year, year + 1];
  const list = years.flatMap((y) => W.findWindows({ year: y, ptoCap, requireHoliday: !months.size }))
    .filter((w) => w.startDate > today)
    .filter((w) => !months.size || months.has(w.startDate.slice(0, 7)))
    .filter((w) => w.daysOff >= (profile.tripLengthMin || 1) && w.daysOff <= (profile.tripLengthMax || C.MAX_WINDOW_DAYS));
  return W.scoreWindows(list, profile.objective).slice(0, C.SEARCH.maxWindows);
};

const originAirports = (iatas, all, radius) => {
  const chosen = all.filter((a) => iatas.includes(a.iata));
  if (!chosen.length) throw E.VALIDATION('No known origin airport; set airportIatas or home airports');
  // radiusMiles widens the first airport to its neighbours when there is room for more.
  const extra = radius ? T.nearby(chosen[0], all, radius).filter((a) => !iatas.includes(a.iata) && a.isMajor) : [];
  return [...chosen, ...extra].slice(0, C.SEARCH.maxAirports);
};

Parse.Cloud.define('searchTrips', async (request) => {
  const user = requireUser(request);
  const p = request.params;
  let profile;
  if (p.profileId) {
    const row = await db.get('SearchProfile', V.str(p, 'profileId'), 'Search profile');
    if (row.get('owner').id !== user.id) throw E.NOT_FOUND('Search profile not found');
    profile = { ...row.attributes };
  } else {
    profile = profileFields(V.obj(p, 'profile'));
  }
  await limit(user, 'search', 'searchPerHour');

  const today = D.todayIn(zoneOf(user));
  const ptoCap = profile.ptoCap ?? user.get('ptoCapPerTrip') ?? C.USER_DEFAULTS.ptoCapPerTrip;
  const adults = profile.adults || 1;
  const children = profile.children || 0;

  const windows = candidateWindows({ objective: 'balanced', ...profile }, ptoCap, today);
  if (!windows.length) return { stage: 1, estimatesOnly: true, results: [], note: 'No windows match these dates and PTO' };

  // Stage 2: in memory estimates.
  const allAirports = await catalog.airports();
  const iatas = profile.airportIatas || user.get('homeAirportIatas') || [];
  const origins = originAirports(iatas, allAirports, profile.radiusMiles);
  let destinations = await catalog.destinations();
  if (profile.placeMode === 'pinned' || (profile.destinationSlug && profile.placeMode !== 'flexible')) {
    destinations = destinations.filter((d) => d.slug === profile.destinationSlug);
    if (!destinations.length) throw E.NOT_FOUND('Destination not found');
  }
  destinations = destinations
    .sort((a, b) => S.interestMatch(profile.interests, b.interests) - S.interestMatch(profile.interests, a.interests))
    .slice(0, C.SEARCH.maxDestinations);

  const candidates = [];
  for (const w of windows) {
    for (const d of destinations) {
      const priced = origins.map((origin) => ({
        origin, est: Costs.estimateTripCost({ origin, destination: d, startDate: w.startDate, days: w.daysOff, adults, children }),
      })).sort((a, b) => a.est.total - b.est.total)[0];
      const money = B.fit(priced.est.total, profile);
      if (!money.fits) continue;
      const loss = T.lossDays(T.distanceKm(priced.origin, d), d.tzOffsetHours - priced.origin.tzOffsetHours);
      const atDestination = Math.max(w.daysOff - loss, 0);
      if (atDestination < 1) continue;
      candidates.push({
        window: w, destination: d, originIata: priced.origin.iata, estimate: priced.est,
        overBudget: money.over, overCents: money.overCents, travelLossDays: loss, daysAtDestination: atDestination,
        time: atDestination / w.daysOff,
        budget: S.budgetFit(priced.est.total, profile),
        interest: S.interestMatch(profile.interests, d.interests),
        weather: S.seasonComfort(d.seasonMultipliers, Number(w.startDate.slice(5, 7)) - 1),
      });
    }
  }
  const rank = (list) => {
    const scores = S.pairScores(list);
    list.forEach((c, i) => { c.pairScore = scores[i]; });
    return list.sort((a, b) => b.pairScore - a.pairScore);
  };
  // One result per destination, or per window when the place is fixed.
  const keyOf = (c) => (destinations.length === 1 ? c.window.windowKey : c.destination.slug);
  const seen = new Set();
  const top = rank(candidates).filter((c) => !seen.has(keyOf(c)) && seen.add(keyOf(c))).slice(0, C.SEARCH.results);

  // Stage 3: live data for the finalists only. A failed call leaves the stage 2 result.
  const finalists = top.slice(0, C.SEARCH.finalists);
  for (const c of finalists) {
    c.stage = 3;
    c.live = {};
    try {
      const horizon = D.addDays(today, C.WEATHER.horizonDays - 1);
      if (c.window.startDate <= horizon) {
        const days = await weather.forRange(c.destination, c.window.startDate, c.window.endDate, 'searchTrips');
        if (days.length) {
          c.live.weather = { available: true, rainDays: days.filter((x) => x.rainy).map((x) => x.date) };
          c.weather = 1 - c.live.weather.rainDays.length / days.length;
        }
      }
      if (c.destination.currency !== 'USD' && await currency.isSupported(c.destination.currency, 'searchTrips')) c.live.rateToUsd = await currency.toUsd(c.destination.currency, 'searchTrips');
    } catch (e) {
      c.live.error = e.message;
    }
  }
  if (finalists.length) rank(finalists);

  return {
    stage: 3, estimatesOnly: true, moneyUnit: 'cents',
    results: [...finalists, ...top.slice(C.SEARCH.finalists)].map((c) => ({
      stage: c.stage || 2, destinationSlug: c.destination.slug, destinationName: c.destination.name,
      window: c.window, originIata: c.originIata, estimate: c.estimate, estimateLabel: 'Estimate, not a quote',
      overBudget: c.overBudget, overCents: c.overCents, travelLossDays: c.travelLossDays,
      daysAtDestination: c.daysAtDestination, pairScore: c.pairScore, live: c.live,
    })),
  };
});

const myProfile = async (user, id) => {
  const row = await db.get('SearchProfile', id, 'Search profile');
  if (row.get('owner').id !== user.id) throw E.NOT_FOUND('Search profile not found');
  return row;
};

Parse.Cloud.define('saveSearchProfile', async (request) => {
  const user = requireUser(request);
  const p = request.params;
  const fields = profileFields(p);
  if (!p.id) {
    if (!fields.name) throw E.VALIDATION('name is required');
    if (!fields.airportIatas) throw E.VALIDATION(`airportIatas needs ${A.min} to ${A.max} airports`);
    if (await db.query('SearchProfile', { owner: user }).count(db.MASTER) >= C.MAX_SEARCH_PROFILES) {
      throw E.VALIDATION(`You can save at most ${C.MAX_SEARCH_PROFILES} search profiles`);
    }
  }
  if (fields.isDefault) {
    for (const row of await db.all(db.query('SearchProfile', { owner: user, isDefault: true }))) await db.save(row, { isDefault: false });
  }
  const row = p.id
    ? await db.save(await myProfile(user, V.str(p, 'id')), fields)
    : await db.create('SearchProfile', { radiusMiles: A.defaultRadius, flexPct: C.DEFAULT_FLEX_PCT, ...fields, owner: user }, ownerAcl(user));
  return db.json(row);
});

Parse.Cloud.define('listSearchProfiles', async (request) => {
  const user = requireUser(request);
  return (await db.all(db.query('SearchProfile', { owner: user }))).map(db.json);
});

Parse.Cloud.define('deleteSearchProfile', async (request) => {
  const user = requireUser(request);
  await (await myProfile(user, V.str(request.params, 'id'))).destroy(db.MASTER);
  return { deleted: true };
});

Parse.Cloud.define('listNearbyAirports', async (request) => {
  requireUser(request);
  const p = request.params;
  const point = { lat: V.num(p, 'lat', { min: -90, max: 90 }), lng: V.num(p, 'lng', { min: -180, max: 180 }) };
  const radius = V.int(p, 'radiusMiles', { optional: true, min: A.minRadius, max: A.maxRadius }) || A.defaultRadius;
  return T.nearby(point, await catalog.airports(), radius).slice(0, 25)
    .map(({ iata, name, city, state, miles }) => ({ iata, name, city, state, miles: Math.round(miles) }));
});

module.exports = { profileFields };

// A city name to coordinates, for finding airports in range with listNearbyAirports.
Parse.Cloud.define('searchPlaces', async (request) => {
  const user = requireUser(request);
  const query = V.str(request.params, 'query', { max: 80 }).trim();
  if (query.length < 2) throw E.VALIDATION('query must be 2 to 80 characters');
  await limit(user, 'search', 'searchPerHour');
  return geocoding.search(query, 'searchPlaces');
});
