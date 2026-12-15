// Calendar dates are "YYYY-MM-DD" strings; arithmetic is done in UTC.
const DAY = 86400000;
const toMs = (s) => Date.parse(s + 'T00:00:00Z');
const fmt = (ms) => new Date(ms).toISOString().slice(0, 10);
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toMs(s)) && fmt(toMs(s)) === s;
const addDays = (s, n) => fmt(toMs(s) + n * DAY);
const diffDays = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
const weekday = (s) => new Date(toMs(s)).getUTCDay();
const isWeekend = (s) => weekday(s) === 0 || weekday(s) === 6;
const range = (start, end) => {
  const out = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
};
// Built from parts: how a whole date is formatted for a locale differs between Node versions.
const todayIn = (timeZone, now = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = (t) => parts.find((p) => p.type === t).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
};
// The instant of the most recent local midnight in a zone.
const midnightIn = (timeZone, now = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(now);
  const n = (t) => Number(parts.find((p) => p.type === t).value);
  return new Date(now.getTime() - ((n('hour') * 3600 + n('minute') * 60 + n('second')) * 1000 + now.getMilliseconds()));
};
module.exports = { DAY, toMs, fmt, isDate, addDays, diffDays, weekday, isWeekend, range, todayIn, midnightIn };
