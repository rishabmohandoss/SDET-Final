// trips: [{ id, ptoDays, status, startDate }] owned by the user.
const reserved = (trips, year, excludeId) => trips
  .filter((t) => t.status !== 'cancelled' && t.startDate.startsWith(`${year}-`) && t.id !== excludeId)
  .reduce((sum, t) => sum + (t.ptoDays || 0), 0);
const balance = (annual, trips, year) => {
  const r = reserved(trips, year);
  return { annual, reserved: r, left: annual - r };
};
// Returns a reason string, or null when the trip is allowed.
const violation = ({ ptoDays, capPerTrip, annual, reservedDays }) => {
  if (ptoDays > capPerTrip) return `This trip needs ${ptoDays} PTO days; your limit per trip is ${capPerTrip}`;
  if (ptoDays > annual - reservedDays) return `This trip needs ${ptoDays} PTO days; you have ${annual - reservedDays} left`;
  return null;
};
module.exports = { reserved, balance, violation };
