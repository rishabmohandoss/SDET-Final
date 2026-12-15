const C = require('../generated/constants');
const D = require('./dates');
const { observedSet } = require('./holidays');

const isFree = (date, holidays) => D.isWeekend(date) || holidays.has(date);
const ptoDatesIn = (start, end, holidays) => D.range(start, end).filter((d) => !isFree(d, holidays));
const efficiency = (effectiveDays, ptoDays) => effectiveDays / (ptoDays + C.EFFICIENCY_PTO_OFFSET);

const describe = (start, end, holidays) => {
  const days = D.diffDays(start, end) + 1;
  const ptoDates = ptoDatesIn(start, end, holidays);
  return {
    windowKey: `${start}_${end}`, startDate: start, endDate: end, ptoDates,
    ptoDays: ptoDates.length, daysOff: days, freeDays: days - ptoDates.length,
    efficiency: efficiency(days, ptoDates.length),
    holidays: D.range(start, end).filter((d) => holidays.has(d)),
  };
};

// A window is a maximal run of days off: free days plus up to ptoCap chosen PTO days.
// Only windows that start in `year` are returned.
const findWindows = ({ year, ptoCap, requireHoliday = true, holidays = observedSet(year) }) => {
  const out = [];
  for (let start = `${year}-01-01`; start <= `${year}-12-31`; start = D.addDays(start, 1)) {
    if (isFree(D.addDays(start, -1), holidays)) continue;
    let pto = 0;
    for (let n = 0; n < C.MAX_WINDOW_DAYS; n += 1) {
      const end = D.addDays(start, n);
      if (!isFree(end, holidays)) pto += 1;
      if (pto > ptoCap) break;
      if (n + 1 < C.MIN_WINDOW_DAYS || isFree(D.addDays(end, 1), holidays)) continue;
      const w = describe(start, end, holidays);
      if (!requireHoliday || w.holidays.length) out.push(w);
    }
  }
  return out;
};

const normalize = (values) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return values.map((v) => (max === min ? 1 : (v - min) / (max - min)));
};

const scoreWindows = (windows, objective = 'balanced') => {
  if (!windows.length) return [];
  const w = C.OBJECTIVE_WEIGHTS[objective];
  const e = normalize(windows.map((x) => x.efficiency));
  const d = normalize(windows.map((x) => x.daysOff));
  return windows.map((x, i) => ({ ...x, score: w.e * e[i] + w.d * d[i] }))
    .sort((a, b) => b.score - a.score || a.startDate.localeCompare(b.startDate));
};

module.exports = { isFree, ptoDatesIn, efficiency, describe, findWindows, scoreWindows, normalize };
