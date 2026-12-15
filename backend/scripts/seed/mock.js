// Ten made-up users with trips, expenses, packing items, favorites and saved searches.
// All data is invented (example.com emails). Safe to run twice.
const { call, fn, need, run, requestCount } = require('../lib/rest');

// username, name, home airport, time zone, PTO days, destination, start, end, budget in dollars
const USERS = [
  ['maya', 'Maya Patel', 'EWR', 'America/New_York', 15, 'boston-ma', '2027-09-04', '2027-09-06', 700],
  ['liam', "Liam O'Connor", 'BOS', 'America/New_York', 12, 'montreal', '2027-10-09', '2027-10-11', 650],
  ['sofia', 'Sofia Ramirez', 'MIA', 'America/New_York', 10, 'san-juan-pr', '2027-01-16', '2027-01-18', 800],
  ['noah', 'Noah Kim', 'ORD', 'America/Chicago', 14, 'nashville-tn', '2027-05-29', '2027-05-31', 600],
  ['aisha', 'Aisha Bello', 'ATL', 'America/New_York', 18, 'new-orleans-la', '2027-02-13', '2027-02-15', 750],
  ['ethan', 'Ethan Brooks', 'DEN', 'America/Denver', 11, 'santa-fe-nm', '2027-06-18', '2027-06-20', 550],
  ['priya', 'Priya Shah', 'SFO', 'America/Los_Angeles', 16, 'portland-or', '2027-07-03', '2027-07-05', 700],
  ['lucas', 'Lucas Martin', 'JFK', 'America/New_York', 13, 'paris', '2027-11-25', '2027-11-28', 1800],
  ['chloe', 'Chloe Nguyen', 'SEA', 'America/Los_Angeles', 14, 'vancouver', '2027-09-04', '2027-09-06', 650],
  ['omar', 'Omar Haddad', 'DFW', 'America/Chicago', 12, 'san-antonio-tx', '2027-11-11', '2027-11-14', 500],
];

run(async () => {
  if (process.env.APP_ENV !== 'development') throw new Error('Refusing to run: APP_ENV is not "development"');
  need('DEMO_PASSWORD');
  const password = process.env.DEMO_PASSWORD;

  for (const [i, [username, displayName, airport, timezone, pto, slug, startDate, endDate, budget]] of USERS.entries()) {
    const email = `${username}@example.com`;
    const found = await call('GET', '/users', { master: true, query: { where: JSON.stringify({ username }) } });
    if (!found.results.length) await call('POST', '/users', { body: { username, displayName, email, password } });
    const a = { session: (await call('POST', '/login', { body: { username, password } })).sessionToken };

    await fn('updateSettings', { timezone, ptoAnnualDays: pto, homeAirportIatas: [airport] }, a);
    if ((await fn('listTrips', {}, a)).length) { console.log(`${username}: already seeded`); continue; }

    const place = slug.replace(/-[a-z]{2}$/, '').split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
    const { objectId: tripId } = await fn('createTrip', { title: `${place} getaway`, destinationSlug: slug, startDate, endDate, originIata: airport, budgetCents: budget * 100 }, a);
    for (const [amount, category, note] of [[18500 + i * 900, 'stay', 'Hotel deposit'], [4200 + i * 250, 'food', 'Dinner'], [2500 + i * 100, 'activities', 'Tickets']]) {
      await fn('addExpense', { tripId, amountCents: amount, currency: 'USD', category, date: startDate, note }, a);
    }
    for (const text of ['Phone charger', 'Comfortable shoes', 'Photo ID']) await fn('addPackingItem', { tripId, text }, a);
    await fn('generateItinerary', { tripId, pace: ['relaxed', 'balanced', 'packed'][i % 3] }, a);
    await fn('toggleFavorite', { slug }, a);
    await fn('saveSearchProfile', { name: 'My long weekends', airportIatas: [airport], isDefault: true }, a);
    console.log(`${username}: account, trip, 3 expenses, 3 packing items, itinerary, favorite, saved search`);
  }
  console.log(`Requests used: ${requestCount()}`);
});
