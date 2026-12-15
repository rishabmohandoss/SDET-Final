const E = require('./errors');
const { isDate } = require('../lib/dates');

const bad = (name, what) => E.VALIDATION(`${name} ${what}`);
const missing = (v) => v === undefined || v === null;

// Each checker returns the value, or undefined when an optional value is absent.
const check = (test, what) => (params, name, opts = {}) => {
  const v = params[name];
  if (missing(v)) {
    if (opts.optional) return undefined;
    throw bad(name, 'is required');
  }
  if (!test(v, opts)) throw bad(name, what(opts));
  return v;
};

module.exports = {
  str: check((v, { max = 200, min = 1 }) => typeof v === 'string' && v.trim().length >= min && v.length <= max,
    ({ max = 200, min = 1 }) => `must be text of ${min} to ${max} characters`),
  int: check((v, { min = 0, max = Number.MAX_SAFE_INTEGER }) => Number.isInteger(v) && v >= min && v <= max,
    ({ min = 0, max }) => `must be a whole number from ${min}${max === undefined ? '' : ` to ${max}`}`),
  num: check((v, { min, max }) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max,
    ({ min, max }) => `must be a number from ${min} to ${max}`),
  bool: check((v) => typeof v === 'boolean', () => 'must be true or false'),
  oneOf: check((v, { values }) => values.includes(v), ({ values }) => `must be one of ${values.join(', ')}`),
  date: check(isDate, () => 'must be a real date as YYYY-MM-DD'),
  list: check((v, { min = 0, max = 100, of }) => Array.isArray(v) && v.length >= min && v.length <= max && (!of || v.every(of)),
    ({ min = 0, max = 100 }) => `must be a list of ${min} to ${max} valid items`),
  obj: check((v) => typeof v === 'object' && !Array.isArray(v), () => 'must be an object'),
  // Drop keys whose value was not supplied.
  compact: (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)),
  isTimeZone: (tz) => {
    try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return typeof tz === 'string'; } catch (e) { return false; }
  },
  isIata: (v) => typeof v === 'string' && /^[A-Z]{3}$/.test(v),
};
