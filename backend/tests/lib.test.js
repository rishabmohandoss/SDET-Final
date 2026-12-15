const fs = require('fs');
const path = require('path');
const C = require('../config/constants');
const D = require('../cloud/lib/dates');
const H = require('../cloud/lib/holidays');
const W = require('../cloud/lib/windows');
const T = require('../cloud/lib/travel');
const Costs = require('../cloud/lib/costs');
const B = require('../cloud/lib/budget');
const P = require('../cloud/lib/pto');
const K = require('../cloud/lib/dedupe');
const We = require('../cloud/lib/weather');
const S = require('../cloud/lib/search');
const I = require('../cloud/lib/itinerary');

test('deployed constants match config/constants.js', () => {
  const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
  expect(read('cloud/generated/constants.js')).toBe(read('config/constants.js'));
});

describe('observed holidays', () => {
  const find = (y, key) => H.holidaysForYear(y).find((h) => h.key === key);
  test('11 per year', () => expect(H.holidaysForYear(2027)).toHaveLength(11));
  test.each([
    [2027, 'juneteenth', '2027-06-18'], [2027, 'independence_day', '2027-07-05'],
    [2027, 'christmas', '2027-12-24'], [2028, 'new_years_day', '2027-12-31'],
    [2027, 'thanksgiving', '2027-11-25'],
  ])('%i %s observed %s', (y, key, date) => expect(find(y, key).observedDate).toBe(date));
});

describe('windows', () => {
  const find = (cap, start, end) => W.findWindows({ year: 2027, ptoCap: cap })
    .find((w) => w.startDate === start && w.endDate === end);
  test('Thanksgiving with Friday off', () => {
    const w = find(1, '2027-11-25', '2027-11-28');
    expect(w).toMatchObject({ daysOff: 4, ptoDays: 1, ptoDates: ['2027-11-26'] });
    expect(w.efficiency).toBeCloseTo(2.67, 2);
  });
  test('Thanksgiving week', () => {
    expect(find(4, '2027-11-20', '2027-11-28')).toMatchObject({ daysOff: 9, ptoDays: 4 });
  });
  test('window crossing into 2028', () => {
    expect(find(0, '2027-12-31', '2028-01-02')).toMatchObject({ daysOff: 3, ptoDays: 0 });
  });
  test('scores are 0..1, sorted, and weighted by objective', () => {
    const all = W.findWindows({ year: 2027, ptoCap: 4 });
    const lazy = W.scoreWindows(all, 'minimize_pto');
    const long = W.scoreWindows(all, 'maximize_time');
    expect(lazy.every((w) => w.score >= 0 && w.score <= 1)).toBe(true);
    expect(lazy[0].score).toBeGreaterThanOrEqual(lazy[1].score);
    expect(long[0].daysOff).toBeGreaterThanOrEqual(lazy[0].daysOff);
  });
});

describe('travel loss', () => {
  const ewr = { lat: 40.6925, lng: -74.1687 };
  test('Newark to Miami', () => expect(T.lossDays(T.distanceKm(ewr, { lat: 25.7932, lng: -80.2906 }), 0)).toBeCloseTo(0.74, 2));
  test('Newark to Paris', () => expect(T.lossDays(T.distanceKm(ewr, { lat: 49.0097, lng: 2.5479 }), 6)).toBeCloseTo(1.76, 2));
});

describe('fares and totals', () => {
  test('fare formula with the break at 4000 miles', () => {
    expect(Costs.fareCents(1000)).toBe(13500);
    expect(Costs.fareCents(5000)).toBe(47000);
    expect(Costs.fareCents(1000, 1.2, 1.1)).toBe(17820);
  });
  test('Charleston case', () => {
    const e = Costs.estimate({ days: 4, adults: 2, tiers: { stay: 3, transport: 3, food: 3, activities: 3 }, flightsCents: 35400, groundCents: 900 });
    expect(e).toMatchObject({ stay: 66000, transport: 24000, food: 64000, activities: 40000, buffer: 23000, total: 253300 });
  });
});

describe('budget', () => {
  test('strict and flexible', () => {
    expect(B.fit(110000, { budgetCents: 100000, budgetType: 'strict' }).fits).toBe(false);
    expect(B.fit(115000, { budgetCents: 100000, budgetType: 'flexible' })).toEqual({ fits: true, over: true, overCents: 15000 });
    expect(B.fit(115001, { budgetCents: 100000, budgetType: 'flexible' }).fits).toBe(false);
  });
  test('80 percent threshold', () => {
    expect(B.crossedWarning(79999, 100000)).toBe(false);
    expect(B.crossedWarning(80000, 100000)).toBe(true);
    expect(B.crossedWarning(1, 0)).toBe(false);
  });
});

describe('PTO balance', () => {
  const trips = [
    { id: 'a', ptoDays: 3, status: 'planned', startDate: '2027-05-29' },
    { id: 'b', ptoDays: 1, status: 'cancelled', startDate: '2027-11-25' },
    { id: 'c', ptoDays: 2, status: 'draft', startDate: '2028-01-01' },
  ];
  test('counts only live trips in the year', () => expect(P.balance(14, trips, 2027)).toEqual({ annual: 14, reserved: 3, left: 11 }));
  test('cap and balance', () => {
    expect(P.violation({ ptoDays: 3, capPerTrip: 2, annual: 14, reservedDays: 0 })).toMatch(/limit/);
    expect(P.violation({ ptoDays: 2, capPerTrip: 2, annual: 14, reservedDays: 13 })).toMatch(/left/);
    expect(P.violation({ ptoDays: 2, capPerTrip: 2, annual: 14, reservedDays: 12 })).toBeNull();
  });
});

test('dedupe keys', () => {
  expect(K.tripReminder('t1', 'u1', 7)).toBe('trip_reminder:t1:u1:7');
  expect(K.weather('t1', '2027-01-02')).toBe('weather:t1:2027-01-02');
  expect(K.budget80('t1')).toBe('budget_80:t1');
});

test('duplicate notifications keep the oldest', () => {
  expect(K.duplicates([{ k: 'a', i: 1 }, { k: 'b', i: 2 }, { k: 'a', i: 3 }], (r) => r.k).map((r) => r.i)).toEqual([3]);
});

test('rain rules and alerting', () => {
  expect(We.isRainy({ precipProbability: 60 })).toBe(true);
  expect(We.isRainy({ precipProbability: 59, precipMm: 4.9 })).toBe(false);
  expect(We.isRainy({ precipMm: 5 })).toBe(true);
  expect(We.shouldAlert(undefined, 'none')).toBe(false);
  expect(We.shouldAlert('none', '2027-01-01')).toBe(true);
});

test('pair score drops constant components and rescales', () => {
  const [a, b] = S.pairScores([{ time: 1, budget: 0.5, interest: 1, weather: 0.3 }, { time: 0, budget: 0.5, interest: 1, weather: 0.3 }]);
  expect(a).toBeCloseTo(1);
  expect(b).toBeCloseTo(0);
});

test('itinerary: rain pushes indoor items to wet days, strict budget drops', () => {
  const c = (title, indoor, costCents) => ({ title, indoor, costCents, category: indoor ? 'museum' : 'park' });
  const plan = I.buildPlan({ ranked: [c('park', false, 0), c('museum', true, 1800), c('show', true, 4000)], days: 2, pace: 'relaxed', rainyDayIndexes: [1] });
  expect(plan.items.filter((i) => i.dayIndex === 1).map((i) => i.title)).toEqual(['museum', 'show']);
  const tight = I.buildPlan({ ranked: [c('park', false, 0), c('show', true, 4000)], days: 1, pace: 'relaxed', activityBudgetCents: 100 });
  expect(tight.items.map((i) => i.title)).toEqual(['park']);
  expect(tight.dropped).toEqual([{ title: 'show', costCents: 4000 }]);
});

test('date helpers', () => {
  expect(D.isDate('2027-02-29')).toBe(false);
  expect(D.todayIn('America/New_York', new Date('2027-01-01T03:00:00Z'))).toBe('2026-12-31');
  expect(D.todayIn('UTC', new Date('2027-01-01T03:00:00Z'))).toBe('2027-01-01');
  expect(D.midnightIn('America/New_York', new Date('2026-12-10T17:00:00.000Z')).toISOString()).toBe('2026-12-10T05:00:00.000Z');
  expect(C.REMINDER_OFFSETS_DAYS).toEqual([30, 7, 1]);
});

test('Nager.Date comparison reports only differences', () => {
  const { compareWithNager } = require('../cloud/lib/holidays');
  const rows = [{ key: 'christmas', observedDate: '2027-12-24' }, { key: 'memorial_day', observedDate: '2027-05-31' }];
  const list = [{ name: 'Christmas Day', date: '2027-12-24' }, { name: 'Memorial Day', date: '2027-05-24' }, { name: 'Good Friday', date: '2027-03-26' }, { name: 'Veterans Day', date: '2027-11-11' }];
  expect(compareWithNager(rows, list)).toEqual([
    { key: 'memorial_day', ours: '2027-05-31', nager: '2027-05-24' },
    { key: 'veterans_day', ours: null, nager: '2027-11-11' },
  ]);
});
