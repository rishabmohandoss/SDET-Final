# TripSmart backend

Back4App (Parse Server 7.5.2) schema, Cloud Code, jobs and seed data. No mobile app or admin panel.

## Local check (no Back4App account needed)
    npm install
    npm test          # unit tests
    npm run local     # throwaway Parse Server: schema, seeds, smoke, jobs, permissions

## Deploying to the live app
Fill `.env` from `.env.example` (do not paste keys into chat), then:

    npm run inspect              # read only. Stop if the app already has data, users or Cloud Code
    npm run schema && npm run roles
    npm run seed
    b4a configure accountkey     # once
    b4a add                      # once, pick the app; creates .parse.local (gitignored)
    npm run deploy
    npm run verify
    npm run seed:demo            # APP_ENV=development only
    npm run smoke
    node scripts/addAdmin.js <username>

Full steps, including reset: `docs/deploy.md`.

See `docs/functions.md`, `docs/schema.md`, `docs/plan.md`.
