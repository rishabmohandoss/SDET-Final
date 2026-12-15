// After deploy: one real Claude ranking, one fake push token, and both jobs by hand with their logs.
const assert = require('assert');
const { call, fn, need, run, requestCount } = require('./lib/rest');

const m = { master: true };
const login = async (username) => ({ session: (await call('POST', '/login', { body: { username, password: process.env.DEMO_PASSWORD } })).sessionToken });
const latest = async (cls, where) => (await call('GET', `/classes/${cls}`, { ...m, query: { where: JSON.stringify(where), order: '-createdAt', limit: 1 } })).results[0];

run(async () => {
  need('DEMO_PASSWORD');
  const [alex, dana] = [await login('alex'), await login('dana')];
  const trip = (await fn('listTrips', {}, alex)).find((t) => t.destinationSlug === 'charleston-sc');

  const started = Date.now();
  const itinerary = await fn('generateItinerary', { tripId: trip.objectId, pace: 'balanced', interests: ['history', 'food'] }, alex);
  console.log(`Itinerary: source=${itinerary.source}, ${itinerary.items.length} items, ${Date.now() - started} ms`);
  const claude = await latest('ApiCallLog', { service: 'anthropic' });
  console.log(claude ? `Claude call: ok=${claude.ok}, status ${claude.statusCode}, ${claude.durationMs} ms` : 'Claude was not called: is ANTHROPIC_API_KEY set in the Back4App environment variables?');

  const token = 'ExponentPushToken[tripsmart-fake-check]';
  await fn('registerPushToken', { token, platform: 'ios' }, dana);
  const sent = await fn('adminSendPush', { audience: 'test devices', title: 'Check', body: 'Fake token test' }, dana);
  const row = await latest('Notification', { type: 'admin_broadcast' });
  const saved = await latest('PushToken', { token });
  console.log(`Push to fake token: ${JSON.stringify(sent)}, status=${row.pushStatus}, error=${row.errorCode || 'none yet'}, token active=${saved.active}`);
  await fn('unregisterPushToken', { token }, dana);
  assert.ok(['failed', 'ticketed'].includes(row.pushStatus), 'push result was not recorded');

  for (const job of ['dailyTripReminders', 'weatherCheck']) {
    await call('POST', `/jobs/${job}`, { ...m, body: {} });
    let status;
    for (let i = 0; i < 30; i += 1) {
      await new Promise((r) => setTimeout(r, 2000));
      status = await latest('_JobStatus', { jobName: job });
      if (status && status.status !== 'running') break;
    }
    console.log(`Job ${job}: ${status ? `${status.status} ${status.message || ''}` : 'no status recorded'}`);
    if (!status || status.status !== 'succeeded') process.exitCode = 1;
  }
  console.log(`Requests used: ${requestCount()}`);
});
