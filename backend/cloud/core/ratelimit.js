const db = require('./db');
const E = require('./errors');
const { getSetting } = require('./settings');

// Fixed one hour window per user and key; the increment is atomic on the server.
const limit = async (user, key, settingKey) => {
  const max = await getSetting(settingKey);
  const { object } = await db.createUnique('RateLimit', { user, key }, { windowStart: new Date(), count: 0 });
  if (Date.now() - object.get('windowStart').getTime() >= 3600000) {
    await db.save(object, { windowStart: new Date(), count: 0 });
  }
  object.increment('count');
  await db.save(object);
  // Read the stored count back: on Back4App the object returned by an increment is not reliable.
  const stored = await db.query('RateLimit', { objectId: object.id }).first(db.MASTER);
  if (stored.get('count') > max) throw E.RATE_LIMITED(`Limit of ${max} per hour reached, try again later`);
};
module.exports = { limit };
