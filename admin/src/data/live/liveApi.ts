// Live implementation: Cloud Functions only, using the public App ID and JS key.
import Parse from 'parse';
import { NOW_LABEL } from '../clock';
import { ADMIN, AUDIENCE, CHANGE_LOG, SETTINGS } from '../mock/seed';
import type { Api, AuditEntry, Settings, SettingsState, UserRow } from '../types';

const env = import.meta.env;
export const hasKeys = Boolean(env.VITE_PARSE_APP_ID && env.VITE_PARSE_JS_KEY);

let ready = false;
const init = () => {
  if (ready) return;
  Parse.initialize(env.VITE_PARSE_APP_ID as string, env.VITE_PARSE_JS_KEY as string);
  Parse.serverURL = (env.VITE_PARSE_SERVER_URL as string) || 'https://parseapi.back4app.com';
  ready = true;
};
export const liveSignedIn = () => { if (!hasKeys) return false; init(); return Boolean(Parse.User.current()); };

const call = <T,>(name: string, params: Record<string, unknown> = {}): Promise<T> => {
  if (!hasKeys) return Promise.reject(new Error('no keys'));
  init();
  return Parse.Cloud.run(name, params) as Promise<T>;
};

const asDate = (v: unknown): Date => new Date(typeof v === 'object' && v && 'iso' in v ? (v as { iso: string }).iso : (v as string));
const day = (v: unknown) => asDate(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const clock = (v: unknown) => asDate(v).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const stat = (s: { total: number; last30: number }) => ({ total: s.total, delta: s.last30, pct: Math.round((s.last30 / Math.max(1, s.total - s.last30)) * 1000) / 10 });

type LiveSettings = { itineraryPerHour?: number; claudeDailyCallLimit?: number; windowSuggestionsEnabled?: boolean };
const settingsOf = (live: LiveSettings): Settings => ({
  ...SETTINGS,
  itinLimit: live.itineraryPerHour ?? SETTINGS.itinLimit,
  claudeDaily: live.claudeDailyCallLimit ?? SETTINGS.claudeDaily,
  windowSuggestions: live.windowSuggestionsEnabled ?? SETTINGS.windowSuggestions,
});

export const liveApi: Partial<Api> = {
  async signIn(email, password) {
    if (!hasKeys) throw new Error('no keys');
    init();
    try {
      await Parse.User.logIn(email.trim(), password);
    } catch (e) {
      if ((e as { code?: number }).code === 101) return { kind: 'error' };
      throw e;
    }
    try {
      // The server decides: these functions refuse anyone without the Admin role.
      await call('adminGetDashboard');
    } catch (e) {
      if (/FORBIDDEN/i.test(String((e as Error).message))) {
        await Parse.User.logOut();
        return { kind: 'not-authorized', email: email.trim().toLowerCase() };
      }
      throw e;
    }
    const u = Parse.User.current();
    return { kind: 'ok', session: { name: (u?.get('displayName') as string) || (u?.get('username') as string) || ADMIN.name, email: email.trim(), role: 'Admin' } };
  },
  async signOut() { if (liveSignedIn()) await Parse.User.logOut(); },

  async getDashboard() {
    const r = await call<{ users: { total: number; last30: number }; trips: { total: number; last30: number }; notificationsSent: { total: number; last30: number } }>('adminGetDashboard');
    return { users: stat(r.users), trips: stat(r.trips), notifications: stat(r.notificationsSent), updated: clock(new Date()) };
  },
  async listAudit() {
    const r = await call<{ entries: { at: unknown; admin: string; action: string; targetType: string; targetId: string; details?: { reason?: string; audience?: string; title?: string } }[] }>('adminListAuditLog');
    const words: Record<string, string> = { disable_user: 'Disabled account', enable_user: 'Enabled account', send_push: 'Sent push', update_setting: 'Changed setting' };
    return r.entries.map((e, i): AuditEntry => ({
      id: `live${i}`, when: `${day(e.at)}, ${clock(e.at)}`, admin: e.admin ?? 'Admin',
      action: `${words[e.action] ?? e.action}${e.details?.reason ? ` · reason: ${e.details.reason}` : ''}${e.details?.title ? ` · “${e.details.title}”` : ''}`,
      target: e.targetId,
    }));
  },

  async listUsers(search) {
    const r = await call<{ total: number; users: { id: string; username: string; email?: string; displayName?: string; isDisabled: boolean; createdAt: unknown }[] }>('adminListUsers', search ? { search } : {});
    return { total: r.total, users: r.users.map((u): UserRow => ({ id: u.id, name: u.displayName || u.username, email: u.email || u.username, joined: day(u.createdAt), trips: 0, status: u.isDisabled ? 'Disabled' : 'Active' })) };
  },
  async setUserDisabled(user, disabled, reason) {
    await call('adminSetUserDisabled', { userId: user.id, disabled, ...(disabled ? { reason } : {}) });
    return { ...user, status: disabled ? 'Disabled' : 'Active' };
  },

  async listTrips() {
    const r = await call<{ total: number; trips: { id: string; title: string; startDate: string; endDate: string; ownerUsername: string; destinationSlug: string }[] }>('adminListTrips');
    return { total: r.total, trips: r.trips.map((t) => ({ id: t.id, owner: t.ownerUsername, destination: t.title || t.destinationSlug, dates: `${day(t.startDate)} – ${day(t.endDate)}`, members: 1, created: '—' })) };
  },

  async sendPush(input) {
    const r = await call<{ recipients: number; sent: number; failed: number }>('adminSendPush', { audience: input.audience, title: input.title, body: input.body });
    const delivered = r.sent;
    return { id: `live${Date.now()}`, when: NOW_LABEL, by: ADMIN.name, sent: r.recipients, delivered, failed: r.failed, pct: `${((delivered / Math.max(1, r.recipients)) * 100).toFixed(1)}%`, ...input };
  },

  async getMonitoring() {
    const r = await call<{ services: { service: string; calls: number; successRate: number | null; averageMs: number | null }[]; claudeFallbackRate: number | null; recentFailures: { service: string; statusCode?: number; at: unknown }[] }>('adminGetApiMonitoring');
    const names = ['Open-Meteo', 'Geocoding', 'MediaWiki', 'Overpass', 'Nager.Date', 'Frankfurter', 'Claude', 'Expo'];
    const lower = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
    return {
      updated: clock(new Date()),
      // Always show the 8 services from the wireframe, even where the backend logs different names.
      services: names.map((name) => {
        const row = r.services.find((s) => lower(s.service).includes(lower(name)) || lower(name).includes(lower(s.service)));
        const seed = { name, rate: 100, avgMs: 0, calls: 0 };
        return row && row.successRate !== null ? { name, rate: Math.round(row.successRate * 1000) / 10, avgMs: row.averageMs ?? 0, calls: row.calls } : seed;
      }),
      fallback: { rate: Math.round((r.claudeFallbackRate ?? 0) * 1000) / 10, count: 0, total: 0 },
      failures: r.recentFailures.map((f) => ({ time: clock(f.at), service: f.service, status: String(f.statusCode ?? 'error'), durationMs: 0 })),
    };
  },

  async getSettings(): Promise<SettingsState> {
    const live = await call<LiveSettings>('adminGetSettings');
    return { saved: settingsOf(live), log: CHANGE_LOG };
  },
  async updateSettings(changes): Promise<SettingsState> {
    const payload: Record<string, unknown> = {};
    if (changes.itinLimit !== undefined) payload.itineraryPerHour = changes.itinLimit;
    if (changes.claudeDaily !== undefined) payload.claudeDailyCallLimit = changes.claudeDaily;
    if (changes.windowSuggestions !== undefined) payload.windowSuggestionsEnabled = changes.windowSuggestions;
    const live = await call<LiveSettings>('adminUpdateSettings', { settings: payload });
    return { saved: { ...settingsOf(live), ...changes }, log: CHANGE_LOG };
  },
  // There is no live function for these two. They always come from the mock.
};
export const liveAudience = AUDIENCE;
