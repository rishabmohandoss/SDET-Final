// Group F: create a notification once, then push it if the user allows.
const db = require('./db');
const { ownerAcl, userPointer } = require('./auth');
const push = require('./push');

// Returns { notification, created }. With send=false the caller batches the push itself.
const createNotification = async ({ userId, type, title, body, data = {}, dedupeKey, send = true }) => {
  const user = userPointer(userId);
  const { object, created } = await db.createUnique(
    'Notification', { dedupeKey }, { user, type, title, body, data, pushStatus: 'none' }, ownerAcl(user));
  if (created && send) await push.deliver([object]);
  return { notification: object, created };
};
module.exports = { createNotification };
