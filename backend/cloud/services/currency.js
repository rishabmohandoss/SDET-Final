const C = require('../generated/constants');
const E = require('../core/errors');
const { cached } = require('../core/cache');
const { outbound } = require('../core/http');

const API = 'https://api.frankfurter.dev/v1';
const today = () => new Date().toISOString().slice(0, 10);

// Currency codes the rate service publishes.
const listed = async (fnName) => cached('currencies', 'rates', async () =>
  Object.keys(await outbound({ service: 'frankfurter', endpoint: 'currencies', fnName, url: `${API}/currencies` })));

const pegOf = (code) => (Object.prototype.hasOwnProperty.call(C.PEGGED_RATES, code) ? C.PEGGED_RATES[code] : null);
const isSupported = async (code, fnName) => code === 'USD' || pegOf(code) !== null || (await listed(fnName)).includes(code);

const toUsd = async (from, fnName) => {
  if (from === 'USD') return { rate: 1, date: today(), source: 'rate' };
  if (pegOf(from) !== null) return { rate: pegOf(from), date: today(), source: 'peg' };
  if (!(await listed(fnName)).includes(from)) throw E.VALIDATION(`No exchange rate is published for ${from}`);
  const found = await cached(`rate:${from}:USD`, 'rates', async () => {
    const data = await outbound({ service: 'frankfurter', endpoint: 'latest', fnName, url: `${API}/latest?base=${encodeURIComponent(from)}&symbols=USD` });
    if (!data.rates || !data.rates.USD) throw E.UPSTREAM('No exchange rate returned');
    return { rate: data.rates.USD, date: data.date };
  });
  return { ...found, source: 'rate' };
};
module.exports = { toUsd, isSupported };
