// In memory app state, saved on the phone. Screens never call a server yet: the live
// Back4App calls will replace the actions here in the next phase.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { EXPENSES, HOLIDAYS, ITINERARY, NOTICES, PACKING, type Expense, type Notice, type PackItem, type Stop } from './seed';

export type Role = 'Owner' | 'Editor' | 'Viewer' | 'Pending' | 'Removed';
export type Force = 'none' | 'loading' | 'empty' | 'error';

const initial = () => ({
  signedIn: false,
  onboarded: false,
  name: 'Alex Rivera',
  email: 'alex.rivera@gmail.com',
  workDays: [1, 2, 3, 4, 5],
  ptoTotal: 14,
  ptoReserved: 3,
  holidaysOn: HOLIDAYS.map((h) => h.name !== 'Columbus Day'),
  observance: 'Use the federal rule',
  blackouts: [{ name: 'Quarter close', range: 'Mon Sep 27 – Fri Oct 1' }],
  airports: ['EWR', 'JFK', 'LGA'],
  radius: 75,
  profile: {
    dateMode: 'Pinned', placeMode: 'Flexible', travelers: 2, interests: ['Food', 'History', 'Scenic views'],
    budget: 3000, budgetType: 'Flexible', flexPct: 15, pace: 'Relaxed', ptoCap: 2, priority: 'Most days away per PTO day',
  },
  profiles: ['Thanksgiving escape', 'Spring beach'],
  activeProfile: 'Thanksgiving escape',
  favorites: ['charleston', 'lisbon'],
  favoriteDates: { charleston: 'Dec 2', lisbon: 'Nov 14' } as Record<string, string>,
  favAttractions: [] as string[],
  tripDeleted: false,
  tripStart: 'Thu Nov 25',
  budget: 3000,
  budgetType: 'Flexible',
  expenses: EXPENSES as Expense[],
  packing: PACKING as PackItem[],
  itinerary: ITINERARY as Stop[][],
  hasItinerary: true,
  jordanRole: 'Editor',
  jordanRemoved: false,
  pending: [{ name: 'Sam Patel', email: 'sam.patel@icloud.com', role: 'Viewer', sent: 'Dec 2', expires: 'Dec 16' }],
  accepted: [] as { name: string; email: string; role: string }[],
  notices: NOTICES as Notice[],
  joinedLisbon: false,
  toggles: { all: true, reminders: true, weather: true, budget: true, invites: true, itinerary: true, windows: false },
  demo: {
    role: 'Owner' as Role, force: 'none' as Force, offline: false, sessionExpired: false,
    rateLimit: false, strict: false, aiFallback: false, budgetLevel: 'seed' as 'seed' | '0' | '80' | 'over',
  },
});

export type State = ReturnType<typeof initial>;
const KEY = 'tripsmart-state-v1';
let state: State = initial();
let ready = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const set = (patch: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  emit();
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
};
export const getState = () => state;
export const setDemo = (patch: Partial<State['demo']>) => set((s) => ({ demo: { ...s.demo, ...patch } }));
export const reset = (keepSession = true) => set({ ...initial(), signedIn: keepSession && state.signedIn, onboarded: state.onboarded });

export const load = async () => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as State;
      state = { ...initial(), ...saved, demo: initial().demo };
    }
  } catch { /* start from the sample data */ }
  ready = true;
  emit();
};

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useStore = () => useSyncExternalStore(subscribe, () => state, () => state);
export const useReady = () => useSyncExternalStore(subscribe, () => ready, () => ready);

// Toast and demo sheet visibility are not saved.
let toast: { text: string; undo?: () => void; id: number } | null = null;
let demoOpen = false;
const ui = new Set<() => void>();
const uiSubscribe = (l: () => void) => { ui.add(l); return () => { ui.delete(l); }; };
const uiEmit = () => ui.forEach((l) => l());
let timer: ReturnType<typeof setTimeout> | undefined;
export const showToast = (text: string, undo?: () => void) => {
  toast = { text, undo, id: Date.now() };
  uiEmit();
  clearTimeout(timer);
  timer = setTimeout(() => { toast = null; uiEmit(); }, undo ? 4500 : 2500);
};
export const hideToast = () => { toast = null; uiEmit(); };
export const useToast = () => useSyncExternalStore(uiSubscribe, () => toast, () => toast);
export const openDemo = (open = true) => { demoOpen = open; uiEmit(); };
export const useDemoOpen = () => useSyncExternalStore(uiSubscribe, () => demoOpen, () => demoOpen);

export const ptoLeft = (s: State) => s.ptoTotal - s.ptoReserved;
export const spent = (s: State) => {
  const level = s.demo.budgetLevel;
  if (level === '0') return 0;
  if (level === '80') return 2410;
  if (level === 'over') return 3120;
  return s.expenses.reduce((sum, e) => sum + e.usd, 0);
};
export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const canEdit = (s: State) => s.demo.role === 'Owner' || s.demo.role === 'Editor';
