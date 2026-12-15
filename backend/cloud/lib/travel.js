const C = require('../generated/constants');
const T = C.TRAVEL;
const rad = (d) => (d * Math.PI) / 180;
const distanceKm = (a, b) => {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
const kmToMiles = (km) => km / 1.609344;
const flightHours = (km) => km / T.kmPerHour + T.baseFlightHours + (km > T.longHaulKm ? T.longHaulExtraHours : 0);
const lossDays = (km, timeZoneDiff) => {
  const hours = flightHours(km) + T.doorExtraHours + T.hoursPerTimeZone * Math.abs(timeZoneDiff);
  return 2 * Math.min(1, hours / T.usableHoursPerDay);
};
const nearby = (point, airports, radiusMiles) => airports
  .map((a) => ({ ...a, miles: kmToMiles(distanceKm(point, a)) }))
  .filter((a) => a.miles <= radiusMiles)
  .sort((a, b) => a.miles - b.miles);
module.exports = { distanceKm, kmToMiles, flightHours, lossDays, nearby };
