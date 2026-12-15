const C = require('../generated/constants');

const budgetFit = (total, { budgetCents, budgetType, flexPct = C.DEFAULT_FLEX_PCT }) => {
  if (!budgetCents) return 1;
  if (total <= budgetCents) return 0.5 + 0.5 * (1 - total / budgetCents);
  const band = budgetCents * (budgetType === 'flexible' ? flexPct / 100 : 0);
  return band ? Math.max(0, 0.5 * (1 - (total - budgetCents) / band)) : 0;
};
const interestMatch = (wanted, offered) =>
  (wanted && wanted.length ? wanted.filter((i) => offered.includes(i)).length / wanted.length : 1);
const seasonComfort = (multipliers, month) => {
  const min = Math.min(...multipliers);
  const max = Math.max(...multipliers);
  return max === min ? 1 : (multipliers[month] - min) / (max - min);
};
// Components that are the same for every candidate carry no information: drop and rescale.
const pairScores = (candidates) => {
  const keys = Object.keys(C.PAIR_WEIGHTS);
  const varying = keys.filter((k) => candidates.some((c) => Math.abs(c[k] - candidates[0][k]) > 1e-9));
  const used = varying.length ? varying : keys;
  const total = used.reduce((s, k) => s + C.PAIR_WEIGHTS[k], 0);
  return candidates.map((c) => used.reduce((s, k) => s + (C.PAIR_WEIGHTS[k] / total) * c[k], 0));
};
module.exports = { budgetFit, interestMatch, seasonComfort, pairScores };
