// Tiny REST client for local scripts. Reads .env; never prints a key.
const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '../../.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
}
const need = (...names) => {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length) {
    console.error(`Missing in .env: ${missing.join(', ')} (see .env.example)`);
    process.exit(1);
  }
};

let count = 0;
const call = async (method, route, { body, master, session, query } = {}) => {
  need('PARSE_APP_ID', 'PARSE_SERVER_URL', master ? 'PARSE_MASTER_KEY' : 'PARSE_JS_KEY');
  const headers = { 'X-Parse-Application-Id': process.env.PARSE_APP_ID, 'Content-Type': 'application/json' };
  if (master) headers['X-Parse-Master-Key'] = process.env.PARSE_MASTER_KEY;
  else headers['X-Parse-Javascript-Key'] = process.env.PARSE_JS_KEY;
  if (session) headers['X-Parse-Session-Token'] = session;
  if (route === '/users' || route === '/login') headers['X-Parse-Revocable-Session'] = '1';
  const url = process.env.PARSE_SERVER_URL.replace(/\/$/, '') + route + (query ? `?${new URLSearchParams(query)}` : '');
  count += 1;
  const res = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.error && data.code !== undefined)) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.code = data.code;
    err.status = res.status;
    throw err;
  }
  return data;
};
const fn = async (name, params, opts) => (await call('POST', `/functions/${name}`, { body: params || {}, ...opts })).result;

// Insert or update rows by key, using the batch endpoint.
const upsert = async (className, keys, rows) => {
  const keyOf = (r) => keys.map((k) => r[k]).join('|');
  const existing = (await call('GET', `/classes/${className}`, { master: true, query: { limit: 1000 } })).results;
  const ids = new Map(existing.map((r) => [keyOf(r), r.objectId]));
  const base = new URL(process.env.PARSE_SERVER_URL).pathname.replace(/\/$/, '');
  const requests = rows.map((body) => {
    const id = ids.get(keyOf(body));
    return { method: id ? 'PUT' : 'POST', path: `${base}/classes/${className}${id ? `/${id}` : ''}`, body };
  });
  for (let i = 0; i < requests.length; i += 50) {
    const results = await call('POST', '/batch', { master: true, body: { requests: requests.slice(i, i + 50) } });
    const bad = results.find((r) => r.error);
    if (bad) throw new Error(`${className}: ${bad.error.error}`);
  }
  console.log(`${className}: ${rows.length} rows (${requests.filter((r) => r.method === 'POST').length} new)`);
};

const run = (main) => main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { call, fn, upsert, need, run, requestCount: () => count };
