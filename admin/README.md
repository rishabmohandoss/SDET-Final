# TripSmart Admin (demo)

Admin panel for TripSmart: 8 screens at desktop width (1440), built to look and behave like the wireframes. It works with no keys at all, on sample data.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173. Check types with `npm run typecheck`.

Sign in with **dana.whitfield@tripsmart.app** and any password. Sign in with **alex.rivera@gmail.com** to see the Not authorized screen. Any other email shows the error state.

## Data modes

`VITE_DATA_MODE` is `mock`, `live` or `hybrid` (default). Hybrid tries a live Cloud Function call for 4 seconds, then silently uses the mock data. With no keys in `.env`, hybrid skips the network and uses the mock straight away.

To try live calls, copy `.env.example` to `.env` and fill in `VITE_PARSE_JS_KEY` yourself. Only the public App ID and JS key are used here. Never put a master key, account key or Anthropic key in this app. `.env` is gitignored.

Live calls only happen after a real admin signs in through Parse. In live or hybrid mode with a real admin session, Disable, Send now and Save change call the real backend. Use mock mode for rehearsals.

## Demo controls

Press **Shift+D** (outside a text field) to open the panel: data mode, force loading, force error and force empty. Forced states apply to the table on the current screen. The panel also has **Reset demo data**.

## Demo script (about 4 minutes)

1. **Sign in.** Error: type another email, press Sign in. Not authorized: use alex.rivera@gmail.com, then "Sign out and use another account". Then sign in as Dana.
2. **Dashboard.** Three tiles and the recent admin actions. View all opens the full audit log.
3. **Users.** Search "elena". Disable Elena Marquez, type the reason, confirm: the badge flips and a row appears on the dashboard. Search "zzq@" for the empty state. Shift+D, Force error, then Retry.
4. **Trips.** Read only table. Search "lisbon".
5. **Push.** Pick "Have a trip", edit the title and watch the lock screen preview. Review and send, Send now: result card. View in history opens the Notifications screen filtered to that send. Shift+D, Force error, then Send now to show the Expo 429 banner. Retry reopens the confirmation.
6. **APIs.** Overpass is highlighted below 97%. Shift+D, Force empty to show "No failures".
7. **Notifications.** Filter Reminder + Failed for the empty state. Clear filters, open the 7:12 AM Rain alert row for the detail panel.
8. **Settings.** Claude daily limit shows one unsaved change. Save, confirm: a change log row appears. Set two weights so they don't sum to 1.00 and Save turns off.
9. Shift+D, Reset demo data.

## What is real and what is simulated

Real
- The Parse JS SDK wiring and all nine Cloud Function calls (`adminGetDashboard`, `adminListUsers`, `adminSetUserDisabled`, `adminListTrips`, `adminSendPush`, `adminGetApiMonitoring`, `adminGetSettings`, `adminUpdateSettings`, `adminListAuditLog`) with response mapping. They run only with keys and a real admin sign in.
- Sign in through `Parse.User.logIn`, then the admin role is confirmed by the server (the admin functions refuse non-admins).
- Local persistence: disabling a user, sending a push and saving a setting survive a page reload until you reset.

Simulated
- All data in mock mode: counts, users, trips, API stats, history and settings (from the wireframe copy). Delivery numbers for a send are made up.
- Notification history (A7) has no live function, so it is always mock.
- The live backend has fewer settings than the wireframe: only the itinerary rate limit, Claude daily limit and Window suggestions exist there. The rest are saved locally.
- Audience sizes other than "Have a trip: 3,104" are invented (not in the wireframe).
- Live trip and user rows have no member or trip counts, so they show placeholders.
- "Today" is fixed at Thu Dec 9, 2026, 9:41 AM.

## Notes

- The layout is the top navigation bar from the wireframes.
- The disable dialog says "Trips they own" for every user. The wireframe says "she" for Elena. The app doesn't guess pronouns from names.
- The Notifications screen shows a Broadcast type chip once you've sent a push, so the send can be found.
