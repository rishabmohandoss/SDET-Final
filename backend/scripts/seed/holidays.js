// Real dates come from the calendar rules. Nager.Date reports observed dates, so it is the cross-check.
const { fn, upsert, run } = require('../lib/rest');
const { holidaysForYear } = require('../../cloud/lib/holidays');

const YEARS = [2026, 2027, 2028, 2029];

// The comparison runs in Cloud Code (refreshHolidays), so it needs a deployed app.
const nagerCheck = async () => {
  for (const year of YEARS) {
    const { checked, differences } = await fn('refreshHolidays', { year }, { master: true });
    if (!differences.length) console.log(`${year}: Nager.Date agrees on all ${checked} observed dates`);
    else console.warn(`${year}: differs from Nager.Date: ${differences.map((d) => `${d.key} ours=${d.ours} nager=${d.nager}`).join('; ')}`);
  }
};

const seed = async () => {
  const rows = YEARS.flatMap(holidaysForYear);
  await upsert('Holiday', ['year', 'key'], rows);
  await nagerCheck().catch((e) => console.warn('Nager.Date check skipped (deploy first, then rerun):', e.message));
};
module.exports = seed;
if (require.main === module) run(seed);
