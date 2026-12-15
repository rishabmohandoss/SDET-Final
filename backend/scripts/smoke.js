// End to end check of the deployed functions with the JavaScript key and demo users (master key only for refreshHolidays).
const { call, fn, need, run, requestCount } = require('./lib/rest');

let failures = 0;
const check = (name, ok, extra = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ` ${extra}`}`);
};
const refused = async (name, promise, pattern) => {
  try { await promise; check(name, false, 'was allowed'); }
  catch (e) { check(name, pattern.test(e.message) || pattern.test(String(e.code)), `got "${e.message}"`); }
};
const login = async (username) => ({ session: (await call('POST', '/login', { body: { username, password: process.env.DEMO_PASSWORD } })).sessionToken });

run(async () => {
  need('DEMO_PASSWORD', 'PARSE_JS_KEY');
  const [alex, jordan, dana] = [await login('alex'), await login('jordan'), await login('dana')];

  const { windows } = await fn('getHolidayWindows', { year: 2027, ptoCap: 4 }, alex);
  const has = (s, e, days, pto) => windows.some((w) => w.startDate === s && w.endDate === e && w.daysOff === days && w.ptoDays === pto);
  check('Thanksgiving 2027: 4 days for 1 PTO', has('2027-11-25', '2027-11-28', 4, 1));
  check('Thanksgiving 2027: 9 days for 4 PTO', has('2027-11-20', '2027-11-28', 9, 4));

  for (const c of ['Holiday', 'Airport', 'Destination']) {
    await refused(`signed out cannot write ${c}`, call('POST', `/classes/${c}`, { body: {} }), /permission|denied|unauthorized|119/i);
  }
  for (const c of ['_User', 'Trip', 'TripMember', 'ItineraryItem', 'Expense', 'PackingItem', 'SearchProfile', 'Notification', 'Favorite', 'PushToken', 'AppSetting', 'APICache', 'ApiCallLog', 'AdminActionLog', 'RateLimit', '_Role']) {
    await refused(`signed out cannot read ${c}`, call('GET', c === '_User' ? '/users' : c === '_Role' ? '/roles' : `/classes/${c}`), /permission|denied|unauthorized|119|101|209/i);
    if (!c.startsWith('_')) await refused(`signed out cannot write ${c}`, call('POST', `/classes/${c}`, { body: {} }), /permission|denied|unauthorized|119|101|209/i);
  }

  const places = await fn('searchPlaces', { query: 'Newark' }, alex);
  check('searchPlaces finds a city', places.length > 0 && places.length <= 8 && Number.isFinite(places[0].lat), JSON.stringify(places).slice(0, 200));
  check('its coordinates find airports', (await fn('listNearbyAirports', { lat: places[0].lat, lng: places[0].lng }, alex)).length > 0);
  await refused('searchPlaces rejects a short query', fn('searchPlaces', { query: 'a' }, alex), /VALIDATION/);
  await refused('signed out cannot call searchPlaces', fn('searchPlaces', { query: 'Newark' }), /FORBIDDEN|sign|log|209|119/i);
  const holidays = await fn('refreshHolidays', { year: 2027 }, { master: true });
  check('refreshHolidays agrees with the Holiday table', holidays.checked === 11 && !holidays.differences.length, JSON.stringify(holidays));
  await refused('normal user cannot call refreshHolidays', fn('refreshHolidays', { year: 2027 }, alex), /FORBIDDEN/);
  const services = (await fn('adminGetApiMonitoring', {}, dana)).services.map((s) => s.service || s.name);
  check('monitoring lists Nager.Date', services.includes('Nager.Date'), JSON.stringify(services));

  const make = () => fn('createTrip', { destinationSlug: 'boston-ma', startDate: '2027-09-04', endDate: '2027-09-06', originIata: 'EWR', budgetCents: 10000 }, alex);
  const temp = await make();
  check('create trip', !!temp.objectId);
  check('delete trip', (await fn('deleteTrip', { tripId: temp.objectId }, alex)).deleted);

  const trip = await make();
  const tripId = trip.objectId;
  try {
    const { memberId } = await fn('inviteMember', { tripId, email: 'jordan.lee@example.com', role: 'viewer' }, alex);
    await refused('invitee cannot see the trip before accepting', fn('getTrip', { tripId }, jordan), /NOT_FOUND/);
    check('invite accepted', (await fn('respondToInvite', { memberId, accept: true }, jordan)).status === 'accepted');
    check('accepted viewer sees the trip', (await fn('getTrip', { tripId }, jordan)).myRole === 'viewer');
    check('role ACL lets the viewer read directly', (await call('GET', `/classes/Trip/${tripId}`, jordan)).objectId === tripId);
    await refused('viewer cannot write', fn('addPackingItem', { tripId, text: 'Socks' }, jordan), /FORBIDDEN/);
    await refused('direct client write is refused', call('PUT', `/classes/Trip/${tripId}`, { ...alex, body: { title: 'x' } }), /permission|denied|FORBIDDEN|119/i);

    const spend = (amountCents) => fn('addExpense', { tripId, amountCents, currency: 'USD', category: 'food', date: '2027-09-04' }, alex);
    check('50% raises no alert', (await spend(5000)).budgetAlert === false);
    check('crossing 80% alerts', (await spend(4000)).budgetAlert === true);
    check('alert fires only once', (await spend(500)).budgetAlert === false);

    await refused('normal user refused an admin function', fn('adminGetDashboard', {}, alex), /FORBIDDEN/);
    check('admin allowed', !!(await fn('adminGetDashboard', {}, dana)).users);

    const before = (await fn('adminGetSettings', {}, dana)).searchPerHour;
    try {
      await fn('adminUpdateSettings', { settings: { searchPerHour: 1 } }, dana);
      const search = () => fn('searchTrips', { profile: { dateMode: 'pinned', startDate: '2027-11-25', endDate: '2027-11-28', destinationSlug: 'charleston-sc', airportIatas: ['EWR'] } }, jordan);
      await search().catch(() => {});
      await refused('rate limit refusal', search(), /RATE_LIMITED/);
    } finally {
      await fn('adminUpdateSettings', { settings: { searchPerHour: before } }, dana);
    }
  } finally {
    await fn('deleteTrip', { tripId }, alex);
  }
  console.log(`\n${failures ? `${failures} FAILED` : 'All smoke checks passed'}. Requests used: ${requestCount()}`);
  if (failures) process.exitCode = 1;
});
