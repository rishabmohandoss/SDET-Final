# TripSmart (mobile app, front end MVP)

Plan trips around federal holidays and weekends. All data is sample data kept on
the phone. Nothing calls the backend yet.

## Run it in Expo Go

1. Install Expo Go on your phone.
2. `npm install`
3. `npx expo start`
4. Scan the QR code with the iPhone camera (phone and computer on the same Wi-Fi).
   If it will not connect, use `npx expo start --tunnel`.

## Demo controls

Long press a screen title, or open Profile > Settings > Demo controls. You can
switch the trip role (Owner, Editor, Viewer, Pending, Removed), force loading,
empty and error states, go offline, change the budget level, and reset the data.

Sign in is prefilled with a demo account. Any email and 8+ characters works.

## Checks

`npx tsc --noEmit` and `npx expo-doctor`

## Not done yet

- Connecting to the Back4App Cloud Functions (see `.env.example`)
- Real sign in, search, prices, weather, exchange rates and AI itinerary
- Admin panel

## Connecting to Back4App

The app talks to the live backend through `src/data/api/`. Screens call `api.*`; nothing else imports Parse.

1. Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_PARSE_JS_KEY` (the public JavaScript key). Never use the master key. `.env` is gitignored.
2. `EXPO_PUBLIC_DATA_MODE` is `mock`, `live` or `hybrid` (default). Hybrid tries Back4App with a 4 second timeout and falls back to the sample data silently, with one console line. With no keys it is the same as mock.
3. Restart Expo after editing `.env` (`npx expo start -c`).
4. Long press a screen title, open Demo controls, and use **Data mode** to switch. The line under it says whether the last call used Live or Demo data.

Sign in as `alex` (type `alex` or the demo email) with the backend's `DEMO_PASSWORD`.

Notes: deleting a trip, a companion, an expense or a packing item waits for the Undo toast to finish, then deletes on the server. Itinerary generation waits up to 30 seconds (it can call Claude on the server). Metro uses `metro.config.js` and `src/shims/crypto.js` because the Parse SDK needs `crypto.randomUUID`.
