const C = require('../generated/constants');
const limitCents = ({ budgetCents, budgetType, flexPct = C.DEFAULT_FLEX_PCT }) =>
  (budgetType === 'flexible' ? Math.round(budgetCents * (1 + flexPct / 100)) : budgetCents);
const fit = (totalCents, b) => {
  if (!b.budgetCents) return { fits: true, over: false, overCents: 0 };
  const overCents = Math.max(totalCents - b.budgetCents, 0);
  return { fits: totalCents <= limitCents(b), over: overCents > 0, overCents };
};
const crossedWarning = (spentCents, budgetCents) =>
  budgetCents > 0 && spentCents >= Math.ceil(budgetCents * C.BUDGET_WARN_RATIO - 1e-9);
const convertCents = (amountCents, rate) => Math.round(amountCents * rate);
module.exports = { limitCents, fit, crossedWarning, convertCents };
