const { cached } = require('../core/cache');
const { outbound } = require('../core/http');

// Place name to coordinates. Location data is from GeoNames, which the app must credit.
const search = (query, fnName) => {
  const name = query.toLowerCase();
  return cached(`geocode:${name}`, 'geocoding', async () => {
    const url = 'https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name, count: '8', language: 'en', format: 'json' });
    // The "results" key is left out when nothing matches.
    const { results = [] } = await outbound({ service: 'Open-Meteo Geocoding', endpoint: 'search', fnName, url });
    return results.slice(0, 8).map((r) => ({ name: r.name, region: r.admin1 || '', country: r.country || '', lat: r.latitude, lng: r.longitude }));
  });
};

module.exports = { search };
