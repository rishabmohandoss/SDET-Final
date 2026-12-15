const C = require('../generated/constants');
const db = require('./db');

// Returns the cached payload, or loads and stores it. A stale copy is used if loading fails.
const cached = async (key, source, load) => {
  const row = await db.first('APICache', { key });
  if (row && row.get('expiresAt') > new Date()) return row.get('payload').v;
  let value;
  try {
    value = await load();
  } catch (e) {
    if (row) return row.get('payload').v;
    throw e;
  }
  const fields = { payload: { v: value }, source, fetchedAt: new Date(), expiresAt: new Date(Date.now() + C.CACHE_TTL_HOURS[source] * 3600000) };
  if (row) await db.save(row, fields);
  else await db.createUnique('APICache', { key }, fields);
  return value;
};
module.exports = { cached };
