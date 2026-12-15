// Read only look at the app. Run this before changing anything.
const { call, run } = require('./lib/rest');
const get = (route, query) => call('GET', route, { master: true, query }).catch((e) => ({ error: e.message }));
run(async () => {
  const info = await get('/serverInfo');
  console.log('Parse Server version:', info.parseServerVersion || info.error);
  const { results = [] } = await get('/schemas');
  console.log(`Classes (${results.length}):`);
  for (const s of results) {
    const c = await get(`/classes/${s.className}`, { count: 1, limit: 0 });
    console.log(`  ${s.className}: ${c.count ?? c.error}`);
  }
  console.log('Defined jobs:', JSON.stringify(await get('/cloud_code/jobs/data')));
  console.log('Scheduled jobs:', JSON.stringify(await get('/cloud_code/jobs')));
  console.log('Webhook functions:', JSON.stringify(await get('/hooks/functions')));
  console.log('Cloud Code files and the Node version are not visible over REST: check the dashboard or `b4a download`.');
});
