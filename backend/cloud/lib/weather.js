const C = require('../generated/constants');
const W = C.WEATHER;
const isRainy = (day) => (day.precipProbability || 0) >= W.rainProbability || (day.precipMm || 0) >= W.rainMm;
const signature = (rainDays) => (rainDays.length ? [...rainDays].sort().join(',') : 'none');
// Alert when the rainy set changed. A first look with no rain is not news.
const shouldAlert = (previous, next) => previous !== next && !(!previous && next === 'none');
module.exports = { isRainy, signature, shouldAlert };
