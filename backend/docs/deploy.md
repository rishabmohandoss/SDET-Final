# Deploy and reset

## One time setup
    npm install
    bash scripts/connect.sh      # keys with hidden input, account key, links the app

`.env` holds PARSE_APP_ID, PARSE_SERVER_URL, the three keys, DEMO_PASSWORD and APP_ENV. It is gitignored.

Dashboard:
- Server Settings > Environment Variables: ANTHROPIC_API_KEY, CLAUDE_MODEL, EXPO_ACCESS_TOKEN (optional), one KEY=VALUE per line.
- Server Settings > Background Jobs > Schedule a job: `scheduledTasks`, every 6 hours, starting 14:00 UTC.

## Redeploy code
    npm test && npm run local
    npm run deploy && npm run verify

## Schema or seed changes
    npm run schema && npm run seed      # safe to repeat; nothing is deleted
    npm run warm                        # refill place caches (they expire after 7 days)

## First install, or reset the app (destructive)
    npm run inspect
    npm run backup                      # ~/tripsmart-backup/midterm_<date>, never commit it
    node scripts/wipe.js ~/tripsmart-backup/midterm_<date> --yes
    npm run schema && npm run roles && npm run seed
    npm run deploy && npm run verify
    npm run seed:demo                   # APP_ENV=development
    node scripts/addAdmin.js dana
    npm run warm
    npm run smoke && npm run live-checks

`wipe.js` only runs against app nNmlNKgbd3E68ohWEfm2CHnsrNrtGtGEG7BVa4qF (or a local server) and refuses
if the backup does not match the live object counts. It removes custom classes, all users, roles,
sessions and scheduled jobs. Default classes and the app itself stay.

## Dashboard settings
- Server Settings > Core Settings > Settings: turn OFF "Allow Client Class Creation" (on by default on Back4App; Cloud Code does not control it). Then run `node scripts/permissionCheck.js`.

## State on 2026-12-10
Live on app nNmlNKgbd3E68ohWEfm2CHnsrNrtGtGEG7BVa4qF, release v8, Node 19.9. Midterm backup: ~/tripsmart-backup/midterm_2026-12-10.

## Before a demo
    npm run warm && npm run smoke
