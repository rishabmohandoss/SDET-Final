# TripSmart

A mobile app that plans trips around federal holidays and weekends. Built with Expo, Expo Router and TypeScript. It connects to a Back4App backend and includes sample data so every screen works on its own.

## Setup

1. Install Node.js 20 or newer and the Expo Go app on your phone.
2. Clone the repo and open the folder:
   ```
   git clone https://github.com/rishabmohandoss/SDET-Final.git
   cd SDET-Final
   git checkout connect-backend
   ```
3. `npm install`
4. `npx expo start`
5. Scan the QR code with the iPhone camera (phone and computer on the same Wi-Fi). If it will not connect, use `npx expo start --tunnel`.

The app runs with no keys. Sign in is prefilled with a demo account, and any email with 8 or more characters works.

## Connecting to Back4App

The app talks to the backend through `src/data/api/`. Screens call `api.*`, and nothing else imports Parse.

1. Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_PARSE_JS_KEY` with the public JavaScript key. `.env` is gitignored.
2. `EXPO_PUBLIC_DATA_MODE` is `mock`, `live` or `hybrid` (default). Hybrid tries Back4App with a 4 second timeout and falls back to the sample data silently, with one console line.
3. Restart Expo after editing `.env`: `npx expo start -c`.
4. Long press a screen title, open Demo controls, and use **Data mode** to switch. The line under it says whether the last call used Live or Demo data.

Sign in as `alex` (type `alex` or the demo email) with the backend's `DEMO_PASSWORD`.

Deleting a trip, a companion, an expense or a packing item waits for the Undo toast to finish, then deletes on the server. Itinerary generation waits up to 30 seconds. Metro uses `metro.config.js` and `src/shims/crypto.js` because the Parse SDK needs `crypto.randomUUID`.

## Demo controls

Long press a screen title, or open Profile > Settings > Demo controls. You can switch the trip role (Owner, Editor, Viewer, Pending, Removed), force loading, empty and error states, go offline, change the budget level, switch the data mode, and reset the data.

## Checks

`npx tsc --noEmit` and `npx expo-doctor`
