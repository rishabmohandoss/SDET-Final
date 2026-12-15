// Writes docs/functions.md, docs/permissions_matrix.md and docs/api_inventory.md from the code.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const C = require('../config/constants');
const CLASSES = require('./setupSchema');

const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const files = ['jobs.js', ...fs.readdirSync(path.join(root, 'cloud/groups')).map((f) => `groups/${f}`)].map((f) => ({ f: `cloud/${f}`, src: read(`cloud/${f}`) }));
const all = files.map((x) => x.src).join('\n');

// Top level helper functions, so a function's checks and calls can be followed into them.
const helpers = {};
for (const m of all.matchAll(/^const (\w+) = (?:async )?[\s\S]*?(?=\n(?:const |Parse\.|module\.|for \(|\/\/|$(?![\s\S])))/gm)) {
  if (m[0].includes('=>')) helpers[m[1]] = m[0];
}
const expand = (src, seen = new Set()) => Object.entries(helpers).reduce((acc, [name, body]) => {
  if (seen.has(name) || !new RegExp(`\\b${name}\\(`).test(src)) return acc;
  seen.add(name);
  return acc + '\n' + expand(body, seen);
}, src);

const defs = [];
for (const { f, src } of files) {
  for (const m of src.matchAll(/^Parse\.Cloud\.define\('(\w+)'[\s\S]*?^\}\);/gm)) defs.push({ name: m[1], file: f, own: m[0], full: expand(m[0]), group: path.basename(f, '.js') });
}
for (const name of ['runDailyTripReminders', 'runWeatherCheck']) defs.push({ name, file: 'cloud/jobs.js', own: '', full: helpers[name === 'runWeatherCheck' ? 'weatherCheck' : 'dailyTripReminders'], group: 'jobs', forced: 'master', inputs: 'today?' });

const OUTPUT = {
  getProfileSummary: 'PTO annual/reserved/left, per trip cap, trip counts', updateSettings: 'updated field names', registerPushToken: 'registered', unregisterPushToken: 'registered', listNotifications: 'items, page, hasMore, unread', markNotificationsRead: 'marked', toggleFavorite: 'favorite', listFavorites: 'slugs', getVisaNote: 'note, url, checkedOn',
  getHolidayWindows: 'ranked windows', searchTrips: 'stage, results with estimates', saveSearchProfile: 'profile', listSearchProfiles: 'profiles', deleteSearchProfile: 'deleted', listNearbyAirports: 'airports with miles',
  createTrip: 'trip', updateTrip: 'trip', deleteTrip: 'deleted', listTrips: 'trips with myRole', getTrip: 'trip, myRole, members, itinerary', estimateTrip: 'estimate', inviteMember: 'memberId, expiresAt', listMyInvites: 'pending invitations', respondToInvite: 'tripId, status', changeMemberRole: 'memberId, role', removeMember: 'removed', leaveTrip: 'left',
  addExpense: 'expense, budgetAlert', updateExpense: 'expense, budgetAlert', deleteExpense: 'deleted', getBudgetSummary: 'totals, warning, expenses', getCurrencyRate: 'rate, date, source', convertAmount: 'amountUsdCents, rate', getWeather: 'available, days, rainDays, climateNote', addPackingItem: 'item', togglePackingItem: 'item', deletePackingItem: 'deleted', suggestPackingItems: 'suggestions (not saved)',
  generateItinerary: 'source, items, dropped, rainDays, destinationSummary', editItinerary: 'items', warmDestination: 'per source ok and size',
  adminGetDashboard: 'users, trips, notifications: 30 day comparison', adminListUsers: 'users', adminSetUserDisabled: 'userId, disabled', adminListTrips: 'trips', adminSendPush: 'recipients, sent, failed', adminGetApiMonitoring: 'per service stats, fallback rate, failures', adminGetSettings: 'settings', adminUpdateSettings: 'settings', adminListAuditLog: 'entries',
  runDailyTripReminders: 'job result', runWeatherCheck: 'job result', systemInfo: 'Node version', searchPlaces: 'up to 8 matches: name, region, country, lat, lng', refreshHolidays: 'year, checked, differences (nothing is changed)',
};

const roleOf = (d) => {
  if (d.forced) return d.forced;
  if (/requireMaster\(/.test(d.full)) return 'master';
  if (/requireAdmin\(/.test(d.full)) return 'admin';
  if (!/requireUser\(/.test(d.full)) return 'public';
  // The strictest level any T.access call in the function (or its helpers) asks for.
  const levels = d.full.split('\n').filter((l) => l.includes('T.access(')).map((l) => (l.match(/'(viewer|editor|owner)'\)/) || [])[1] || 'viewer');
  return ['owner', 'editor', 'viewer'].find((r) => levels.includes(r)) || 'user';
};
const inputsOf = (d) => {
  if (d.inputs) return d.inputs;
  const found = new Map();
  for (const m of d.full.matchAll(/(?:V\.\w+|currencyParam)\(\s*(?:request\.params|params|p)\s*,\s*'(\w+)'([^;\n]*)/g)) {
    const optional = /optional|, o\)|, o,|\.\.\.o\b|, true\)/.test(m[2]);
    if (!found.has(m[1])) found.set(m[1], optional);
  }
  return [...found].map(([k, optional]) => (optional ? `${k}?` : k)).join(', ') || 'none';
};
const writes = (d) => /db\.(create|save|createUnique|destroy)\b|\.destroy\(|saveAll\(|\.save\(|createNotification\(|push\.deliver\(|setRoleMember\(|setSetting\(|places\.warm\(/.test(d.full);
const APIS = [
  ['Open-Meteo', /weather\.(forecast|forRange)\(/], ['Open-Meteo Geocoding', /geocoding\.search\(/], ['Nager.Date', /nager\.usHolidays\(/], ['Frankfurter', /currency\.(toUsd|isSupported)\(/], ['Overpass', /places\.(candidates|warm)\(/],
  ['MediaWiki', /places\.(candidates|warm|wikiSummary)\(/], ['Claude', /claude\.rank\(/], ['Expo', /createNotification\(|push\.(deliver|checkReceipts)\(/],
];
const apisOf = (d) => APIS.filter(([, re]) => re.test(d.full)).map(([n]) => n);
for (const d of defs) {
  if (!OUTPUT[d.name]) throw new Error(`Add an output description for ${d.name}`);
  d.role = roleOf(d);
}

const head = (title) => [`# ${title}`, '', 'Generated by `npm run docs`. Do not edit by hand.', ''];
const write = (file, lines) => fs.writeFileSync(path.join(root, 'docs', file), lines.join('\n') + '\n');

const GROUPS = { accounts: 'A. Accounts and settings', search: 'B. Windows and search', trips: 'C. Trips and members', money: 'D. Budget, currency, weather, packing', itinerary: 'E. Itinerary', admin: 'G. Admin', jobs: 'Jobs and master only' };
const fnDoc = [...head('Cloud Functions'),
  'Callers: **public**, **user** (signed in, not disabled), **viewer/editor/owner** (accepted trip member with at least that role), **admin**, **master** (master key only).',
  'Money is integer cents, dates are `YYYY-MM-DD`, `?` marks an optional input. Errors start with `VALIDATION:`, `FORBIDDEN:`, `NOT_FOUND:`, `RATE_LIMITED:`, `PTO_CAP:` or `UPSTREAM:`.', ''];
for (const [g, title] of Object.entries(GROUPS)) {
  fnDoc.push(`## ${title}`, '', '| Function | Caller | Inputs | Output | Outside APIs |', '|---|---|---|---|---|');
  defs.filter((d) => d.group === g).forEach((d) => fnDoc.push(`| ${d.name} | ${d.role} | ${inputsOf(d)} | ${OUTPUT[d.name]} | ${apisOf(d).join(', ')} |`));
  fnDoc.push('');
}
fnDoc.push('## F. Notifications (internal)', '', '`cloud/core/notify.js` creates one row per dedupe key and `cloud/core/push.js` sends it through Expo.', '',
  '## Jobs', '', `Defined: ${[...read('cloud/jobs.js').matchAll(/Parse\.Cloud\.job\('(\w+)'/g)].map((m) => `\`${m[1]}\``).concat('`dailyTripReminders`', '`weatherCheck`').join(', ')}.`,
  'The Back4App Free plan allows one scheduled job: schedule `scheduledTasks` every 6 hours starting 14:00 UTC.');
write('functions.md', fnDoc);

// Permissions
const childList = read('cloud/groups/trips.js').match(/const CHILDREN = \[(.*?)\]/)[1].split(',').map((s) => s.trim().replace(/'/g, ''));
const tripClasses = ['Trip', ...childList];
const ownerClasses = ['SearchProfile', 'Notification', 'Favorite', 'PushToken'];
const COLS = ['signed out', 'viewer', 'editor', 'owner', 'admin'];
const row = (name, values) => `| ${name} | ${values.join(' | ')} |`;
const table = (first) => [row(first, COLS), `|---|${COLS.map(() => '---').join('|')}|`];
const classRow = (name, spec) => {
  if (name === '_User') return ['write (sign up)', ...Array(4).fill('read, write (own row)')];
  if (spec.clp.get['*']) return Array(5).fill('read');
  if (!spec.clp.get.requiresAuthentication) return Array(5).fill('none');
  if (tripClasses.includes(name)) return ['none', 'read', 'read', 'read', 'none'];
  if (ownerClasses.includes(name)) return ['none', ...Array(4).fill('read (own)')];
  throw new Error(`No access rule documented for ${name}`);
};
const ALLOW = { public: COLS, user: COLS.slice(1), viewer: ['viewer', 'editor', 'owner'], editor: ['editor', 'owner'], owner: ['owner'], admin: ['admin'], master: [] };
const matrix = [...head('Permissions matrix'),
  'Classes show what a client can do **directly**; every other write goes through a function. `viewer`, `editor`, `owner` are accepted members of the trip in question; `admin` is an Admin who is not a member of it. The master key bypasses everything. Creating a new class from a client is not controlled by this code: it follows the app setting "Allow Client Class Creation", which must be off (checked by scripts/permissionCheck.js, see permissions_test_results.md).', '',
  '## Classes', '', ...table('Class'), ...Object.entries(CLASSES).map(([n, s]) => row(n, classRow(n, s))), '',
  '## Functions', '', ...table('Function'),
  ...defs.map((d) => {
    let allowed = ALLOW[d.role];
    if (d.name === 'leaveTrip') allowed = ['viewer', 'editor'];
    return row(d.name, COLS.map((c) => (allowed.includes(c) ? (writes(d) ? 'write' : 'read') : 'none')));
  }),
  '', '`leaveTrip` refuses the owner. `respondToInvite` and `listMyInvites` act only on invitations sent to the caller\'s own email.'];
write('permissions_matrix.md', matrix);

// API inventory
const hours = (k) => (C.CACHE_TTL_HOURS[k] >= 24 ? `${C.CACHE_TTL_HOURS[k] / 24} days` : `${C.CACHE_TTL_HOURS[k]} hours`);
const callers = (api) => defs.filter((d) => apisOf(d).includes(api)).map((d) => d.name).join(', ');
const S = C.APP_SETTING_DEFAULTS;
const APIDOC = [
  ['Open-Meteo', '16 day forecast: rainy days, weather comfort', callers('Open-Meteo') + ', weatherCheck job', hours('forecast'), 'Free non-commercial use: under 10,000 calls a day, 5,000 an hour, 600 a minute ([terms](https://open-meteo.com/en/terms))', 'Stale cache if present; otherwise search and itinerary continue without weather, getWeather returns UPSTREAM'],
  ['Open-Meteo Geocoding', 'City name to coordinates, to find airports in range', callers('Open-Meteo Geocoding'), hours('geocoding'), 'Free non-commercial use, no key: under 10,000 calls a day, 5,000 an hour, 600 a minute; CC BY 4.0, credit GeoNames ([terms](https://open-meteo.com/en/terms))', 'Stale cache if present; otherwise UPSTREAM'],
  ['Nager.Date', 'Live cross-check of observed US holiday dates', callers('Nager.Date') + ', scripts/seed/holidays.js', 'none', 'No key; no numeric limit stated; commercial use needs sponsorship ([terms](https://nagerholidays.com/legal/termsofservice))', 'UPSTREAM; the Holiday table is never changed by the check'],
  ['Frankfurter', 'Exchange rates and the supported currency list', callers('Frankfurter'), hours('rates'), 'No daily or monthly quota; abusive bursts are rate limited ([FAQ](https://frankfurter.dev))', 'Stale cache if present; otherwise UPSTREAM. BSD uses a fixed peg; unlisted currencies need manualRate'],
  ['Overpass', 'Places for itineraries', callers('Overpass') + ', scripts/warmCaches.js', hours('overpass'), 'About 10,000 requests and 1 GB a day; 429 when refused ([commons](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html))', 'Stale cache if present; otherwise Wikipedia places are used'],
  ['MediaWiki', 'Nearby pages and destination summaries', callers('MediaWiki') + ', scripts/warmCaches.js', hours('mediawiki'), 'Published per minute tiers; send requests one at a time with a User-Agent ([limits](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits))', 'Stale cache if present; otherwise skipped'],
  ['Claude', `Ranks itinerary places (${C.CLAUDE.defaultModel}, ${C.CLAUDE.timeoutMs / 1000} s timeout)`, callers('Claude'), 'none', `Account tier limits ([docs](https://platform.claude.com/docs/en/api/rate-limits)); app cap ${S.claudeDailyCallLimit} calls a day`, 'Rule based ranking, source=fallback'],
  ['Expo', 'Push notifications and receipts', callers('Expo') + ', both jobs', 'none', `600 notifications a second, ${C.PUSH_BATCH_SIZE} per request ([docs](https://docs.expo.dev/push-notifications/sending-notifications/))`, 'In app row is kept; pushStatus=failed with the error; DeviceNotRegistered turns the token off'],
];
write('api_inventory.md', [...head('API inventory'),
  '| API | Used for | Called by | Cache | Provider limit (checked 2026-12-10) | If it fails |', '|---|---|---|---|---|---|', ...APIDOC.map((r) => `| ${r.join(' | ')} |`), '',
  `App limits (AppSetting, admin can change): ${S.searchPerHour} searches and ${S.itineraryPerHour} itinerary generations per user per hour, ${S.claudeDailyCallLimit} Claude calls per day.`,
  'Every call from Cloud Code is logged to ApiCallLog (service, endpoint, status, duration). `warmCaches.js` calls are not logged.']);
console.log(`Documented ${defs.length} functions`);
