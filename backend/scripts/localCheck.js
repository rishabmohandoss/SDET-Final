// Run the real scripts and Cloud Code against a throwaway local Parse Server 7.5.2.
const { spawn } = require('child_process');
const crypto = require('crypto');
const path = require('path');
const express = require('express');
const { ParseServer } = require('parse-server');
const { MongoMemoryServer } = require('mongodb-memory-server');

const root = path.join(__dirname, '..');
const secret = () => crypto.randomBytes(16).toString('hex');
const PORT = 13390;

(async () => {
  // Never let local runs spend a real key or touch the live app.
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.EXPO_ACCESS_TOKEN;
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    PARSE_APP_ID: 'local', PARSE_JS_KEY: secret(), PARSE_REST_KEY: secret(), PARSE_MASTER_KEY: secret(),
    PARSE_SERVER_URL: `http://127.0.0.1:${PORT}/parse`, DEMO_PASSWORD: secret(), APP_ENV: 'development',
  });
  const server = new ParseServer({
    databaseURI: mongo.getUri('tripsmart'), appId: 'local', masterKey: process.env.PARSE_MASTER_KEY,
    javascriptKey: process.env.PARSE_JS_KEY, restAPIKey: process.env.PARSE_REST_KEY, serverURL: process.env.PARSE_SERVER_URL,
    cloud: path.join(root, 'cloud/main.js'), logLevel: 'error', silent: true, allowClientClassCreation: false,
  });
  await server.start();
  const app = express();
  app.use('/parse', server.app);
  const http = app.listen(PORT);
  const script = (file, ...args) => new Promise((resolve, reject) => {
    console.log(`\n--- ${file} ${args.join(' ')}`);
    spawn(process.execPath, [path.join(root, file), ...args], { stdio: 'inherit', env: process.env })
      .on('exit', (code) => (code ? reject(new Error(`${file} exited ${code}`)) : resolve()));
  });
  let failed = false;
  try {
    for (const pass of [1, 2]) {
      await script('scripts/setupSchema.js');
      await script('scripts/setupRoles.js');
      await script('scripts/seed/all.js');
      await script('scripts/seed/demo.js');
      console.log(`(setup pass ${pass} done)`);
    }
    await script('scripts/verify.js');
    await script('scripts/smoke.js');
    await script('scripts/localOnly.js');
    await script('scripts/liveChecks.js');
    // Back up, wipe and rebuild, as on the live app.
    const backupDir = path.join(require('os').tmpdir(), `tripsmart-localcheck-${Date.now()}`);
    await script('scripts/backup.js', backupDir);
    await script('scripts/wipe.js', backupDir, '--yes');
    await script('scripts/setupSchema.js');
    await script('scripts/setupRoles.js');
    require('fs').rmSync(backupDir, { recursive: true, force: true });
  } catch (e) {
    failed = true;
    console.error(e.message);
  } finally {
    http.close();
    await server.handleShutdown();
    await mongo.stop();
    process.exit(failed ? 1 : 0);
  }
})();
