// Appendix C, verbatim.
import type { AuditEntry, ChangeLogRow, Dashboard, FailureRow, NoteRow, ServiceRow, Settings, TripRow, UserRow } from '../types';

export const ADMIN = { name: 'Dana Whitfield', email: 'dana.whitfield@tripsmart.app' };

export const DASHBOARD: Dashboard = {
  users: { total: 12480, delta: 731, pct: 6.2 },
  trips: { total: 3912, delta: 320, pct: 8.9 },
  notifications: { total: 48207, delta: 5318, pct: 12.4 },
  updated: '9:12 AM',
};

export const AUDIT: AuditEntry[] = [
  { id: 'a1', when: 'Today 9:02 AM', admin: 'Dana Whitfield', action: 'Disabled account · reason: spam invitations', target: 'm.okafor@mail.com' },
  { id: 'a2', when: 'Today 8:40 AM', admin: 'Luis Ortega', action: 'Changed rate limit · itinerary 6 → 5 per hour', target: 'Settings · Rate limits' },
  { id: 'a3', when: 'Yesterday 4:15 PM', admin: 'Dana Whitfield', action: 'Sent push · “Memorial Day windows are open”', target: 'Have a trip · 3,104' },
  { id: 'a4', when: 'Yesterday 11:20 AM', admin: 'Priya Nair', action: 'Enabled account', target: 'j.baker@yahoo.com' },
  { id: 'a5', when: 'Dec 7, 3:05 PM', admin: 'Luis Ortega', action: 'Turned off Window suggestions', target: 'Settings · Features' },
  { id: 'a6', when: 'Dec 1, 10:12 AM', admin: 'Dana Whitfield', action: 'Changed price buffer · 8% → 10%', target: 'Settings · Price estimates' },
];

export const USERS: UserRow[] = [
  { id: 'u1', name: 'Alex Rivera', email: 'alex.rivera@gmail.com', joined: 'Mar 4, 2026', trips: 3, status: 'Active' },
  { id: 'u2', name: 'Jordan Lee', email: 'jordan.lee@outlook.com', joined: 'Mar 6, 2026', trips: 2, status: 'Active' },
  { id: 'u3', name: 'Sam Patel', email: 'sam.patel@icloud.com', joined: 'Dec 2, 2026', trips: 0, status: 'Active' },
  { id: 'u4', name: 'Michael Okafor', email: 'm.okafor@mail.com', joined: 'Nov 28, 2026', trips: 14, status: 'Disabled' },
  { id: 'u5', name: 'Priya Shah', email: 'priya.shah@gmail.com', joined: 'Jan 19, 2026', trips: 6, status: 'Active' },
  { id: 'u6', name: 'Elena Marquez', email: 'elena.m@proton.me', joined: 'Aug 2, 2026', trips: 1, status: 'Active' },
  { id: 'u7', name: 'Kofi Mensah', email: 'kofi.mensah@gmail.com', joined: 'Sep 30, 2026', trips: 4, status: 'Active' },
];

export const TRIPS: TripRow[] = [
  { id: 't1', owner: 'Alex Rivera', destination: 'Charleston, South Carolina', dates: 'Nov 25 – Nov 28, 2027', members: 3, created: 'Dec 9, 2026' },
  { id: 't2', owner: 'Alex Rivera', destination: 'Portland, Maine', dates: 'Jun 30 – Jul 5, 2027', members: 1, created: 'Oct 14, 2026' },
  { id: 't3', owner: 'Priya Shah', destination: 'Lisbon, Portugal', dates: 'Mar 18 – Mar 26, 2028', members: 2, created: 'Dec 3, 2026' },
  { id: 't4', owner: 'Kofi Mensah', destination: 'Mexico City, Mexico', dates: 'Feb 12 – Feb 15, 2027', members: 4, created: 'Nov 30, 2026' },
  { id: 't5', owner: 'Elena Marquez', destination: 'Asheville, North Carolina', dates: 'Oct 7 – Oct 11, 2026', members: 2, created: 'Aug 3, 2026' },
  { id: 't6', owner: 'Jordan Lee', destination: 'Savannah, Georgia', dates: 'Apr 9 – Apr 12, 2027', members: 10, created: 'Dec 1, 2026' },
];

export const SERVICES: ServiceRow[] = [
  { name: 'Open-Meteo', rate: 99.8, avgMs: 142, calls: 8410 },
  { name: 'Geocoding', rate: 99.9, avgMs: 88, calls: 5220 },
  { name: 'MediaWiki', rate: 99.1, avgMs: 310, calls: 3905 },
  { name: 'Overpass', rate: 96.4, avgMs: 1840, calls: 2770 },
  { name: 'Nager.Date', rate: 100, avgMs: 64, calls: 412 },
  { name: 'Frankfurter', rate: 99.7, avgMs: 120, calls: 1980 },
  { name: 'Claude', rate: 98.2, avgMs: 4210, calls: 1366 },
  { name: 'Expo', rate: 99.5, avgMs: 240, calls: 6115 },
];

export const FAILURES: FailureRow[] = [
  { time: '9:08 AM', service: 'Overpass', status: '504 timeout', durationMs: 25000 },
  { time: '9:01 AM', service: 'Claude', status: '529 overloaded', durationMs: 12410 },
  { time: '8:47 AM', service: 'Overpass', status: '429 rate limit', durationMs: 310 },
  { time: '8:12 AM', service: 'MediaWiki', status: '503', durationMs: 2100 },
];

export const FALLBACK = { rate: 4.2, count: 57, total: 1366 };

export const HISTORY: NoteRow[] = [
  { id: 'h1', time: '9:14 AM', type: 'Itinerary ready', recipient: 'alex.rivera@gmail.com', message: 'Charleston: 4 days, 11 activities.', status: 'Delivered', dedupe: 'itin:t_8812:v3', trip: 'Nov 25–28, 2027 trip', ticket: '0193-ab1c' },
  { id: 'h2', time: '9:02 AM', type: 'Invitation', recipient: 'sam.patel@icloud.com', message: 'Alex invited you to Charleston.', status: 'Sent', dedupe: 'inv:t_8812:u_2290', trip: 'Nov 25–28, 2027 trip', ticket: '0193-ab1d' },
  { id: 'h3', time: '8:02 AM', type: 'Invitation', recipient: 'alex.rivera@gmail.com', message: 'Priya Shah invited you to Lisbon.', status: 'Delivered', dedupe: 'inv:t_8790:u_1004', trip: 'Mar 18–26, 2028 trip', ticket: '0193-aa7e' },
  { id: 'h4', time: '7:30 AM', type: 'Budget', recipient: 'alex.rivera@gmail.com', message: 'Portland is at 80% of $1,800.', status: 'Delivered', dedupe: 'bud80:t_7710', trip: 'Jun 30–Jul 5, 2027 trip', ticket: '0193-aa11' },
  {
    id: 'h5', time: '7:12 AM', type: 'Rain alert', recipient: 'kofi.mensah@gmail.com', message: 'Rain likely in Mexico City Sat.', status: 'Failed', dedupe: 'rain:t_8001:2027-02-13',
    trip: 'Feb 12–15, 2027 trip', fullMessage: 'Rain likely in Mexico City Sat. We moved Xochimilco to Sunday.', ticket: '0193-ab2f', error: 'DeviceNotRegistered',
    note: 'Token was removed from the user’s devices. No retry.',
  },
];

export const SETTINGS: Settings = {
  radius: 75, options: '3 to 5',
  wPto: 0.4, wBudget: 0.3, wInterest: 0.2, wTravel: 0.1,
  buffer: 10, ground: '$9 to $85',
  itinLimit: 5, claudeDaily: 20000, claudeMonthly: 450000,
  windowSuggestions: false,
};
// The wireframe opens with one unsaved change.
export const SETTINGS_DRAFT: Partial<Settings> = { claudeDaily: 25000 };

export const CHANGE_LOG: ChangeLogRow[] = [
  { id: 'c1', when: 'Today 8:40 AM', admin: 'Luis Ortega', text: 'Itinerary rate limit 6 → 5' },
  { id: 'c2', when: 'Dec 7, 3:05 PM', admin: 'Luis Ortega', text: 'Window suggestions on → off' },
  { id: 'c3', when: 'Dec 1, 10:12 AM', admin: 'Dana Whitfield', text: 'Buffer 8% → 10%' },
];

// Not in Appendix C: audience sizes other than "Have a trip" (3,104). They add up to 11,236 with notifications on.
export const AUDIENCE = { all: 11236, 'has trip': 3104, 'no trip yet': 8132, 'test devices': 6 };
