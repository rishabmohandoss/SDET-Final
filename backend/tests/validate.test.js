global.Parse = { Error: class extends Error { constructor(code, m) { super(m); this.code = code; } } };
Object.assign(global.Parse.Error, { VALIDATION_ERROR: 142 });
const V = require('../cloud/core/validate');

test('validators', () => {
  expect(V.int({ n: 3 }, 'n', { min: 1, max: 5 })).toBe(3);
  expect(() => V.int({ n: 9 }, 'n', { min: 1, max: 5 })).toThrow(/^VALIDATION:/);
  expect(() => V.date({ d: '2027-13-01' }, 'd')).toThrow(/^VALIDATION:/);
  expect(V.str({}, 's', { optional: true })).toBeUndefined();
  expect(V.isTimeZone('America/New_York')).toBe(true);
  expect(V.isTimeZone('Mars/Base')).toBe(false);
});
