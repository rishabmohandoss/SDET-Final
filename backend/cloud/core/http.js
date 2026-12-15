// Every outside call goes through here so it is timed and logged. Nothing secret is logged:
// "endpoint" is a short label, never a URL with a key in it.
const E = require('./errors');
const db = require('./db');

const outbound = async ({ service, endpoint, fnName, url, method = 'GET', headers = {}, body, timeoutMs = 15000, isFailure }) => {
  const started = Date.now();
  let status = 0;
  let ok = false;
  try {
    const res = await fetch(url, {
      method, body,
      headers: { 'User-Agent': 'TripSmart/1.0 (student project)', ...headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
    status = res.status;
    if (!res.ok) throw new Error(`HTTP ${status}`);
    const data = await res.json();
    if (isFailure && isFailure(data)) throw new Error('incomplete response');
    ok = true;
    return data;
  } catch (e) {
    throw E.UPSTREAM(`${service} is unavailable (${status || e.name})`);
  } finally {
    await db.create('ApiCallLog', { service, endpoint, ok, statusCode: status, durationMs: Date.now() - started, fnName })
      .catch((e) => console.error('ApiCallLog write failed', e.message));
  }
};
module.exports = { outbound };
