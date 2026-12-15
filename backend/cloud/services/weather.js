const { cached } = require('../core/cache');
const { outbound } = require('../core/http');
const { isRainy } = require('../lib/weather');

// 16 day daily forecast for a destination, cached.
const forecast = (destination, fnName) => cached(`forecast:${destination.slug}`, 'forecast', async () => {
  const url = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
    latitude: destination.lat, longitude: destination.lng, timezone: 'auto', forecast_days: '16',
    daily: 'precipitation_probability_max,precipitation_sum,temperature_2m_max,temperature_2m_min',
  });
  const { daily } = await outbound({ service: 'open-meteo', endpoint: 'forecast', fnName, url });
  return daily.time.map((date, i) => {
    const day = {
      date, precipProbability: daily.precipitation_probability_max[i], precipMm: daily.precipitation_sum[i],
      tempMaxC: daily.temperature_2m_max[i], tempMinC: daily.temperature_2m_min[i],
    };
    return { ...day, rainy: isRainy(day) };
  });
});

// Days of the forecast that fall inside [startDate, endDate].
const forRange = async (destination, startDate, endDate, fnName) =>
  (await forecast(destination, fnName)).filter((d) => d.date >= startDate && d.date <= endDate);

module.exports = { forecast, forRange };
