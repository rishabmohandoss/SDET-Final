// Remove the old app contents. Destructive. Needs a verified backup of what is there now.
// Usage: node scripts/wipe.js <backup folder> --yes
const fs = require('fs');
const path = require('path');
const { call, run } = require('./lib/rest');

const AUTHORIZED_APP_ID = 'nNmlNKgbd3E68ohWEfm2CHnsrNrtGtGEG7BVa4qF';
const m = { master: true };
const DEFAULT_CLASSES = ['_User', '_Role', '_Session', '_Installation'];
const DEFAULT_FIELDS = {
  _User: ['objectId', 'createdAt', 'updatedAt', 'ACL', 'username', 'password', 'email', 'emailVerified', 'authData'],
};
const LISTS = { _User: '/users', _Role: '/roles', _Session: '/sessions', _Installation: '/installations' };
const countOf = async (c) => (await call('GET', LISTS[c] || `/classes/${c}`, { ...m, query: { count: 1, limit: 0 } })).count;

const verify = async (dir, schemas) => {
  const read = (f) => {
    const file = path.join(dir, f);
    if (!fs.existsSync(file) || !fs.statSync(file).size) throw new Error(`Backup file missing or empty: ${f}`);
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  };
  const manifest = read('manifest.json');
  if (manifest.appId !== process.env.PARSE_APP_ID) throw new Error('Backup is for a different app');
  if (manifest.missedFiles) throw new Error('Backup is missing some Parse Files');
  for (const s of schemas) {
    const saved = read(`classes/${s.className}.json`).length;
    const live = await countOf(s.className);
    // Sessions come and go; every other class must match exactly.
    if (s.className !== '_Session' && saved !== live) throw new Error(`${s.className}: backup has ${saved}, app has ${live}. Back up again.`);
  }
  if (manifest.code !== 'downloaded') throw new Error('Backup has no Cloud Code download');
};

run(async () => {
  const [dir, yes] = process.argv.slice(2);
  if (!dir || yes !== '--yes') throw new Error('Usage: node scripts/wipe.js <backup folder> --yes');
  const local = /^https?:\/\/(127\.0\.0\.1|localhost)/.test(process.env.PARSE_SERVER_URL || '');
  if (!local && process.env.PARSE_APP_ID !== AUTHORIZED_APP_ID) throw new Error('This is not the app authorized for deletion');
  const { results: schemas } = await call('GET', '/schemas', m);
  if (!local) await verify(dir, schemas);
  else if (process.env.WIPE_VERIFY) await verify(dir, schemas);

  for (const job of await call('GET', '/cloud_code/jobs', m).catch(() => [])) await call('DELETE', `/cloud_code/jobs/${job.objectId}`, m);
  const removeAll = async (c) => {
    for (;;) {
      const { results } = await call('GET', LISTS[c], { ...m, query: { limit: 100 } });
      if (!results.length) return;
      for (const r of results) await call('DELETE', `${LISTS[c]}/${r.objectId}`, m);
    }
  };
  for (const c of ['_Session', '_Role', '_User']) if (schemas.some((s) => s.className === c)) await removeAll(c);
  for (const s of schemas) {
    if (DEFAULT_CLASSES.includes(s.className)) continue;
    if (await countOf(s.className)) await call('DELETE', `/purge/${s.className}`, m);
    // Relations keep rows in hidden join tables; dropping the columns removes them.
    const relations = Object.entries(s.fields).filter(([, f]) => f.type === 'Relation').map(([k]) => [k, { __op: 'Delete' }]);
    if (relations.length) await call('PUT', `/schemas/${s.className}`, { ...m, body: { className: s.className, fields: Object.fromEntries(relations) } });
    await call('DELETE', `/schemas/${s.className}`, m);
    console.log(`deleted class ${s.className}`);
  }
  // Custom columns the old project added to _User would clash with the new schema.
  const user = schemas.find((s) => s.className === '_User');
  const extra = Object.keys(user ? user.fields : {}).filter((f) => !DEFAULT_FIELDS._User.includes(f));
  if (extra.length) {
    await call('PUT', '/schemas/_User', { ...m, body: { className: '_User', fields: Object.fromEntries(extra.map((f) => [f, { __op: 'Delete' }])) } });
    console.log(`removed _User fields: ${extra.join(', ')}`);
  }
  console.log('Wipe finished. Default classes kept. Run schema, roles, seed and deploy next.');
});
