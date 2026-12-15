// Data mode and the "last call used Live or Demo data" label. Neither is part of the saved app state.
import { useSyncExternalStore } from 'react';

export type Mode = 'mock' | 'live' | 'hybrid';
export const APP_ID = process.env.EXPO_PUBLIC_PARSE_APP_ID ?? '';
export const JS_KEY = process.env.EXPO_PUBLIC_PARSE_JS_KEY ?? '';
export const SERVER_URL = process.env.EXPO_PUBLIC_PARSE_SERVER_URL || 'https://parseapi.back4app.com';
// Only the public App ID and JS key are ever read. With either missing there is nothing to call.
export const hasKeys = !!APP_ID && !!JS_KEY;
export const TIMEOUT_MS = 4000;

const fromEnv = (): Mode => {
  const m = (process.env.EXPO_PUBLIC_DATA_MODE ?? '').trim().toLowerCase();
  return m === 'mock' || m === 'live' || m === 'hybrid' ? m : 'hybrid';
};

let mode: Mode = fromEnv();
let source: 'Live' | 'Demo' | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((l) => l());
const subscribe = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };

export const getMode = () => mode;
export const setMode = (m: Mode) => { mode = m; source = null; emit(); };
export const noteSource = (s: 'Live' | 'Demo') => { if (source !== s) { source = s; emit(); } };
export const useMode = () => useSyncExternalStore(subscribe, () => mode, () => mode);
export const useSource = () => useSyncExternalStore(subscribe, () => source, () => source);
