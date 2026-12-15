# TripSmart

Plan trips around federal holidays and weekends. This repo holds all three parts.

| Folder | What it is |
|---|---|
| `mobile/` | Expo + TypeScript app (Expo Router). Screens, sample data and the data layer in `src/data/api/` |
| `admin/` | React + Vite admin panel (8 screens) |
| `backend/` | Back4App Cloud Code: 55 Cloud Functions, triggers and the scheduled job |
| `docs/` | Schema, API inventory, function list, permissions matrix, deploy notes and plan |

## Setup

1. Install Node.js 20 or newer. For the app, install Expo Go on your phone.
2. Clone: `git clone https://github.com/rishabmohandoss/SDET-Final.git`
3. Copy the `.env.example` in each folder you use to `.env` and fill in the values. `.env` files are gitignored.

### Mobile app

```
cd mobile
npm install
npx expo start
```

Scan the QR code with the iPhone camera (same Wi-Fi). If it will not connect, use `npx expo start --tunnel`. The app runs with no keys and uses its sample data. With `EXPO_PUBLIC_PARSE_JS_KEY` set it connects to Back4App. Details are in `mobile/README.md`.

### Admin panel

```
cd admin
npm install
npm run dev
```

### Backend

```
cd backend
npm install
npm test
```

Deploy steps are in `docs/deploy.md` and `backend/README.md`.

## Checks

`npx tsc --noEmit` in `mobile/` and in `admin/`.
