// Back up everything in the app to a folder outside the repo. Read only.
// Usage: node scripts/backup.js [folder]
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { call, run } = require('./lib/rest');

const root = path.join(__dirname, '..');
const m = { master: true };
const day = new Date().toLocaleDateString('en-CA');
const out = path.resolve(process.argv[2] || path.join(os.homedir(), 'tripsmart-backup', `midterm_${day}`));
const LISTS = { _User: '/users', _Role: '/roles', _Session: '/sessions', _Installation: '/installations' };
const routeOf = (c) => LISTS[c] || `/classes/${c}`;
const write = (file, value) => fs.writeFileSync(path.join(out, file), JSON.stringify(value, null, 1), { mode: 0o600 });

// Page by objectId so nothing is skipped.
const fetchAll = async (route, where = {}) => {
  const rows = [];
  let last = '';
  for (;;) {
    const page = (await call('GET', route, { ...m, query: { limit: 1000, order: 'objectId', where: JSON.stringify(last ? { ...where, objectId: { $gt: last } } : where) } })).results;
    rows.push(...page);
    if (page.length < 1000) return rows;
    last = page[page.length - 1].objectId;
  }
};
const filesIn = (value, found = []) => {
  if (value && typeof value === 'object') {
    if (value.__type === 'File' && value.url) found.push(value);
    else Object.values(value).forEach((v) => filesIn(v, found));
  }
  return found;
};

run(async () => {
  if (out === root || out.startsWith(root + path.sep)) throw new Error('The backup must be outside the repository');
  fs.mkdirSync(path.join(out, 'classes'), { recursive: true, mode: 0o700 });
  const { results: schemas } = await call('GET', '/schemas', m);
  write('schemas.json', schemas);
  const counts = {};
  const files = [];
  for (const s of schemas) {
    const rows = await fetchAll(routeOf(s.className));
    // Relation columns are not part of the row, so read their members.
    for (const [field, spec] of Object.entries(s.fields)) {
      if (spec.type !== 'Relation') continue;
      for (const row of rows) {
        const owner = { __type: 'Pointer', className: s.className, objectId: row.objectId };
        row[field] = { relation: spec.targetClass, ids: (await fetchAll(routeOf(spec.targetClass), { $relatedTo: { object: owner, key: field } })).map((r) => r.objectId) };
      }
    }
    write(`classes/${s.className}.json`, rows);
    counts[s.className] = rows.length;
    files.push(...filesIn(rows));
  }
  const other = {};
  for (const [name, route] of [['scheduledJobs', '/cloud_code/jobs'], ['definedJobs', '/cloud_code/jobs/data'], ['webhookFunctions', '/hooks/functions'], ['webhookTriggers', '/hooks/triggers'], ['config', '/config'], ['serverInfo', '/serverInfo']]) {
    other[name] = await call('GET', route, m).catch((e) => ({ unavailable: e.message }));
    write(`${name}.json`, other[name]);
  }
  let missedFiles = 0;
  if (files.length) {
    fs.mkdirSync(path.join(out, 'files'), { recursive: true });
    for (const f of files) {
      const res = await fetch(f.url);
      if (res.ok) fs.writeFileSync(path.join(out, 'files', path.basename(f.name)), Buffer.from(await res.arrayBuffer()));
      else missedFiles += 1;
    }
  }
  // Cloud Code and web hosting files come from the CLI.
  let code = 'not downloaded (no app link)';
  const codeDir = path.join(out, 'cloud_code');
  const local = /\/\/(127\.0\.0\.1|localhost)/.test(process.env.PARSE_SERVER_URL);
  if (!local && fs.existsSync(path.join(root, '.parse.local'))) {
    // The CLI writes into whichever project it runs from, so run it in an empty copy
    // holding only the app link. Never run it in the repository.
    fs.mkdirSync(codeDir, { recursive: true, mode: 0o700 });
    for (const f of ['.parse.project', '.parse.local']) fs.copyFileSync(path.join(root, f), path.join(codeDir, f));
    execFileSync('b4a', ['download', '-f', '-l', codeDir], { cwd: codeDir, stdio: 'inherit' });
    for (const f of ['.parse.project', '.parse.local']) fs.rmSync(path.join(codeDir, f));
    code = 'downloaded';
  }
  const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(path.join(dir, e.name)) : [path.join(dir, e.name)])) : []);
  const codeFiles = list(codeDir).map((f) => `${path.relative(codeDir, f)} (${fs.statSync(f).size} bytes)`);
  // An empty download means the code was not saved.
  if (code === 'downloaded' && !codeFiles.length) code = 'download was empty';
  write('manifest.json', { appId: process.env.PARSE_APP_ID, takenAt: new Date().toISOString(), counts, codeFiles, code, files: files.length, missedFiles });
  fs.writeFileSync(path.join(out, 'README.md'), [
    `# Backup of Back4App app ${process.env.PARSE_APP_ID}`, '', `Taken ${new Date().toISOString()}. May hold user data: never commit or share.`,
    'Password hashes are not readable over REST, so users cannot be restored with their old passwords.', '',
    '## Objects per class', ...Object.entries(counts).map(([c, n]) => `- ${c}: ${n}`), '',
    '## Cloud Code and hosting files', ...(codeFiles.length ? codeFiles.map((f) => `- ${f}`) : [`- none (${code})`]), '',
    `Parse Files referenced: ${files.length}, failed to download: ${missedFiles}`,
  ].join('\n'), { mode: 0o600 });
  console.log(`Backup written to ${out}`);
  console.log(counts);
  console.log(`Code files: ${codeFiles.length}; Parse files: ${files.length - missedFiles}/${files.length}`);
});
