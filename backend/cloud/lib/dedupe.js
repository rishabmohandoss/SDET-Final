// Rows sorted oldest first; returns every later row that repeats a dedupe key.
const duplicates = (rows, keyOf) => {
  const seen = new Set();
  return rows.filter((r) => seen.has(keyOf(r)) || !seen.add(keyOf(r)));
};
module.exports = {
  duplicates,
  tripReminder: (tripId, userId, offset) => `trip_reminder:${tripId}:${userId}:${offset}`,
  weather: (tripId, signature) => `weather:${tripId}:${signature}`,
  budget80: (tripId) => `budget_80:${tripId}`,
  invite: (memberId) => `invite:${memberId}`,
  broadcast: (broadcastId, userId) => `admin:${broadcastId}:${userId}`,
};
