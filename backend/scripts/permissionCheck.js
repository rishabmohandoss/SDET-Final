// Live permission check using only the JavaScript key and demo user sessions (never the master key).
// Writes docs/permissions_test_results.md.
const fs = require('fs');
const path = require('path');
const { call, fn, need, run } = require('./lib/rest');

const results = [];
const record = (area, check, ok, detail) => {
  results.push({ area, check, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${check}: ${detail}`);
};
const refused = async (area, check, attempt) => {
  try {
    await attempt();
    record(area, check, false, 'was allowed');
  } catch (e) {
    record(area, check, true, `refused (${e.code ?? e.status}: ${e.message})`.replace(/\|/g, '/'));
  }
};
const login = async (username) => ({ session: (await call('POST', '/login', { body: { username, password: process.env.DEMO_PASSWORD } })).sessionToken });

run(async () => {
  need('DEMO_PASSWORD', 'PARSE_JS_KEY');
  const [alex, jordan, dana] = [await login('alex'), await login('jordan'), await login('dana')];

  for (const c of ['Trip', 'Expense', 'Notification', 'AppSetting', 'ApiCallLog']) {
    await refused('Signed out', `signed out cannot read ${c}`, () => call('GET', `/classes/${c}`));
  }

  const trip = await fn('createTrip', { title: 'Permission check', destinationSlug: 'boston-ma', startDate: '2027-09-04', endDate: '2027-09-06' }, alex);
  const tripId = trip.objectId;
  try {
    // Dana is an admin but not a member of this trip.
    await refused('Other user', "a non-member cannot read another user's trip directly", () => call('GET', `/classes/Trip/${tripId}`, jordan));
    await refused('Other user', "a non-member cannot read it through getTrip", () => fn('getTrip', { tripId }, jordan));
    await refused('Other user', 'an admin who is not a member cannot read it directly', () => call('GET', `/classes/Trip/${tripId}`, dana));
    const found = (await call('GET', '/classes/Trip', { ...jordan, query: { where: JSON.stringify({ objectId: tripId }) } })).results;
    record('Other user', 'it does not show up in their queries', found.length === 0, `${found.length} rows`);

    const { memberId } = await fn('inviteMember', { tripId, email: 'jordan.lee@example.com', role: 'viewer' }, alex);
    await fn('respondToInvite', { memberId, accept: true }, jordan);
    record('Viewer', 'viewer can read the trip', (await call('GET', `/classes/Trip/${tripId}`, jordan)).objectId === tripId, 'read');
    await refused('Viewer', 'viewer cannot add a packing item', () => fn('addPackingItem', { tripId, text: 'Socks' }, jordan));
    await refused('Viewer', 'viewer cannot add an expense', () => fn('addExpense', { tripId, amountCents: 100, currency: 'USD', category: 'food', date: '2027-09-04' }, jordan));
    await refused('Viewer', 'viewer cannot edit the trip', () => fn('updateTrip', { tripId, title: 'x' }, jordan));
    await refused('Viewer', 'viewer cannot write the Trip row directly', () => call('PUT', `/classes/Trip/${tripId}`, { ...jordan, body: { title: 'x' } }));
  } finally {
    await fn('deleteTrip', { tripId }, alex);
  }

  await refused('Non-admin', 'non-admin cannot call adminGetDashboard', () => fn('adminGetDashboard', {}, jordan));
  await refused('Non-admin', 'non-admin cannot call adminUpdateSettings', () => fn('adminUpdateSettings', { settings: { searchPerHour: 999 } }, jordan));
  await refused('Class creation', 'signed in client cannot create a class', () => call('POST', '/classes/PermissionProbe', { ...jordan, body: { a: 1 } }));
  await refused('Class creation', 'signed out client cannot create a class', () => call('POST', '/classes/PermissionProbe', { body: { a: 1 } }));

  const failed = results.filter((r) => !r.ok).length;
  fs.writeFileSync(path.join(__dirname, '../docs/permissions_test_results.md'), [
    '# Permission test results', '',
    `Live app, ${new Date().toISOString().slice(0, 10)}. ${results.length - failed} of ${results.length} passed.`,
    'Run with `node scripts/permissionCheck.js`: JavaScript key and demo user sessions only, no master key.', '',
    '| Area | Check | Result | Server said |', '|---|---|---|---|',
    ...results.map((r) => `| ${r.area} | ${r.check} | ${r.ok ? 'PASS' : 'FAIL'} | ${r.detail} |`), '',
  ].join('\n'));
  console.log(`${results.length - failed}/${results.length} passed`);
  if (failed) process.exitCode = 1;
});
