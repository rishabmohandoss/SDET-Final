# Build plan

Status 2026-12-10: live app NOT yet inspected (no `.env`, no Back4App MCP, no `b4a`).
All code is written and tested against a local Parse Server 7.5.2. Nothing is deployed.

Order: constants and pure logic, then Cloud Code groups, one commit each:
A accounts/settings, B windows/search, C trips/members, D budget/currency/weather/packing,
E itinerary, F notifications, G admin, jobs. Then scripts, seeds, local end to end check.

Before touching the live app: `npm run inspect`. Stop if it has classes, users or Cloud Code.

Constraints found:
- Schema API cannot create unique indexes: indexes are non-unique and `cloud/core/uniq.js`
  enforces uniqueness (save, then keep the oldest row).
- Parse Server 7 has no `Parse.Cloud.httpRequest`: use global `fetch`.
- `cloud/` is all that deploys: `npm run build` copies `config/constants.js` into `cloud/generated/`.
