// Confirm every function defined in cloud/ is registered on the server.
const { call, fn, run } = require('./lib/rest');
const names = [];
global.Parse = { Error: class extends Error {}, User: {}, Cloud: { define: (n) => names.push(n), job() {}, beforeSave() {}, afterSave() {}, beforeLogin() {} } };
require('../cloud/main');
delete global.Parse;
run(async () => {
  const missing = [];
  for (const name of names) {
    try { await call('POST', `/functions/${name}`, { body: {} }); }
    catch (e) { if (/invalid function/i.test(e.message)) missing.push(name); }
  }
  console.log(`${names.length - missing.length}/${names.length} functions registered`);
  if (missing.length) throw new Error(`Missing: ${missing.join(', ')}`);
  console.log('Cloud Code Node version:', (await fn('systemInfo', {}, { master: true })).node);
});
