const { fmt, weekday, addDays } = require('./dates');

const utc = (y, m, d) => fmt(Date.UTC(y, m - 1, d));
// n-th weekday (0=Sun) of a month; n = -1 means the last one.
const nth = (y, m, dow, n) => {
  if (n > 0) {
    const first = utc(y, m, 1);
    return addDays(first, ((dow - weekday(first) + 7) % 7) + 7 * (n - 1));
  }
  const last = fmt(Date.UTC(y, m, 0));
  return addDays(last, -((weekday(last) - dow + 7) % 7));
};

const RULES = [
  ['new_years_day', "New Year's Day", (y) => utc(y, 1, 1)],
  ['mlk_day', 'Martin Luther King Jr. Day', (y) => nth(y, 1, 1, 3)],
  ['presidents_day', 'Presidents Day', (y) => nth(y, 2, 1, 3)],
  ['memorial_day', 'Memorial Day', (y) => nth(y, 5, 1, -1)],
  ['juneteenth', 'Juneteenth', (y) => utc(y, 6, 19)],
  ['independence_day', 'Independence Day', (y) => utc(y, 7, 4)],
  ['labor_day', 'Labor Day', (y) => nth(y, 9, 1, 1)],
  ['columbus_day', 'Columbus Day', (y) => nth(y, 10, 1, 2)],
  ['veterans_day', 'Veterans Day', (y) => utc(y, 11, 11)],
  ['thanksgiving', 'Thanksgiving', (y) => nth(y, 11, 4, 4)],
  ['christmas', 'Christmas', (y) => utc(y, 12, 25)],
];

const observed = (date) => {
  const d = weekday(date);
  if (d === 6) return addDays(date, -1);
  if (d === 0) return addDays(date, 1);
  return date;
};

const holidaysForYear = (year) => RULES.map(([key, name, fn]) => {
  const date = fn(year);
  const observedDate = observed(date);
  return { year, key, name, date, observedDate, weekday: weekday(observedDate) };
});

// All observed dates that can touch the given year (neighbours included).
const observedSet = (year) =>
  new Set([year - 1, year, year + 1].flatMap(holidaysForYear).map((h) => h.observedDate));

// Nager.Date names for the federal holidays; its other entries are ignored.
const NAGER_KEYS = {
  "New Year's Day": 'new_years_day', 'Martin Luther King, Jr. Day': 'mlk_day', 'Presidents Day': 'presidents_day', 'Memorial Day': 'memorial_day',
  'Juneteenth National Independence Day': 'juneteenth', 'Independence Day': 'independence_day', 'Labour Day': 'labor_day',
  'Columbus Day': 'columbus_day', 'Veterans Day': 'veterans_day', 'Thanksgiving Day': 'thanksgiving', 'Christmas Day': 'christmas',
};

// Where our rows { key, observedDate } and Nager's list for the same year disagree.
const compareWithNager = (rows, list) => {
  const theirs = new Map();
  for (const h of list) if (NAGER_KEYS[h.name]) theirs.set(NAGER_KEYS[h.name], h.date);
  const ours = new Map(rows.map((r) => [r.key, r.observedDate]));
  return [...new Set([...ours.keys(), ...theirs.keys()])]
    .filter((key) => ours.get(key) !== theirs.get(key))
    .map((key) => ({ key, ours: ours.get(key) || null, nager: theirs.get(key) || null }));
};

module.exports = { compareWithNager, holidaysForYear, observedSet, observed };
