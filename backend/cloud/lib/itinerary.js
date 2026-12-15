const C = require('../generated/constants');

const OUTDOOR = ['park', 'viewpoint', 'beach', 'landmark', 'zoo', 'market'];
const INTEREST_CATEGORIES = {
  history: ['landmark', 'museum'], art: ['gallery', 'museum'], culture: ['museum', 'theatre', 'gallery'],
  nature: ['park', 'viewpoint', 'beach', 'zoo'], beach: ['beach'], food: ['market'], music: ['theatre'],
  nightlife: ['theatre'], family: ['zoo', 'park', 'museum'], hiking: ['park', 'viewpoint'],
  architecture: ['landmark'], shopping: ['market'],
};

const categoryOf = (tags = {}) => {
  if (tags.tourism === 'museum') return 'museum';
  if (tags.tourism === 'gallery') return 'gallery';
  if (tags.tourism === 'viewpoint') return 'viewpoint';
  if (tags.tourism === 'zoo' || tags.tourism === 'aquarium') return 'zoo';
  if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.leisure === 'nature_reserve') return 'park';
  if (tags.natural === 'beach') return 'beach';
  if (tags.amenity === 'theatre') return 'theatre';
  if (tags.amenity === 'marketplace') return 'market';
  if (tags.historic) return 'landmark';
  if (tags.tourism === 'attraction') return 'attraction';
  return 'other';
};

const fromOverpass = (elements) => elements.filter((e) => e.tags && e.tags.name).map((e) => {
  const category = categoryOf(e.tags);
  const point = e.center || e;
  return {
    placeKey: `osm:${e.type}/${e.id}`, title: e.tags.name, category,
    indoor: !OUTDOOR.includes(category) && category !== 'attraction',
    lat: point.lat, lng: point.lon,
    popularity: (e.tags.wikipedia ? 10 : 0) + (e.tags.wikidata ? 5 : 0) + Math.min(Object.keys(e.tags).length, 40) / 10,
    costCents: e.tags.fee === 'no' ? 0 : C.ITEM_COST_CENTS[category],
  };
});

const interestScore = (item, interests = [], travelerType) => {
  let s = interests.filter((i) => (INTEREST_CATEGORIES[i] || []).includes(item.category)).length * 20;
  if (travelerType === 'family' && INTEREST_CATEGORIES.family.includes(item.category)) s += 5;
  return s;
};

const fallbackRank = (candidates, { interests, travelerType }) => candidates
  .map((c) => {
    const match = interestScore(c, interests, travelerType);
    return { ...c, rankScore: match + c.popularity, reason: match ? 'Matches your interests' : 'Popular nearby', source: 'fallback' };
  })
  .sort((a, b) => b.rankScore - a.rankScore || a.title.localeCompare(b.title));

// Place ranked items into days. Rainy days take indoor items; outdoor items go to dry days,
// or to the front of a rainy day when nothing else is left.
const buildPlan = ({ ranked, days, pace, rainyDayIndexes = [], activityBudgetCents = null, travelers = 1 }) => {
  const perDay = C.PACE_ITEMS_PER_DAY[pace];
  const pool = [...ranked];
  const items = [];
  const dropped = [];
  let left = activityBudgetCents;
  const rainy = new Set(rainyDayIndexes);
  const order = [...Array(days).keys()].sort((a, b) => Number(rainy.has(b)) - Number(rainy.has(a)));
  const affordable = (c) => left === null || c.costCents * travelers <= left;
  for (const day of order) {
    const chosen = [];
    while (chosen.length < perDay && pool.length) {
      let i = rainy.has(day) ? pool.findIndex((c) => c.indoor && affordable(c)) : -1;
      if (i < 0) i = pool.findIndex(affordable);
      if (i < 0) break;
      const [c] = pool.splice(i, 1);
      if (left !== null) left -= c.costCents * travelers;
      chosen.push(c);
    }
    if (rainy.has(day)) chosen.sort((a, b) => Number(a.indoor) - Number(b.indoor));
    chosen.forEach((c, position) => items.push({
      ...c, dayIndex: day, position, startTime: C.ITINERARY_START_TIMES[position], durationMin: 90,
      costCents: c.costCents * travelers,
    }));
  }
  if (left !== null) {
    for (const c of pool.slice(0, perDay * days)) {
      if (!affordable(c)) dropped.push({ title: c.title, costCents: c.costCents * travelers });
    }
  }
  items.sort((a, b) => a.dayIndex - b.dayIndex || a.position - b.position);
  return { items, dropped };
};

module.exports = { categoryOf, fromOverpass, fallbackRank, buildPlan, OUTDOOR };
