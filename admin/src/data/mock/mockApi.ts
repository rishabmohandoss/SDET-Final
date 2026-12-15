import { NOW_LABEL } from '../clock';
import type {
  Api, AuditEntry, ChangeLogRow, HistoryQuery, NoteRow, PushInput, PushResult, Settings, SettingsState, TripRow, UserRow,
} from '../types';
import { ADMIN, AUDIENCE, AUDIT, CHANGE_LOG, DASHBOARD, FAILURES, FALLBACK, HISTORY, SERVICES, SETTINGS, SETTINGS_DRAFT, TRIPS, USERS } from './seed';

const KEY = 'tsa:mock:v1';
type Store = { users: UserRow[]; audit: AuditEntry[]; history: NoteRow[]; settings: Settings; draft?: Partial<Settings>; log: ChangeLogRow[]; sends: number };
const fresh = (): Store => structuredClone({ users: USERS, audit: AUDIT, history: HISTORY, settings: SETTINGS, draft: SETTINGS_DRAFT, log: CHANGE_LOG, sends: 0 });

const load = (): Store => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Store;
  } catch { /* fall through to a fresh seed */ }
  return fresh();
};
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
export const resetMock = () => { localStorage.removeItem(KEY); };

const wait = <T,>(value: T): Promise<T> => new Promise((r) => setTimeout(() => r(value), 250 + Math.random() * 450));
const clone = <T,>(v: T): T => structuredClone(v);

const LABELS: Record<keyof Settings, { label: string; logLabel: string; group: string; fmt: (v: never) => string }> = {
  radius: { label: 'Default radius', logLabel: 'Default radius', group: 'Search defaults', fmt: ((v: number) => `${v} mi`) as never },
  options: { label: 'Options per search', logLabel: 'Options per search', group: 'Search defaults', fmt: ((v: string) => v) as never },
  wPto: { label: 'Days per PTO day', logLabel: 'Days per PTO day weight', group: 'Score weights', fmt: ((v: number) => v.toFixed(2)) as never },
  wBudget: { label: 'Budget fit', logLabel: 'Budget fit weight', group: 'Score weights', fmt: ((v: number) => v.toFixed(2)) as never },
  wInterest: { label: 'Interest match', logLabel: 'Interest match weight', group: 'Score weights', fmt: ((v: number) => v.toFixed(2)) as never },
  wTravel: { label: 'Travel time', logLabel: 'Travel time weight', group: 'Score weights', fmt: ((v: number) => v.toFixed(2)) as never },
  buffer: { label: 'Buffer', logLabel: 'Buffer', group: 'Price estimates', fmt: ((v: number) => `${v}%`) as never },
  ground: { label: 'Airport ground, per trip', logLabel: 'Airport ground', group: 'Price estimates', fmt: ((v: string) => v) as never },
  itinLimit: { label: 'Itineraries per user per hour', logLabel: 'Itinerary rate limit', group: 'Rate limits', fmt: ((v: number) => String(v)) as never },
  claudeDaily: { label: 'Claude daily limit', logLabel: 'Claude daily limit', group: 'Rate limits', fmt: ((v: number) => v.toLocaleString('en-US')) as never },
  claudeMonthly: { label: 'Claude monthly limit', logLabel: 'Claude monthly limit', group: 'Rate limits', fmt: ((v: number) => v.toLocaleString('en-US')) as never },
  windowSuggestions: { label: 'Window suggestions', logLabel: 'Window suggestions', group: 'Features', fmt: ((v: boolean) => (v ? 'on' : 'off')) as never },
};
export const SETTING_META = LABELS;
const show = (k: keyof Settings, v: Settings[keyof Settings]) => (LABELS[k].fmt as (x: unknown) => string)(v);

const audit = (s: Store, action: string, target: string) =>
  s.audit.unshift({ id: `a${Date.now()}`, when: NOW_LABEL, admin: ADMIN.name, action, target });

export const mockApi: Api = {
  async signIn(email, password) {
    const e = email.trim().toLowerCase();
    if (e === ADMIN.email && password) return wait({ kind: 'ok', session: { name: ADMIN.name, email: ADMIN.email, role: 'Admin' } });
    if (e === 'alex.rivera@gmail.com' && password) return wait({ kind: 'not-authorized', email: e });
    return wait({ kind: 'error' });
  },
  async signOut() { /* nothing to clear in mock mode */ },

  async getDashboard() { return wait(clone(DASHBOARD)); },
  async listAudit() { return wait(clone(load().audit)); },

  async listUsers(search) {
    const q = search.trim().toLowerCase();
    const users = load().users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    return wait({ total: DASHBOARD.users.total, users });
  },
  async setUserDisabled(user, disabled, reason) {
    const s = load();
    const row = s.users.find((u) => u.id === user.id || u.email === user.email);
    if (row) row.status = disabled ? 'Disabled' : 'Active';
    audit(s, disabled ? `Disabled account · reason: ${reason}` : 'Enabled account', user.email);
    save(s);
    return wait({ ...user, status: disabled ? 'Disabled' : 'Active' });
  },

  async listTrips(search) {
    const q = search.trim().toLowerCase();
    const trips: TripRow[] = TRIPS.filter((t) => !q || t.owner.toLowerCase().includes(q) || t.destination.toLowerCase().includes(q));
    return wait({ total: DASHBOARD.trips.total, trips });
  },

  async getAudienceCounts() { return wait({ ...AUDIENCE }); },
  async sendPush(input: PushInput): Promise<PushResult> {
    const s = load();
    const sent = AUDIENCE[input.audience];
    const failed = input.audience === 'has trip' ? 53 : Math.round(sent * 0.017);
    const delivered = sent - failed;
    s.sends += 1;
    const id = `send${s.sends}`;
    const name = { all: 'All users', 'has trip': 'Have a trip', 'no trip yet': 'No trip yet', 'test devices': 'Test devices' }[input.audience];
    audit(s, `Sent push · “${input.title}”`, `${name} · ${sent.toLocaleString('en-US')}`);
    s.history.unshift({
      id: `h${Date.now()}`, time: '10:02 AM', type: 'Broadcast', recipient: `${name} · ${sent.toLocaleString('en-US')} users`, message: input.title,
      fullMessage: `${input.title}. ${input.body}`, status: 'Delivered', dedupe: `push:${id}`, trip: 'Sent from the admin panel', ticket: `0193-${id}`, sendId: id,
      note: `${delivered.toLocaleString('en-US')} delivered, ${failed} failed (invalid or expired tokens).`,
    });
    save(s);
    return wait({ id, when: 'Today 10:02 AM', by: ADMIN.name, sent, delivered, failed, pct: `${((delivered / sent) * 100).toFixed(1)}%`, ...input });
  },

  async getMonitoring() { return wait({ updated: '9:12 AM', services: clone(SERVICES), fallback: { ...FALLBACK }, failures: clone(FAILURES) }); },

  async listHistory(q: HistoryQuery) {
    const s = (q.search ?? '').trim().toLowerCase();
    const rows = load().history.filter((r) =>
      (!q.sendId || r.sendId === q.sendId) && (!q.type || q.type === 'All' || r.type === q.type) && (!q.status || q.status === 'All' || r.status === q.status) &&
      (!s || r.recipient.toLowerCase().includes(s) || r.dedupe.toLowerCase().includes(s)));
    return wait(clone(rows));
  },

  async getSettings(): Promise<SettingsState> { const s = load(); return wait({ saved: clone(s.settings), draft: clone(s.draft), log: clone(s.log) }); },
  async updateSettings(changes) {
    const s = load();
    (Object.keys(changes) as (keyof Settings)[]).forEach((k) => {
      const from = s.settings[k];
      const to = changes[k] as Settings[keyof Settings];
      if (from === to) return;
      const meta = LABELS[k];
      const text = k === 'windowSuggestions' ? `${meta.logLabel} ${show(k, from)} → ${show(k, to)}` : `${meta.logLabel} ${show(k, from)} → ${show(k, to)}`;
      s.log.unshift({ id: `c${Date.now()}${k}`, when: NOW_LABEL, admin: ADMIN.name, text });
      const action = k === 'windowSuggestions' ? `Turned ${to ? 'on' : 'off'} Window suggestions` : `Changed ${meta.logLabel.toLowerCase()} · ${show(k, from)} → ${show(k, to)}`;
      audit(s, action, `Settings · ${meta.group}`);
      (s.settings as Record<string, unknown>)[k] = to;
    });
    s.draft = undefined;
    save(s);
    return wait({ saved: clone(s.settings), log: clone(s.log) });
  },
};
