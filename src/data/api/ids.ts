// Links the app's sample records to their live Back4App ids. Saved on the phone.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'tripsmart-live-ids-v1';
type Ids = { tripId: string; members: Record<string, string>; expenses: Record<string, string>; packing: Record<string, string>; profiles: Record<string, string>; items: string[] };
let ids: Ids = { tripId: '', members: {}, expenses: {}, packing: {}, profiles: {}, items: [] };
let loaded: Promise<void> | null = null;

export const loadIds = () => (loaded ??= AsyncStorage.getItem(KEY).then((raw) => { if (raw) ids = { ...ids, ...JSON.parse(raw) }; }).catch(() => {}));
export const getIds = () => ids;
export const patchIds = (p: Partial<Ids>) => { ids = { ...ids, ...p }; AsyncStorage.setItem(KEY, JSON.stringify(ids)).catch(() => {}); };
export const clearIds = () => patchIds({ tripId: '', members: {}, expenses: {}, packing: {}, profiles: {}, items: [] });

// The app uses short ids; the backend uses slugs with a state suffix.
// Only places that exist on both sides are linked; the rest stay sample data.
export const SLUG: Record<string, string> = {
  charleston: 'charleston-sc', 'mexico-city': 'mexico-city', 'new-orleans': 'new-orleans-la', savannah: 'savannah-ga', lisbon: 'lisbon', 'key-west': 'key-west-fl',
};
export const appId = (slug: string) => Object.keys(SLUG).find((k) => SLUG[k] === slug);
export const slugOf = (id: string) => SLUG[id];
