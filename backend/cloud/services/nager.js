const { outbound } = require('../core/http');

// US public holidays as Nager.Date reports them (observed dates). Not cached: this is a cross check.
const usHolidays = (year, fnName) => outbound({
  service: 'Nager.Date', endpoint: 'publicholidays', fnName, url: `https://date.nager.at/api/v3/PublicHolidays/${year}/US`,
});

module.exports = { usHolidays };
