// Demo controls state (Shift+D). Kept outside React so api.ts can read the data mode.
import { useSyncExternalStore } from 'react';
import type { Mode } from './types';

type Demo = { mode: Mode; forceLoading: boolean; forceError: boolean; forceEmpty: boolean; open: boolean };
const KEY = 'tsa:demo:v1';
const envMode = (import.meta.env.VITE_DATA_MODE as Mode | undefined) ?? 'hybrid';

const initial = (): Demo => {
  const base: Demo = { mode: ['mock', 'live', 'hybrid'].includes(envMode) ? envMode : 'hybrid', forceLoading: false, forceError: false, forceEmpty: false, open: false };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Demo>;
    if (saved.mode) base.mode = saved.mode;
  } catch { /* ignore */ }
  return base;
};

let state = initial();
const listeners = new Set<() => void>();

export const getDemo = () => state;
export const setDemo = (patch: Partial<Demo>) => {
  state = { ...state, ...patch };
  localStorage.setItem(KEY, JSON.stringify({ mode: state.mode }));
  listeners.forEach((l) => l());
};
export const useDemo = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, getDemo);
