// Checks that are only safe on the throwaway server: jobs, every group, and abuse cases.
const assert = require('assert');
const { call, fn, run } = require('./lib/rest');

const m = { master: true };
const login = async (username) => ({ session: (await call('POST', '/login', { body: { username, password: process.env.DEMO_PASSWORD } })).sessionToken });
const count = async (cls, where) => (await call('GET', `/classes/${cls}`, { ...m, query: { where: JSON.stringify(where), count: 1, limit: 0 } })).count;
const step = async (name, work) => {
  try { await work(); console.log(`PASS  ${name}`); }
  catch (e) { console.log(`FAIL  ${name}: ${e.message}`); process.exitCode = 1; }
};

run(async () => {
  const [alex, jordan, dana] = [await login('alex'), await login('jordan'), await login('dana')];
  const trips = await fn('listTrips', {}, alex);
  const tripId = trips.find((t) => t.destinationSlug === 'charleston-sc').objectId;

  await step('demo trips and PTO balance', async () => {
    assert.strictEqual(trips.length, 2);
    assert.deepStrictEqual(trips.map((t) => t.ptoDays), [3, 1]);
    await assert.rejects(fn('createTrip', { destinationSlug: 'boston-ma', startDate: '2027-03-01', endDate: '2027-03-05' }, alex), /PTO_CAP/);
  });
  await step('client cannot create roles, classes, or touch disable flags', async () => {
    await assert.rejects(call('POST', '/roles', { ...alex, body: { name: 'trip_x', ACL: {} } }));
    await assert.rejects(call('POST', '/classes/Nonsense', { ...alex, body: {} }));
    const me = await call('GET', '/users/me', alex);
    await assert.rejects(call('PUT', `/users/${me.objectId}`, { ...alex, body: { isDisabled: true } }), /FORBIDDEN/);
    await assert.rejects(call('PUT', `/users/${me.objectId}`, { ...alex, body: { ptoCapPerTrip: 99 } }), /VALIDATION/);
  });
  await step('a user reads only their own _User row', async () => {
    const { results } = await call('GET', '/users', jordan);
    assert.deepStrictEqual(results.map((u) => u.username), ['jordan']);
  });
  await step('trip reminders: once per member and offset', async () => {
    for (let i = 0; i < 2; i += 1) await fn('runDailyTripReminders', { today: '2027-11-18' }, m);
    assert.strictEqual(await count('Notification', { type: 'trip_reminder' }), 2);
    await assert.rejects(fn('runDailyTripReminders', {}, alex), /FORBIDDEN/);
  });
  await step('weather check runs', async () => {
    const r = await fn('runWeatherCheck', {}, m);
    assert.strictEqual(r.failed, 0);
  });
  await step('weather alert: stored once per signature', async () => {
    const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    const t = await fn('createTrip', { destinationSlug: 'seattle-wa', startDate: day(3), endDate: day(9), status: 'planned' }, dana).catch(async (e) => {
      if (!/PTO_CAP/.test(e.message)) throw e;
      await fn('updateSettings', { ptoCapPerTrip: 7 }, dana);
      return fn('createTrip', { destinationSlug: 'seattle-wa', startDate: day(3), endDate: day(9) }, dana);
    });
    // Pretend an earlier check saw a different forecast, twice.
    for (let i = 0; i < 2; i += 1) {
      await call('PUT', `/classes/Trip/${t.objectId}`, { ...m, body: { lastWeatherSig: 'stale' } });
      await fn('runWeatherCheck', {}, m);
    }
    assert.strictEqual(await count('Notification', { type: 'weather_alert' }), 1);
    assert.strictEqual((await fn('getWeather', { tripId: t.objectId }, dana)).available, true);
    await fn('deleteTrip', { tripId: t.objectId }, dana);
  });
  await step('group A', async () => {
    const s = await fn('getProfileSummary', {}, alex);
    assert.strictEqual(s.pto.annual, 14);
    await fn('registerPushToken', { token: 'ExponentPushToken[local-test]', platform: 'ios' }, jordan);
    await fn('unregisterPushToken', { token: 'ExponentPushToken[local-test]' }, jordan);
    const n = await fn('listNotifications', {}, jordan);
    await fn('markNotificationsRead', { ids: n.items.map((x) => x.objectId) }, jordan);
    assert.strictEqual((await fn('toggleFavorite', { slug: 'paris' }, alex)).favorite, true);
    assert.deepStrictEqual(await fn('listFavorites', {}, alex), ['paris']);
    assert.strictEqual((await fn('getVisaNote', { slug: 'london' })).checkedOn, '2026-12-10');
    assert.strictEqual((await fn('getVisaNote', { slug: 'reykjavik' })).checkedOn, null);
  });
  await step('group B: profiles, airports, flexible search', async () => {
    const p = await fn('saveSearchProfile', { name: 'p', dateMode: 'flexible', flexMonths: ['2027-11'], airportIatas: ['EWR'], budgetCents: 300000 }, alex);
    const r = await fn('searchTrips', { profileId: p.objectId }, alex);
    assert.ok(r.results.length > 0 && r.results[0].estimate.total <= 300000);
    await assert.rejects(fn('searchTrips', { profileId: p.objectId }, jordan), /NOT_FOUND/);
    assert.strictEqual((await fn('listSearchProfiles', {}, alex)).length, 1);
    await fn('deleteSearchProfile', { id: p.objectId }, alex);
    const near = await fn('listNearbyAirports', { lat: 40.74, lng: -74.18 }, alex);
    assert.strictEqual(near[0].iata, 'EWR');
  });
  await step('group C: roles, removal revokes access', async () => {
    const d = await fn('getTrip', { tripId }, alex);
    const member = d.members.find((x) => x.displayName === 'Jordan Lee');
    await assert.rejects(fn('deleteTrip', { tripId }, jordan), /FORBIDDEN/);
    await assert.rejects(fn('getTrip', { tripId }, dana), /NOT_FOUND/);
    await fn('changeMemberRole', { memberId: member.memberId, role: 'viewer' }, alex);
    await assert.rejects(fn('estimateTrip', { tripId }, jordan), /FORBIDDEN/);
    await fn('updateTrip', { tripId, budgetCents: 250000 }, alex);
    await fn('removeMember', { memberId: member.memberId }, alex);
    await assert.rejects(call('GET', `/classes/Trip/${tripId}`, jordan));
    const again = await fn('inviteMember', { tripId, email: 'jordan.lee@example.com', role: 'editor' }, alex);
    await fn('respondToInvite', { memberId: again.memberId, accept: true }, jordan);
    await fn('leaveTrip', { tripId }, jordan);
  });
  await step('group D', async () => {
    const { expense } = await fn('addExpense', { tripId, amountCents: 5000, currency: 'EUR', category: 'food', date: '2027-11-25' }, alex);
    assert.ok(expense.fxRate > 0 && expense.amountUsdCents > 0);
    await fn('updateExpense', { expenseId: expense.objectId, amountCents: 6000 }, alex);
    const changed = (await fn('updateExpense', { expenseId: expense.objectId, currency: 'GBP' }, alex)).expense;
    assert.strictEqual(changed.currency, 'GBP');
    assert.notStrictEqual(changed.fxRate, expense.fxRate);
    assert.ok((await fn('getBudgetSummary', { tripId }, alex)).spentCents > 0);
    await fn('deleteExpense', { expenseId: expense.objectId }, alex);
    assert.ok((await fn('convertAmount', { amount: 1000, from: 'GBP' }, alex)).amountUsdCents > 0);
    assert.strictEqual((await fn('getCurrencyRate', { from: 'USD' }, alex)).rate, 1);
    assert.strictEqual((await fn('getWeather', { tripId }, alex)).available, false);
    const item = await fn('addPackingItem', { tripId, text: 'Socks' }, alex);
    assert.strictEqual((await fn('togglePackingItem', { itemId: item.objectId }, alex)).packed, true);
    await fn('deletePackingItem', { itemId: item.objectId }, alex);
    assert.ok((await fn('suggestPackingItems', { tripId }, alex)).length > 3);
    const spend = (over) => fn('addExpense', { tripId, amountCents: 100000, category: 'food', date: '2027-11-25', ...over }, alex);
    const bsd = (await spend({ currency: 'BSD' })).expense;
    assert.deepStrictEqual([bsd.fxSource, bsd.amountUsdCents], ['peg', 100000]);
    await assert.rejects(spend({ currency: 'CRC' }), /manualRate is required/);
    await assert.rejects(spend({ currency: 'CRC', manualRate: -1 }), /VALIDATION/);
    await assert.rejects(spend({ currency: 'GBP', manualRate: 2 }), /not allowed/);
    const crc = (await spend({ currency: 'CRC', manualRate: 0.002 })).expense;
    assert.deepStrictEqual([crc.fxSource, crc.amountUsdCents], ['manual', 200]);
    const edited = (await fn('updateExpense', { expenseId: crc.objectId, manualRate: 0.003 }, alex)).expense;
    assert.strictEqual(edited.amountUsdCents, 300);
  });
  await step('group E: generate (fallback) and edit', async () => {
    const r = await fn('generateItinerary', { tripId, pace: 'balanced', interests: ['history'] }, alex);
    assert.strictEqual(r.source, 'fallback');
    assert.ok(r.items.length > 0);
    const [a] = r.items;
    const edited = await fn('editItinerary', { tripId, ops: [{ op: 'drop', itemId: a.objectId }, { op: 'add', dayIndex: 0, title: 'Dinner' }] }, alex);
    assert.strictEqual(edited.items.length, r.items.length + 1);
  });
  await step('warmDestination, master only, and job removes duplicate keys', async () => {
    await assert.rejects(fn('warmDestination', { slug: 'boston-ma' }, alex), /FORBIDDEN/);
    const r = await fn('warmDestination', { slug: 'boston-ma' }, m);
    console.log(`      ${JSON.stringify(r)}`);
    const me = await call('GET', '/users/me', alex);
    const user = { __type: 'Pointer', className: '_User', objectId: me.objectId };
    for (let i = 0; i < 2; i += 1) await call('POST', '/classes/Notification', { ...m, body: { user, type: 't', dedupeKey: 'dup-test' } });
    assert.strictEqual((await fn('runDailyTripReminders', {}, m)).duplicatesRemoved, 1);
    assert.strictEqual(await count('Notification', { dedupeKey: 'dup-test' }), 1);
  });
  await step('warmCaches script fills the cache', async () => {
    process.env.WARM_PAUSE_MS = '500';
    // Run it without blocking this process, or idle connections to the server go stale.
    await new Promise((resolve, reject) => require('child_process').spawn(process.execPath, [require.resolve('./warmCaches'), 'savannah-ga'], { stdio: 'inherit' })
      .on('exit', (code) => (code ? reject(new Error(`warmCaches exited ${code}`)) : resolve())));
    assert.strictEqual(await count('APICache', { key: 'wikisummary:savannah-ga' }), 1);
  });
  await step('group G: push, monitoring, audit, disable', async () => {
    const sent = await fn('adminSendPush', { audience: 'has trip', title: 'Hi', body: 'There' }, dana);
    assert.ok(sent.recipients >= 1);
    const { services } = await fn('adminGetApiMonitoring', {}, dana);
    assert.ok(services.length > 0);
    services.forEach((s) => console.log(`      ${s.service}: ${s.calls} calls, success ${s.successRate}`));
    assert.ok((await fn('adminListTrips', {}, dana)).total >= 2);
    const { users } = await fn('adminListUsers', { search: 'jordan' }, dana);
    await fn('adminSetUserDisabled', { userId: users[0].id, disabled: true, reason: 'test' }, dana);
    await assert.rejects(fn('listTrips', {}, jordan));
    await assert.rejects(login('jordan'), /FORBIDDEN/);
    await fn('adminSetUserDisabled', { userId: users[0].id, disabled: false }, dana);
    await login('jordan');
    assert.ok((await fn('adminListAuditLog', {}, dana)).entries.length >= 3);
  });
});
