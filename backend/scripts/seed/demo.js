// Development demo data. Refuses to run anywhere else.
const { call, fn, need, run } = require('../lib/rest');

const USERS = [
  { username: 'alex', displayName: 'Alex Rivera', email: 'alex.rivera@example.com' },
  { username: 'jordan', displayName: 'Jordan Lee', email: 'jordan.lee@example.com' },
  { username: 'dana', displayName: 'Dana Whitfield', email: 'dana.whitfield@example.com' },
];

run(async () => {
  if (process.env.APP_ENV !== 'development') throw new Error('Refusing to run: APP_ENV is not "development"');
  need('DEMO_PASSWORD');
  const password = process.env.DEMO_PASSWORD;
  const session = {};
  for (const u of USERS) {
    const found = await call('GET', '/users', { master: true, query: { where: JSON.stringify({ username: u.username }) } });
    if (!found.results.length) await call('POST', '/users', { body: { ...u, password } });
    session[u.username] = (await call('POST', '/login', { body: { username: u.username, password } })).sessionToken;
  }
  require('child_process').execFileSync(process.execPath, [require.resolve('../addAdmin'), 'dana'], { stdio: 'inherit' });

  const alex = { session: session.alex };
  // Portland uses 3 PTO days, more than the default cap of 2.
  await fn('updateSettings', { ptoAnnualDays: 14, ptoCapPerTrip: 3, homeAirportIatas: ['EWR'] }, alex);
  const trips = await fn('listTrips', {}, alex);
  const ensure = async (trip) => trips.find((t) => t.title === trip.title) || fn('createTrip', trip, alex);
  await ensure({ title: 'Portland ME long weekend', destinationSlug: 'portland-me', startDate: '2027-05-29', endDate: '2027-06-03' });
  const charleston = await ensure({ title: 'Charleston Thanksgiving', destinationSlug: 'charleston-sc', startDate: '2027-11-25', endDate: '2027-11-28', adults: 2, travelerType: 'friends' });
  const detail = await fn('getTrip', { tripId: charleston.objectId }, alex);
  if (!detail.members.some((m) => m.displayName === 'Jordan Lee' && m.status === 'accepted')) {
    const { memberId } = await fn('inviteMember', { tripId: charleston.objectId, email: USERS[1].email, role: 'editor' }, alex);
    await fn('respondToInvite', { memberId, accept: true }, { session: session.jordan });
  }
  console.log('Demo data ready: alex, jordan, dana (admin)');
});
