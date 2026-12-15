// Loads every cloud module against a stub and records what gets registered.
const registered = [];
class ParseError extends Error { constructor(code, m) { super(m); this.code = code; } }
global.Parse = {
  Error: ParseError,
  User: {},
  Cloud: { define: (n) => registered.push(n), job: (n) => registered.push(`job:${n}`), beforeSave() {}, afterSave() {}, beforeLogin() {} },
};

test('cloud code loads with no duplicate names', () => {
  require('../cloud/main');
  expect(registered.length).toBeGreaterThan(0);
  expect(new Set(registered).size).toBe(registered.length);
});
