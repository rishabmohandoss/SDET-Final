// Create or extend every class. Safe to run twice; never deletes a class, field or index.
const { call, run } = require('./lib/rest');
const C = require('../config/constants');

const S = { type: 'String' };
const N = { type: 'Number' };
const B = { type: 'Boolean' };
const Dt = { type: 'Date' };
const A = { type: 'Array' };
const O = { type: 'Object' };
const P = (targetClass) => ({ type: 'Pointer', targetClass });
const def = (type, defaultValue) => ({ ...type, defaultValue });
const fields = (type, names) => Object.fromEntries(names.split(' ').map((n) => [n, type]));

const signedIn = { requiresAuthentication: true };
const everyone = { '*': true };
const clp = (read, over = {}) => ({ find: read, get: read, count: read, create: {}, update: {}, delete: {}, addField: {}, protectedFields: { '*': [] }, ...over });
const PUBLIC = clp(everyone);
const PRIVATE = clp(signedIn);
const CLOSED = clp({});

const CLASSES = {
  _User: {
    clp: clp(signedIn, { create: everyone, update: signedIn, protectedFields: { '*': ['email'] } }),
    fields: {
      displayName: S, timezone: def(S, C.USER_DEFAULTS.timezone),
      ptoAnnualDays: def(N, C.USER_DEFAULTS.ptoAnnualDays), ptoCapPerTrip: def(N, C.USER_DEFAULTS.ptoCapPerTrip),
      homeAirportIatas: A, notificationsEnabled: def(B, true), isDisabled: def(B, false), disabledReason: S, lastSeenAt: Dt,
    },
  },
  _Role: { clp: CLOSED, fields: {} },
  Holiday: { clp: PUBLIC, fields: { year: N, key: S, name: S, date: S, observedDate: S, weekday: N }, indexes: { year_key: { year: 1, key: 1 } } },
  Airport: { clp: PUBLIC, fields: { ...fields(S, 'iata name city state country'), lat: N, lng: N, tzOffsetHours: N, isMajor: B }, indexes: { iata_1: { iata: 1 } } },
  Destination: {
    clp: PUBLIC,
    fields: {
      ...fields(S, 'slug name region country nearestAirportIata currency wikiTitle climateNote visaNote visaUrl visaCheckedOn'),
      ...fields(N, 'lat lng tzOffsetHours stayTier transportTier foodTier activitiesTier demandMultiplier'),
      isInternational: B, seasonMultipliers: A, interests: A, active: B,
    },
    indexes: { slug_1: { slug: 1 } },
  },
  SearchProfile: {
    clp: PRIVATE,
    fields: {
      owner: P('_User'), ...fields(S, 'name mode dateMode startDate endDate objective placeMode destinationSlug budgetType travelerType'),
      ...fields(N, 'tripLengthMin tripLengthMax ptoCap radiusMiles budgetCents flexPct adults children'),
      flexMonths: A, interests: A, airportIatas: A, isDefault: B,
    },
  },
  Trip: {
    clp: PRIVATE,
    fields: {
      owner: P('_User'), ...fields(S, 'title destinationSlug startDate endDate windowKey originIata travelerType budgetType status lastWeatherSig'),
      ...fields(N, 'ptoDays daysOff freeDays adults children budgetCents flexPct'),
      ptoDates: A, rainDays: A, estimate: O, estimateAt: Dt, deletedAt: Dt,
    },
  },
  TripMember: {
    clp: PRIVATE,
    fields: { trip: P('Trip'), user: P('_User'), role: S, status: S, invitedEmail: S, invitedBy: P('_User'), expiresAt: Dt },
    indexes: { trip_user: { _p_trip: 1, _p_user: 1 } },
  },
  ItineraryItem: {
    clp: PRIVATE,
    fields: {
      trip: P('Trip'), ...fields(N, 'dayIndex position durationMin costCents rankScore lat lng'),
      ...fields(S, 'startTime title placeKey category reason source status'), indoor: B,
    },
  },
  Expense: {
    clp: PRIVATE,
    fields: { trip: P('Trip'), createdBy: P('_User'), ...fields(N, 'amountCents amountUsdCents fxRate'), ...fields(S, 'currency fxRateDate fxSource category date note') },
  },
  PackingItem: { clp: PRIVATE, fields: { trip: P('Trip'), text: S, group: S, packed: B, createdBy: P('_User'), packedBy: P('_User'), packedAt: Dt } },
  Favorite: { clp: PRIVATE, fields: { user: P('_User'), destinationSlug: S }, indexes: { user_slug: { _p_user: 1, destinationSlug: 1 } } },
  Notification: {
    clp: PRIVATE,
    fields: { user: P('_User'), ...fields(S, 'type title body dedupeKey pushStatus expoTicketId errorCode'), data: O, readAt: Dt, sentAt: Dt, receiptCheckedAt: Dt },
    indexes: { dedupeKey_1: { dedupeKey: 1 } },
  },
  PushToken: { clp: PRIVATE, fields: { user: P('_User'), token: S, platform: S, active: B, lastSeenAt: Dt }, indexes: { token_1: { token: 1 } } },
  APICache: { clp: CLOSED, fields: { key: S, source: S, payload: O, fetchedAt: Dt, expiresAt: Dt }, indexes: { key_1: { key: 1 } } },
  ApiCallLog: { clp: CLOSED, fields: { service: S, endpoint: S, ok: B, statusCode: N, durationMs: N, fnName: S }, indexes: { service_1: { service: 1 } } }, // createdAt cannot be indexed through the schema API
  AdminActionLog: { clp: CLOSED, fields: { admin: P('_User'), action: S, targetType: S, targetId: S, details: O } },
  AppSetting: { clp: CLOSED, fields: { key: S, value: O }, indexes: { key_1: { key: 1 } } },
  RateLimit: { clp: CLOSED, fields: { user: P('_User'), key: S, windowStart: Dt, count: N }, indexes: { user_key: { _p_user: 1, key: 1 } } },
};

module.exports = CLASSES;
if (require.main !== module) return;

run(async () => {
  const { results } = await call('GET', '/schemas', { master: true });
  const existing = new Map(results.map((s) => [s.className, s]));
  for (const [className, spec] of Object.entries(CLASSES)) {
    const current = existing.get(className);
    const newFields = Object.fromEntries(Object.entries(spec.fields).filter(([k]) => !current || !current.fields[k]));
    const body = { className, fields: newFields, classLevelPermissions: spec.clp };
    await call(current ? 'PUT' : 'POST', `/schemas/${className}`, { master: true, body });
    // Indexes go in a second step so their columns already exist.
    const indexes = Object.fromEntries(Object.entries(spec.indexes || {}).filter(([k]) => !(current && current.indexes && current.indexes[k])));
    if (Object.keys(indexes).length) {
      try {
        await call('PUT', `/schemas/${className}`, { master: true, body: { className, indexes } });
      } catch (e) {
        console.warn(`  index on ${className} not created: ${e.message}`);
        process.exitCode = 2;
      }
    }
    console.log(`${current ? 'updated' : 'created'} ${className}`);
  }
});
