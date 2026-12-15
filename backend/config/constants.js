// Every business number lives here. "TODO confirm" marks placeholders.
// After editing, run `npm run build` (npm test and npm run deploy do it for you).
module.exports = {
  EFFICIENCY_PTO_OFFSET: 0.5,
  OBJECTIVE_WEIGHTS: {
    minimize_pto: { e: 0.7, d: 0.3 },
    balanced: { e: 0.5, d: 0.5 },
    maximize_time: { e: 0.3, d: 0.7 },
  },
  SCORE_NORMALIZATION: 'minmax', // TODO confirm: min-max across candidates; all-equal counts as 1
  MIN_WINDOW_DAYS: 3, // TODO confirm
  MAX_WINDOW_DAYS: 16, // TODO confirm

  TRAVEL: { kmPerHour: 800, baseFlightHours: 0.75, longHaulKm: 5000, longHaulExtraHours: 1.5, doorExtraHours: 3, hoursPerTimeZone: 0.25, usableHoursPerDay: 16 },

  // TODO confirm: distance is in miles and the result is per person, one way.
  FARE: { base: 60, perMile: 0.075, breakMiles: 4000, perMileBeyond: 0.11 },

  TIER_CENTS: {
    stayPerRoomNight: [9000, 14000, 22000, 35000],
    transportPerPersonDay: [1000, 1800, 3000, 4500],
    foodPerPersonDay: [3500, 5500, 8000, 11000],
    activitiesPerPersonDay: [2000, 3500, 5000, 7000],
  },
  ADULTS_PER_ROOM: 2,
  // TODO confirm how children count on each line (1 = same as an adult). Rooms use adults only.
  CHILD_FACTOR: { flights: 1, transport: 1, food: 1, activities: 1 },
  GROUND_COST_CENTS: 900, // TODO confirm: flat airport ground cost per trip
  BUFFER_RATE: 0.1,

  DEFAULT_FLEX_PCT: 15,
  BUDGET_WARN_RATIO: 0.8,

  PAIR_WEIGHTS: { time: 0.35, budget: 0.25, interest: 0.2, weather: 0.2 },
  // TODO confirm: budget fit is 0.5..1 within budget and 0.5..0 across the flex band.
  // TODO confirm: before a forecast exists, weather comfort is the month's season multiplier
  // scaled between that destination's lowest and highest month (a stand-in, not climate data).

  SEARCH: { maxWindows: 10, maxDestinations: 40, maxAirports: 8, finalists: 5, results: 10 },
  AIRPORTS: { min: 1, max: 8, minRadius: 10, maxRadius: 300, defaultRadius: 75 },
  MAX_SEARCH_PROFILES: 10,

  USER_DEFAULTS: { timezone: 'America/New_York', ptoAnnualDays: 14, ptoCapPerTrip: 2 },
  PTO_ANNUAL_RANGE: [0, 60],
  PTO_CAP_RANGE: [1, 10],
  INVITE_EXPIRY_DAYS: 14, // TODO confirm

  WEATHER: { rainProbability: 60, rainMm: 5, horizonDays: 16 },

  // Currencies pegged to the US dollar that the rate service does not list: USD per 1 unit.
  PEGGED_RATES: { BSD: 1 },
  MANUAL_RATE_RANGE: [0.000001, 10], // TODO confirm: allowed USD per 1 unit for a typed-in rate

  // Itinerary time budget, so a request stays under 40 seconds even with a cold cache.
  ITINERARY_DEADLINE_MS: 36000,
  PLACES_WAIT_MS: 18000,
  WEATHER_WAIT_MS: 4000,

  // TODO tune
  CACHE_TTL_HOURS: { forecast: 3, holidays: 720, rates: 12, overpass: 168, mediawiki: 720, geocoding: 720 },
  // TODO tune (AppSetting overrides these at run time)
  APP_SETTING_DEFAULTS: {
    itineraryPerHour: 6,
    searchPerHour: 30,
    claudeDailyCallLimit: 500, // TODO confirm
    claudeRankingEnabled: true,
    windowSuggestionsEnabled: true,
    windowWatch: false,
  },

  REMINDER_OFFSETS_DAYS: [30, 7, 1], // TODO confirm
  API_LOG_RETENTION_DAYS: 30,
  PUSH_BATCH_SIZE: 100,
  RECEIPT_MIN_AGE_MINUTES: 15,
  SERVICE_SUCCESS_FLOOR: 0.97,

  CLAUDE: { defaultModel: 'claude-haiku-5-5', timeoutMs: 25000, maxTokens: 4000, maxCandidates: 60 },
  PACE_ITEMS_PER_DAY: { relaxed: 2, balanced: 3, packed: 5 }, // TODO confirm
  // TODO confirm: assumed cost per person for one itinerary item
  ITEM_COST_CENTS: { park: 0, viewpoint: 0, beach: 0, landmark: 0, museum: 1800, gallery: 1200, attraction: 2500, zoo: 3000, theatre: 4000, market: 1000, other: 1500 },
  ITINERARY_START_TIMES: ['09:00', '11:00', '14:00', '16:30', '19:00'],
};
