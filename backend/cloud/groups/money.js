// Group D: expenses, budget, currency, weather, packing.
const db = require('../core/db');
const E = require('../core/errors');
const V = require('../core/validate');
const T = require('../core/tripaccess');
const { requireUser } = require('../core/auth');
const { createNotification } = require('../core/notify');
const B = require('../lib/budget');
const K = require('../lib/dedupe');
const D = require('../lib/dates');
const C = require('../generated/constants');
const packing = require('../lib/packing');
const weather = require('../services/weather');
const currency = require('../services/currency');
const { destinationBySlug } = require('./accounts');

const CATEGORIES = ['flights', 'stay', 'transport', 'food', 'activities', 'other'];
const isCurrency = (v) => /^[A-Z]{3}$/.test(v);
const currencyParam = (params, name, optional) => {
  const v = V.str(params, name, { optional, min: 3, max: 3 });
  if (v !== undefined && !isCurrency(v)) throw E.VALIDATION(`${name} must be a three letter currency code`);
  return v;
};

const expenseFields = (p, partial) => {
  const req = { optional: partial };
  return V.compact({
    amountCents: V.int(p, 'amountCents', { ...req, min: 1, max: 100000000 }),
    currency: currencyParam(p, 'currency', partial),
    category: V.oneOf(p, 'category', { ...req, values: CATEGORIES }),
    date: V.date(p, 'date', req),
    note: V.str(p, 'note', { optional: true, min: 0, max: 200 }),
  });
};

const spentUsd = async (trip) => (await db.all(db.query('Expense', { trip }))).reduce((s, x) => s + x.get('amountUsdCents'), 0);

const warnIfNearBudget = async (trip) => {
  const budget = trip.get('budgetCents');
  if (!B.crossedWarning(await spentUsd(trip), budget)) return false;
  const { created } = await createNotification({
    userId: trip.get('owner').id, type: 'budget_80', title: 'Budget alert',
    body: `${trip.get('title')} has used 80% of its budget`, data: { tripId: trip.id }, dedupeKey: K.budget80(trip.id),
  });
  return created;
};

// manualRate is accepted only for currencies the rate service does not cover.
const withRate = async (fields, manualRate, fnName) => {
  let rate;
  let date;
  let source;
  if (await currency.isSupported(fields.currency, fnName)) {
    if (manualRate !== undefined) throw E.VALIDATION(`manualRate is not allowed: a rate is available for ${fields.currency}`);
    ({ rate, date, source } = await currency.toUsd(fields.currency, fnName));
  } else {
    if (manualRate === undefined) throw E.VALIDATION(`manualRate is required: no rate is published for ${fields.currency}`);
    [rate, date, source] = [manualRate, new Date().toISOString().slice(0, 10), 'manual'];
  }
  return { ...fields, amountUsdCents: B.convertCents(fields.amountCents, rate), fxRate: rate, fxRateDate: date, fxSource: source };
};
const manualRateParam = (params) => V.num(params, 'manualRate', { optional: true, min: C.MANUAL_RATE_RANGE[0], max: C.MANUAL_RATE_RANGE[1] });

Parse.Cloud.define('addExpense', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'), 'editor');
  const fields = await withRate(expenseFields(request.params, false), manualRateParam(request.params), 'addExpense');
  const row = await db.create('Expense', { ...fields, trip, createdBy: user }, T.tripAcl(trip.id));
  return { expense: db.json(row), budgetAlert: await warnIfNearBudget(trip) };
});

const editableExpense = async (user, id) => {
  const row = await db.get('Expense', id, 'Expense');
  const { trip } = await T.access(user, row.get('trip').id, 'editor');
  return { row, trip };
};

Parse.Cloud.define('updateExpense', async (request) => {
  const user = requireUser(request);
  const { row, trip } = await editableExpense(user, V.str(request.params, 'expenseId'));
  let fields = expenseFields(request.params, true);
  const manualRate = manualRateParam(request.params);
  // The stored rate is kept unless the currency or the typed-in rate changes.
  if ((fields.currency && fields.currency !== row.get('currency')) || manualRate !== undefined) {
    fields = await withRate({ amountCents: row.get('amountCents'), currency: row.get('currency'), ...fields }, manualRate, 'updateExpense');
  } else if (fields.amountCents) {
    fields.amountUsdCents = B.convertCents(fields.amountCents, row.get('fxRate'));
  }
  await db.save(row, fields);
  return { expense: db.json(row), budgetAlert: await warnIfNearBudget(trip) };
});

Parse.Cloud.define('deleteExpense', async (request) => {
  const user = requireUser(request);
  const { row } = await editableExpense(user, V.str(request.params, 'expenseId'));
  await row.destroy(db.MASTER);
  return { deleted: true };
});

Parse.Cloud.define('getBudgetSummary', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'));
  const rows = await db.all(db.query('Expense', { trip }));
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  rows.forEach((x) => { byCategory[x.get('category')] += x.get('amountUsdCents'); });
  const spent = Object.values(byCategory).reduce((a, b) => a + b, 0);
  const budget = trip.get('budgetCents') || 0;
  const money = B.fit(spent, { budgetCents: budget, budgetType: trip.get('budgetType'), flexPct: trip.get('flexPct') });
  return {
    moneyUnit: 'USD cents', budgetCents: budget, spentCents: spent, remainingCents: budget ? budget - spent : null,
    warning: B.crossedWarning(spent, budget), overBudget: money.over, overCents: money.overCents, withinFlex: money.fits,
    byCategory, estimate: trip.get('estimate') || null, expenses: rows.map(db.json),
  };
});

Parse.Cloud.define('getCurrencyRate', async (request) => {
  requireUser(request);
  const from = currencyParam(request.params, 'from');
  return { from, to: 'USD', ...(await currency.toUsd(from, 'getCurrencyRate')) };
});

Parse.Cloud.define('convertAmount', async (request) => {
  requireUser(request);
  const amount = V.int(request.params, 'amount', { max: 100000000000 });
  const from = currencyParam(request.params, 'from');
  const { rate, date } = await currency.toUsd(from, 'convertAmount');
  return { amountCents: amount, from, amountUsdCents: B.convertCents(amount, rate), rate, date };
});

const tripWeather = async (trip, fnName) => {
  const destination = (await destinationBySlug(trip.get('destinationSlug'))).attributes;
  const today = D.todayIn('America/New_York');
  const unavailable = { available: false, climateNote: destination.climateNote || null };
  if (trip.get('startDate') > D.addDays(today, C.WEATHER.horizonDays - 1) || trip.get('endDate') < today) return unavailable;
  const days = await weather.forRange(destination, trip.get('startDate'), trip.get('endDate'), fnName);
  if (!days.length) return unavailable;
  return { available: true, days, rainDays: days.filter((d) => d.rainy).map((d) => d.date), climateNote: destination.climateNote || null };
};

Parse.Cloud.define('getWeather', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'));
  return tripWeather(trip, 'getWeather');
});

Parse.Cloud.define('addPackingItem', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'), 'editor');
  const text = V.str(request.params, 'text', { max: 80 });
  const group = V.str(request.params, 'group', { optional: true, max: 40 }) || 'Other';
  if (await db.query('PackingItem', { trip }).count(db.MASTER) >= 200) throw E.VALIDATION('This packing list is full');
  return db.json(await db.create('PackingItem', { trip, text, group, packed: false, createdBy: user }, T.tripAcl(trip.id)));
});

const editableItem = async (user, id) => {
  const row = await db.get('PackingItem', id, 'Packing item');
  await T.access(user, row.get('trip').id, 'editor');
  return row;
};

Parse.Cloud.define('togglePackingItem', async (request) => {
  const user = requireUser(request);
  const row = await editableItem(user, V.str(request.params, 'itemId'));
  const packed = !row.get('packed');
  row.set('packed', packed);
  if (packed) row.set({ packedBy: user, packedAt: new Date() });
  else { row.unset('packedBy'); row.unset('packedAt'); }
  return db.json(await db.save(row));
});

Parse.Cloud.define('deletePackingItem', async (request) => {
  const user = requireUser(request);
  await (await editableItem(user, V.str(request.params, 'itemId'))).destroy(db.MASTER);
  return { deleted: true };
});

Parse.Cloud.define('suggestPackingItems', async (request) => {
  const user = requireUser(request);
  const { trip } = await T.access(user, V.str(request.params, 'tripId'), 'editor');
  let rainy = false;
  try {
    const w = await tripWeather(trip, 'suggestPackingItems');
    rainy = w.available && w.rainDays.length > 0;
  } catch (e) {
    console.error('Packing suggestions without weather:', e.message);
  }
  const destination = (await destinationBySlug(trip.get('destinationSlug'))).attributes;
  const have = new Set((await db.all(db.query('PackingItem', { trip }))).map((i) => i.get('text').toLowerCase()));
  return packing.suggest({
    days: trip.get('daysOff'), rainy, travelerType: trip.get('travelerType'), children: trip.get('children'),
    international: destination.isInternational, month: Number(trip.get('startDate').slice(5, 7)),
  }).filter((s) => !have.has(s.text.toLowerCase()));
});

module.exports = { tripWeather };
