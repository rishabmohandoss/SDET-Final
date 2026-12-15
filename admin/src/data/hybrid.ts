import { liveApi, liveSignedIn, hasKeys } from './live/liveApi';
import { mockApi } from './mock/mockApi';
import { getDemo } from './demo';
import type { Api } from './types';

const TIMEOUT_MS = 4000;
const timeout = <T,>(p: Promise<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });

// Live first with a 4 second limit. Any failure falls back to the mock, silently (one console line).
export const makeApi = (): Api => {
  const wrap = <K extends keyof Api>(name: K) =>
    (async (...args: unknown[]) => {
      const mode = getDemo().mode;
      const live = liveApi[name] as ((...a: unknown[]) => Promise<unknown>) | undefined;
      const mock = mockApi[name] as (...a: unknown[]) => Promise<unknown>;
      if (mode === 'mock' || !live) return mock(...args);
      // Hybrid skips the network when there is nothing to call with: no keys, or not signed in to Parse.
      if (mode === 'hybrid' && (!hasKeys || (name !== 'signIn' && !liveSignedIn()))) return mock(...args);
      try {
        const result = await timeout(live(...args));
        // Demo accounts must still work when real keys are present, so a rejected sign-in gets a second try on the mock.
        if (name === 'signIn' && mode === 'hybrid' && (result as { kind: string }).kind === 'error') return mock(...args);
        return result;
      } catch (e) {
        if (mode === 'live') throw e;
        console.info(`[tripsmart-admin] ${String(name)}: live call failed, using mock data`);
        return mock(...args);
      }
    }) as Api[K];
  const names: (keyof Api)[] = ['signIn', 'signOut', 'getDashboard', 'listAudit', 'listUsers', 'setUserDisabled', 'listTrips', 'getAudienceCounts', 'sendPush', 'getMonitoring', 'listHistory', 'getSettings', 'updateSettings'];
  return Object.fromEntries(names.map((n) => [n, wrap(n)])) as unknown as Api;
};
