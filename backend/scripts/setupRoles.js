// Create the empty Admin role if it is missing.
const { call, run } = require('./lib/rest');
run(async () => {
  const { results } = await call('GET', '/classes/_Role', { master: true, query: { where: JSON.stringify({ name: 'Admin' }) } });
  if (results.length) return console.log('Admin role already exists');
  await call('POST', '/roles', { master: true, body: { name: 'Admin', ACL: {} } });
  console.log('Admin role created (empty)');
});
