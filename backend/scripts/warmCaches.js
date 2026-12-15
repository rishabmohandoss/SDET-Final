// Fill APICache with Overpass places and Wikipedia data for every destination, one at a time.
// Runs the outside calls from this machine, so it is not bound by the Cloud Code time limit.
// Usage: node scripts/warmCaches.js [slug ...]
const { call, run } = require('./lib/rest');
const C = require('../config/constants');
const P = require('../cloud/lib/places');
const { fromOverpass } = require('../cloud/lib/itinerary');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAUSE_MS = Number(process.env.WARM_PAUSE_MS || 5000);
const ATTEMPTS = 4;

const get = async (url, options = {}) => {
  const res = await fetch(url, { ...options, headers: { 'User-Agent': 'TripSmart/1.0 (student project)', ...options.headers }, signal: AbortSignal.timeout(90000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};
const retry = async (work) => {
  for (let attempt = 1; ; attempt += 1) {
    try { return await work(); } catch (e) {
      if (attempt === ATTEMPTS) throw e;
      await sleep(PAUSE_MS * 2 ** attempt);
    }
  }
};
const store = async (key, source, value) => {
  const where = JSON.stringify({ key });
  const [row] = (await call('GET', '/classes/APICache', { master: true, query: { where } })).results;
  const date = (ms) => ({ __type: 'Date', iso: new Date(ms).toISOString() });
  const body = { key, source, payload: { v: value }, fetchedAt: date(Date.now()), expiresAt: date(Date.now() + C.CACHE_TTL_HOURS[source] * 3600000) };
  await call(row ? 'PUT' : 'POST', `/classes/APICache${row ? `/${row.objectId}` : ''}`, { master: true, body });
};

const loaders = {
  overpass: async (d) => {
    const data = await get(P.OVERPASS_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ data: P.overpassQuery(d) }).toString() });
    if (P.overpassFailed(data)) throw new Error('query ran out of time');
    return fromOverpass(data.elements || []).sort((a, b) => b.popularity - a.popularity).slice(0, 150);
  },
  mediawiki: async (d) => P.parseGeosearch(await get(P.geosearchUrl(d))),
  wikisummary: async (d) => P.parseSummary(await get(P.summaryUrl(d))),
};

run(async () => {
  const only = process.argv.slice(2);
  let list = (await call('GET', '/classes/Destination', { master: true, query: { limit: 100, order: 'slug' } })).results;
  if (only.length) list = list.filter((d) => only.includes(d.slug));
  const failed = [];
  for (const d of list) {
    const report = [];
    for (const [name, load] of Object.entries(loaders)) {
      try {
        const value = await retry(() => load(d));
        await store(`${name}:${d.slug}`, name === 'overpass' ? 'overpass' : 'mediawiki', value);
        report.push(`${name} ${value.length}`);
      } catch (e) {
        report.push(`${name} FAILED (${e.message})`);
        if (!failed.includes(d.slug)) failed.push(d.slug);
      }
      await sleep(PAUSE_MS);
    }
    console.log(`${d.slug}: ${report.join(', ')}`);
  }
  console.log(failed.length ? `Not fully warm: ${failed.join(' ')} (rerun with these slugs)` : `All ${list.length} warm`);
  if (failed.length) process.exitCode = 1;
});
