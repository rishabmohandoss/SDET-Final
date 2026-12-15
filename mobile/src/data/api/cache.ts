// Live answers that a screen shows next to its sample data. Screens read these and fall back to the sample.
import { useSyncExternalStore } from 'react';

export type LiveDay = { d: string; hi: string; lo: string; rain: string; note: string; kind: 'sun' | 'rain' | 'cloud' };
export type LiveWindow = { tag: string; head: string; sub: string };
export type LiveResult = { id: string; price: number };
type Cache = {
  weather?: LiveDay[];
  rates?: Record<string, number>;
  windows?: LiveWindow[];
  results?: LiveResult[];
  nearby?: { code: string; name: string; short: string; meta: string }[];
  visa?: Record<string, string>;
  converted?: { key: string; usd: number };
};
let cache: Cache = {};
const subs = new Set<() => void>();
export const putCache = (p: Cache) => { cache = { ...cache, ...p }; subs.forEach((l) => l()); };
export const getCache = () => cache;
export const clearCache = () => { cache = {}; subs.forEach((l) => l()); };
const subscribe = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };
export const useCache = () => useSyncExternalStore(subscribe, () => cache, () => cache);
