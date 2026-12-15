// Parse setup. Only the public App ID and JS key are used. The master key never appears in this app.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Parse from 'parse/react-native.js';
import { APP_ID, hasKeys, JS_KEY, SERVER_URL } from './config';

// Master key and admin functions. The app must never call these.
const NEVER = new Set(['warmDestination', 'systemInfo', 'runDailyTripReminders', 'runWeatherCheck', 'refreshHolidays']);

let ready = false;
export const initParse = () => {
  if (ready || !hasKeys) return hasKeys;
  Parse.setAsyncStorage(AsyncStorage);
  Parse.initialize(APP_ID, JS_KEY);
  Parse.serverURL = SERVER_URL;
  ready = true;
  return true;
};

export class Skip extends Error {}

export const cloud = async <T,>(name: string, params: Record<string, unknown> = {}): Promise<T> => {
  if (NEVER.has(name) || name.startsWith('admin')) throw new Skip(`${name} is not an app function`);
  if (!initParse()) throw new Skip('no keys');
  return (await Parse.Cloud.run(name, params)) as T;
};

export { Parse };
export const currentUser = async () => (initParse() ? Parse.User.currentAsync() : null);
export const hasSession = async () => !!(await currentUser());

export const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
