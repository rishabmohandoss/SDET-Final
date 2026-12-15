const { cached } = require('../core/cache');
const { outbound } = require('../core/http');
const { fromOverpass } = require('../lib/itinerary');
const P = require('../lib/places');

const trim = (data) => fromOverpass(data.elements || []).sort((a, b) => b.popularity - a.popularity).slice(0, 150);

const overpass = (d, fnName) => cached(`overpass:${d.slug}`, 'overpass', async () => {
  const data = await outbound({
    service: 'overpass', endpoint: 'interpreter', fnName, url: P.OVERPASS_URL, method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data: P.overpassQuery(d) }).toString(), timeoutMs: 30000, isFailure: P.overpassFailed,
  });
  // Only the trimmed candidates are cached, to keep the database small.
  return trim(data);
});

const wikiPlaces = (d, fnName) => cached(`mediawiki:${d.slug}`, 'mediawiki', async () =>
  P.parseGeosearch(await outbound({ service: 'mediawiki', endpoint: 'geosearch', fnName, url: P.geosearchUrl(d) })));

const wikiSummary = (d, fnName) => cached(`wikisummary:${d.slug}`, 'mediawiki', async () =>
  P.parseSummary(await outbound({ service: 'mediawiki', endpoint: 'summary', fnName, url: P.summaryUrl(d) })));

// Stop waiting after ms. The call keeps running and can still fill the cache.
const within = (promise, ms) => {
  let timer;
  const late = new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('timed out')), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};

// Fill every cache for a destination. Sequential, to be gentle with the free services.
const warm = async (destination, fnName) => {
  const result = {};
  for (const [name, load] of [['overpass', overpass], ['geosearch', wikiPlaces], ['summary', wikiSummary]]) {
    try {
      const value = await load(destination, fnName);
      result[name] = { ok: true, size: value.length };
    } catch (e) {
      result[name] = { ok: false, error: e.message };
    }
  }
  return result;
};

// OpenStreetMap places, boosted when Wikipedia also has them. Either source may fail.
const candidates = async (destination, fnName, waitMs = 30000) => {
  const [osm, wiki] = await Promise.allSettled([within(overpass(destination, fnName), waitMs), within(wikiPlaces(destination, fnName), waitMs)]);
  const places = osm.status === 'fulfilled' ? osm.value : [];
  const pages = wiki.status === 'fulfilled' ? wiki.value : [];
  const titles = new Set(pages.map((p) => p.title.toLowerCase()));
  const out = places.map((p) => (titles.has(p.title.toLowerCase()) ? { ...p, popularity: p.popularity + 5 } : p));
  if (out.length < 10) {
    for (const p of pages) {
      out.push({ placeKey: `wiki:${p.pageid}`, title: p.title, category: 'landmark', indoor: false, lat: p.lat, lng: p.lng, popularity: 5, costCents: 0 });
    }
  }
  return out;
};
module.exports = { candidates, warm, within, wikiSummary };
