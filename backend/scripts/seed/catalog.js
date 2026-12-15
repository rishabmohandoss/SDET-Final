const { upsert, run } = require('../lib/rest');
const C = require('../../config/constants');
const airports = require('../../data/airports.json');
const destinations = require('../../data/destinations.json');

const seed = async () => {
  await upsert('Airport', ['iata'], airports);
  await upsert('Destination', ['slug'], destinations);
  // Settings an admin has already changed are left alone.
  const { call } = require('../lib/rest');
  const have = new Set((await call('GET', '/classes/AppSetting', { master: true })).results.map((r) => r.key));
  const missing = Object.entries(C.APP_SETTING_DEFAULTS).filter(([k]) => !have.has(k)).map(([key, v]) => ({ key, value: { v } }));
  if (missing.length) await upsert('AppSetting', ['key'], missing);
};
module.exports = seed;
if (require.main === module) run(seed);
