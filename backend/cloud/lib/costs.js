const C = require('../generated/constants');

// One-way fare per person, in cents.
const fareCents = (miles, season = 1, demand = 1) => {
  const F = C.FARE;
  const dollars = F.base + F.perMile * Math.min(miles, F.breakMiles) + F.perMileBeyond * Math.max(miles - F.breakMiles, 0);
  return Math.round(dollars * season * demand * 100);
};

const estimate = ({ days, adults, children = 0, tiers, flightsCents, groundCents = C.GROUND_COST_CENTS }) => {
  const tier = (table, t) => C.TIER_CENTS[table][t - 1];
  const people = (line) => adults + children * C.CHILD_FACTOR[line];
  const nights = Math.max(days - 1, 0);
  const rooms = Math.max(Math.ceil(adults / C.ADULTS_PER_ROOM), 1);
  const lines = {
    flights: flightsCents,
    stay: tier('stayPerRoomNight', tiers.stay) * nights * rooms,
    transport: Math.round(tier('transportPerPersonDay', tiers.transport) * days * people('transport')),
    food: Math.round(tier('foodPerPersonDay', tiers.food) * days * people('food')),
    activities: Math.round(tier('activitiesPerPersonDay', tiers.activities) * days * people('activities')),
    ground: groundCents,
  };
  const subtotal = Object.values(lines).reduce((a, b) => a + b, 0);
  // The buffer is rounded to a whole dollar.
  const buffer = Math.round((subtotal * C.BUFFER_RATE) / 100) * 100;
  return { ...lines, buffer, total: subtotal + buffer };
};

// Estimate for a destination from an origin airport on given dates.
const estimateTripCost = ({ origin, destination, startDate, days, adults, children = 0 }) => {
  const { distanceKm, kmToMiles } = require('./travel');
  const miles = kmToMiles(distanceKm(origin, destination));
  const month = Number(startDate.slice(5, 7)) - 1;
  const oneWay = fareCents(miles, destination.seasonMultipliers[month], destination.demandMultiplier);
  const seats = adults + children * C.CHILD_FACTOR.flights;
  return estimate({
    days, adults, children, flightsCents: Math.round(oneWay * 2 * seats),
    tiers: { stay: destination.stayTier, transport: destination.transportTier, food: destination.foodTier, activities: destination.activitiesTier },
  });
};

module.exports = { fareCents, estimate, estimateTripCost };
