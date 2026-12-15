// Request builders shared by the Cloud Code and scripts/warmCaches.js.
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const WIKI_URL = 'https://en.wikipedia.org/w/api.php';
const SUMMARY_CHARS = 1200;

// A bounding box of about 16 km is much faster on Overpass than an "around" radius.
const overpassQuery = (d) => {
  const box = [d.lat - 0.07, d.lng - 0.085, d.lat + 0.07, d.lng + 0.085].map((n) => n.toFixed(4)).join(',');
  return `[out:json][timeout:25][bbox:${box}];(
    nwr["tourism"~"^(museum|gallery|viewpoint|zoo|aquarium|attraction)$"]["name"];
    nwr["leisure"~"^(park|garden|nature_reserve)$"]["name"]["wikidata"];
    nwr["natural"="beach"]["name"];
    nwr["amenity"~"^(theatre|marketplace)$"]["name"];
    nwr["historic"]["name"]["wikidata"];
  );out center tags 300;`;
};
// Overpass answers 200 with a remark when the query runs out of time or memory.
const overpassFailed = (res) => /runtime error/i.test(res.remark || '');
const geosearchUrl = (d) => `${WIKI_URL}?` + new URLSearchParams({
  action: 'query', list: 'geosearch', gscoord: `${d.lat}|${d.lng}`, gsradius: '10000', gslimit: '100', format: 'json',
});
const summaryUrl = (d) => `${WIKI_URL}?` + new URLSearchParams({
  action: 'query', prop: 'extracts', exintro: '1', explaintext: '1', redirects: '1', titles: d.wikiTitle, format: 'json',
});
const parseGeosearch = (data) => data.query.geosearch.map((p) => ({ pageid: p.pageid, title: p.title, lat: p.lat, lng: p.lon }));
const parseSummary = (data) => (Object.values(data.query.pages)[0].extract || '').slice(0, SUMMARY_CHARS);

module.exports = { OVERPASS_URL, overpassQuery, overpassFailed, geosearchUrl, summaryUrl, parseGeosearch, parseSummary };
