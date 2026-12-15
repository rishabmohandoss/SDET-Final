// Usage: node scripts/addAdmin.js <username>
const { call, run } = require('./lib/rest');
run(async () => {
  const username = process.argv[2];
  if (!username) throw new Error('Usage: node scripts/addAdmin.js <username>');
  const find = async (route, where) => (await call('GET', route, { master: true, query: { where: JSON.stringify(where) } })).results[0];
  const user = await find('/users', { username });
  if (!user) throw new Error('No such user');
  const role = await find('/classes/_Role', { name: 'Admin' });
  if (!role) throw new Error('Run scripts/setupRoles.js first');
  await call('PUT', `/roles/${role.objectId}`, { master: true, body: { users: { __op: 'AddRelation', objects: [{ __type: 'Pointer', className: '_User', objectId: user.objectId }] } } });
  console.log(`${username} is now an Admin`);
});
