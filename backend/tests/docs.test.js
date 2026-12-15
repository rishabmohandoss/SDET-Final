// The generated permissions matrix must match the access levels the code is meant to enforce.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
beforeAll(() => execFileSync(process.execPath, [path.join(root, 'scripts/buildDocs.js')]));

const roleOf = (name) => fs.readFileSync(path.join(root, 'docs/functions.md'), 'utf8').match(new RegExp(`^\\| ${name} \\| (\\w+) \\|`, 'm'))[1];

test.each([
  ['public', ['getVisaNote']],
  ['user', ['searchPlaces', 'createTrip', 'searchTrips', 'respondToInvite', 'listTrips']],
  ['viewer', ['getTrip', 'getBudgetSummary', 'getWeather', 'leaveTrip']],
  ['editor', ['updateTrip', 'estimateTrip', 'addExpense', 'updateExpense', 'deleteExpense', 'addPackingItem', 'togglePackingItem', 'deletePackingItem', 'suggestPackingItems', 'generateItinerary', 'editItinerary']],
  ['owner', ['deleteTrip', 'inviteMember', 'changeMemberRole', 'removeMember']],
  ['admin', ['adminGetDashboard', 'adminSetUserDisabled', 'adminSendPush', 'adminUpdateSettings']],
  ['master', ['refreshHolidays', 'warmDestination', 'runWeatherCheck', 'runDailyTripReminders', 'systemInfo']],
])('%s functions', (role, names) => names.forEach((n) => expect([n, roleOf(n)]).toEqual([n, role])));
