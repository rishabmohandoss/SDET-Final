// The one place screens go for data. Each function has a mock side (the sample data already on the phone)
// and a live side (Back4App Cloud Functions). hybrid tries live first and falls back to the sample data.
//
// Three kinds of function:
//  - flows (signIn, register, createTrip, ...) have a real mock, so the app works with no keys;
//  - reads (listTrips, getWeather, ...) merge the live answer into the store or the cache; the mock keeps the sample;
//  - writes (toggleFavorite, addExpense, ...) are called after the screen has already changed its local state,
//    so the mock is a no-op and the live side only syncs. Their failures are silent.
import { getState, set, showToast } from '../store';
import { DESTINATIONS, RATES, type Expense, type PackItem, type Stop } from '../seed';
import { clearCache, getCache, putCache } from './cache';
import { getMode, hasKeys, noteSource, TIMEOUT_MS } from './config';
import { clearIds, getIds, loadIds, patchIds, slugOf, appId } from './ids';
import * as M from './map';
import { cloud, hasSession, initParse, Parse, Skip, withTimeout } from './parse';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Opts = { timeout?: number; user?: boolean; quiet?: boolean };

const DEMO_EMAIL = 'alex.rivera@gmail.com';
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const cap = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1) : undefined);
const logged = new Set<string>();
const why = (e: unknown) => (e instanceof Skip ? e.message : (e as Error)?.message === 'timeout' ? 'timeout' : `error ${(e as { code?: number })?.code ?? (e as Error)?.message?.slice(0, 80) ?? ''}`.trim());
const fellBack = (name: string, e: unknown) => {
  const line = `[tripsmart] ${name}: using demo data (${why(e)})`;
  if (!logged.has(line)) { logged.add(line); console.info(line); }
};

// The heart of the layer. mock mode never touches the network. hybrid falls back silently. live shows a friendly toast.
const run = async <R,>(name: string, live: () => Promise<R>, mock: () => R | Promise<R>, o: Opts = {}): Promise<R | undefined> => {
  const mode = getMode();
  if (mode === 'mock') { noteSource('Demo'); return mock(); }
  try {
    if (!hasKeys) throw new Skip('no keys');
    if (o.user !== false && !(await hasSession())) throw new Skip('no session');
    const r = await withTimeout(live(), o.timeout ?? TIMEOUT_MS);
    noteSource('Live');
    return r;
  } catch (e) {
    noteSource('Demo');
    if (mode === 'live') {
      if (!o.quiet && !(e instanceof Skip)) showToast('Couldn’t reach TripSmart. Try again in a moment.');
      return undefined;
    }
    fellBack(name, e);
    return mock();
  }
};

const noop = () => undefined;
const need = <T,>(v: T | undefined | null | '', what: string): T => { if (!v) throw new Skip(what); return v as T; };
const tripId = () => need(getIds().tripId, 'no live trip');

// Deletes with an Undo toast are held back until the toast is gone, so Undo never has to un-delete on the server.
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const defer = (key: string, fn: () => void, ms = 5500) => { clearTimeout(timers.get(key)); timers.set(key, setTimeout(() => { timers.delete(key); fn(); }, ms)); };
export const cancelDeferred = (key: string) => { clearTimeout(timers.get(key)); timers.delete(key); };

const liveNotices = new Set<string>();

const toLive = {
  profileFields: (p = getState().profile, airports = getState().airports) => ({
    dateMode: p.dateMode === 'Flexible' ? 'flexible' : 'pinned',
    ...(p.dateMode === 'Flexible' ? {} : { startDate: '2027-11-25', endDate: '2027-11-28' }),
    placeMode: p.placeMode === 'Flexible' ? 'flexible' : 'pinned',
    ...(p.placeMode === 'Flexible' ? {} : { destinationSlug: 'charleston-sc' }),
    interests: p.interests.map((i) => i.toLowerCase().slice(0, 30)),
    airportIatas: airports, ptoCap: p.ptoCap,
    budgetCents: Math.round(p.budget * 100), budgetType: p.budgetType === 'Flexible' ? 'flexible' : 'strict', flexPct: p.flexPct,
    adults: p.travelers, travelerType: p.travelers > 1 ? 'friends' : 'solo',
  }),
};

export const api = {
  // ---------- a. Auth ----------
  async signIn(email: string, password: string): Promise<boolean | undefined> {
    const local = async () => {
      await sleep(900);
      if (!/\S+@\S+\.\S+/.test(email) || password.length < 8) return false;
      set({ signedIn: true, onboarded: true });
      return true;
    };
    return run('signIn', async () => {
      initParse();
      const typed = email.trim();
      const names = [...new Set([typed, typed.split('@')[0].split('.')[0]])];
      let reject: unknown;
      for (const n of names) {
        try {
          const u = await Parse.User.logIn(n, password);
          set({ signedIn: true, onboarded: true, name: u.get('displayName') || u.get('username') || getState().name, email: u.getEmail() || typed });
          void api.hydrate();
          return true;
        } catch (e) {
          if ((e as { code?: number }).code !== 101) throw e;
          reject = e;
        }
      }
      // A wrong password is an answer, not an outage. The demo account still works from the sample data.
      if (typed.toLowerCase() === DEMO_EMAIL) throw reject;
      return false;
    }, local, { user: false });
  },

  async register(name: string, email: string, password: string): Promise<boolean | undefined> {
    const local = async () => { await sleep(900); set({ name: name.trim(), email, onboarded: true }); return true; };
    return run('register', async () => {
      initParse();
      const u = new Parse.User();
      u.set('username', email.trim());
      u.set('email', email.trim());
      u.set('password', password);
      u.set('displayName', name.trim());
      await u.signUp();
      set({ name: name.trim(), email, onboarded: true });
      return true;
    }, local, { user: false });
  },

  async forgotPassword(email: string): Promise<void> {
    await run('forgotPassword', async () => { initParse(); await Parse.User.requestPasswordReset(email.trim()); }, () => sleep(900), { user: false });
  },

  // Signs out on the phone first, so it always works; the server session is dropped after.
  async signOut(): Promise<void> {
    set({ signedIn: false });
    clearCache();
    if (getMode() === 'mock' || !hasKeys) return;
    try { initParse(); await Parse.User.logOut(); } catch { /* the phone is already signed out */ }
  },

  // Pulls everything the app can show from the live backend. Each call falls back on its own.
  async hydrate(): Promise<void> {
    await loadIds();
    if (getMode() === 'mock') return;
    if (!hasKeys || !(await hasSession())) { fellBack('hydrate', new Skip(hasKeys ? 'no session' : 'no keys')); return; }
    await api.listTrips();
    await Promise.all([
      api.getProfileSummary(), api.getTrip(), api.getBudgetSummary(), api.listFavorites(), api.listNotifications(),
      api.listSearchProfiles(), api.listMyInvites(), api.getHolidayWindows(),
    ]);
    void api.registerPushToken();
  },

  // ---------- b. Profile and settings ----------
  async getProfileSummary(): Promise<void> {
    await run('getProfileSummary', async () => {
      const r = await cloud<Row>('getProfileSummary');
      const annual = r.pto?.annual, reserved = r.pto?.reserved;
      set({ ...(annual >= 1 ? { ptoTotal: annual } : {}), ...(reserved >= 0 && reserved <= (annual ?? 99) ? { ptoReserved: reserved } : {}),
        ...(r.ptoCapPerTrip >= 0 ? { profile: { ...getState().profile, ptoCap: r.ptoCapPerTrip } } : {}) });
    }, noop, { quiet: true });
  },

  async updateSettings(p: { name?: string; ptoTotal?: number; ptoCap?: number; airports?: string[]; notifications?: boolean }): Promise<void> {
    await run('updateSettings', async () => {
      const body = {
        ...(p.name ? { displayName: p.name } : {}), ...(p.ptoTotal ? { ptoAnnualDays: p.ptoTotal } : {}),
        ...(p.ptoCap !== undefined ? { ptoCapPerTrip: p.ptoCap } : {}), ...(p.airports?.length ? { homeAirportIatas: p.airports } : {}),
        ...(p.notifications !== undefined ? { notificationsEnabled: p.notifications } : {}),
      };
      if (!Object.keys(body).length) throw new Skip('nothing to save');
      await cloud('updateSettings', body);
    }, noop, { quiet: true });
  },

  // Expo Go cannot register for remote push, so every failure here is ignored.
  async registerPushToken(): Promise<void> {
    try {
      if (getMode() === 'mock' || !hasKeys || !(await hasSession())) return;
      const [Notifications, Constants, { Platform }] = [await import('expo-notifications'), (await import('expo-constants')).default, await import('react-native')];
      const projectId = (Constants.expoConfig?.extra as Row | undefined)?.eas?.projectId;
      const token = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
      await withTimeout(cloud('registerPushToken', { token: token.data, platform: Platform.OS === 'ios' ? 'ios' : 'android' }), TIMEOUT_MS);
    } catch { /* no push token in Expo Go; local notifications still work */ }
  },

  // ---------- c. Trips and companions ----------
  async listTrips(): Promise<void> {
    await run('listTrips', async () => {
      const rows = await cloud<Row[]>('listTrips');
      const t = rows.find((r) => r.destinationSlug === 'charleston-sc' && r.startDate?.startsWith('2027-11')) ?? rows.find((r) => r.destinationSlug === 'charleston-sc');
      if (!t) throw new Skip('no matching live trip');
      patchIds({ tripId: t.objectId });
      set({ tripDeleted: false, tripStart: M.dayLabel(t.startDate), ...(t.budgetCents ? { budget: Math.round(t.budgetCents / 100) } : {}),
        ...(t.budgetType ? { budgetType: cap(t.budgetType) as string } : {}) });
    }, noop, { quiet: true });
  },

  async getTrip(): Promise<void> {
    await run('getTrip', async () => {
      const r = await cloud<Row>('getTrip', { tripId: tripId() });
      const members: Row[] = r.members ?? [];
      const jordan = members.find((m) => /jordan/i.test(m.displayName ?? '') && m.status === 'accepted');
      const pending = members.filter((m) => m.status === 'pending' && m.invitedEmail);
      const links: Record<string, string> = { ...getIds().members };
      if (jordan) links.jordan = jordan.memberId;
      pending.forEach((m) => { links[m.invitedEmail] = m.memberId; });
      patchIds({ members: links });
      const days = M.toDays(r.itinerary ?? [], r.trip?.daysOff ?? 4);
      const live = days.some((d) => d.length);
      if (live) patchIds({ items: (r.itinerary as Row[]).map((i) => i.objectId) });
      set({
        ...(jordan ? { jordanRole: cap(jordan.role) as string, jordanRemoved: false } : {}),
        ...(pending.length ? { pending: pending.map((m) => ({ name: m.invitedEmail.split('@')[0], email: m.invitedEmail, role: cap(m.role) as string, sent: 'Dec 9', expires: 'Dec 23' })) } : {}),
        ...(live ? { itinerary: days, hasItinerary: true } : {}),
      });
    }, noop, { quiet: true });
  },

  // Creates the Charleston trip, or reuses the one the account already has, so tapping Create never makes duplicates.
  async createTrip(): Promise<void> {
    const local = async () => { await sleep(900); set({ tripDeleted: false, tripStart: 'Thu Nov 25' }); };
    await run('createTrip', async () => {
      const s = getState();
      const rows = await cloud<Row[]>('listTrips');
      let t = rows.find((r) => r.destinationSlug === 'charleston-sc' && r.startDate === '2027-11-25');
      if (!t) {
        t = await cloud<Row>('createTrip', {
          title: 'Charleston Thanksgiving', destinationSlug: 'charleston-sc', startDate: '2027-11-25', endDate: '2027-11-28',
          adults: s.profile.travelers, travelerType: s.profile.travelers > 1 ? 'friends' : 'solo', budgetCents: Math.round(s.budget * 100),
          budgetType: s.budgetType === 'Flexible' ? 'flexible' : 'strict', ...(s.airports[0] ? { originIata: s.airports[0] } : {}),
        });
      }
      patchIds({ tripId: t.objectId });
      set({ tripDeleted: false, tripStart: 'Thu Nov 25' });
      void api.getTrip();
    }, local);
  },

  async updateTrip(p: { start: string; budget: number; type: string }): Promise<void> {
    await run('updateTrip', async () => {
      const startDate = need(M.isoFromLabel(p.start), 'bad date');
      await cloud('updateTrip', { tripId: tripId(), startDate, endDate: '2027-11-28', budgetCents: Math.round(p.budget * 100), budgetType: p.type.toLowerCase() === 'strict' ? 'strict' : 'flexible' });
    }, noop);
  },

  // Real deletion waits for the Undo toast to finish.
  deleteTrip(): void {
    if (getMode() === 'mock') return;
    defer('trip', () => { void run('deleteTrip', async () => { await cloud('deleteTrip', { tripId: tripId() }); clearIds(); }, noop); });
  },

  async inviteMember(email: string, role: string): Promise<void> {
    await run('inviteMember', async () => {
      const r = await cloud<Row>('inviteMember', { tripId: tripId(), email: email.trim(), role: role.toLowerCase() === 'editor' ? 'editor' : 'viewer' });
      patchIds({ members: { ...getIds().members, [email]: r.memberId } });
    }, noop);
  },

  async listMyInvites(): Promise<void> {
    await run('listMyInvites', async () => { await cloud<Row[]>('listMyInvites'); }, noop, { quiet: true });
  },

  // Accepts or declines the Lisbon invitation if the account has a live one.
  async respondToInvite(accept: boolean): Promise<void> {
    await run('respondToInvite', async () => {
      const invites = await cloud<Row[]>('listMyInvites');
      const hit = need(invites.find((i) => /lisbon/i.test(i.tripTitle ?? '')), 'no live invite');
      await cloud('respondToInvite', { memberId: hit.memberId, accept });
    }, noop, { quiet: true });
  },

  async changeMemberRole(who: string, role: string): Promise<void> {
    await run('changeMemberRole', async () => {
      await cloud('changeMemberRole', { memberId: need(getIds().members[who], 'no live member'), role: role.toLowerCase() === 'editor' ? 'editor' : 'viewer' });
    }, noop);
  },

  removeMember(who: string): void {
    if (getMode() === 'mock') return;
    defer(`member:${who}`, () => { void run('removeMember', async () => { await cloud('removeMember', { memberId: need(getIds().members[who], 'no live member') }); }, noop); });
  },

  async leaveTrip(): Promise<void> {
    await run('leaveTrip', async () => { await cloud('leaveTrip', { tripId: tripId() }); }, noop, { quiet: true });
  },

  // ---------- d. Search ----------
  async getHolidayWindows(): Promise<void> {
    await run('getHolidayWindows', async () => {
      const r = await cloud<Row>('getHolidayWindows', { year: 2027, ptoCap: getState().profile.ptoCap || 2 });
      const list = (r.windows as Row[]).filter((w) => w.startDate !== '2027-11-25').slice(0, 2);
      if (!list.length) throw new Skip('no windows');
      putCache({
        windows: list.map((w) => ({
          tag: `${M.monthName(w.startDate).toUpperCase()} WINDOW`, head: `${w.daysOff} days · ${w.ptoDays} PTO`,
          sub: `${M.monthDay(w.startDate)}–${w.endDate.slice(5, 7) === w.startDate.slice(5, 7) ? Number(w.endDate.slice(8)) : M.monthDay(w.endDate)}`,
        })),
      });
    }, noop, { quiet: true });
  },

  async searchTrips(): Promise<void> {
    await run('searchTrips', async () => {
      const r = await cloud<Row>('searchTrips', { profile: toLive.profileFields() });
      const results = (r.results as Row[]).map((x) => ({ id: appId(x.destinationSlug), price: Math.round((x.estimate?.total ?? 0) / 100) })).filter((x): x is { id: string; price: number } => !!x.id && x.price > 0);
      if (!results.length) throw new Skip('no results');
      putCache({ results });
    }, noop, { quiet: true });
  },

  async saveSearchProfile(name: string): Promise<void> {
    await run('saveSearchProfile', async () => {
      const id = getIds().profiles[name];
      const r = await cloud<Row>('saveSearchProfile', { ...(id ? { id } : {}), name, ...toLive.profileFields() });
      patchIds({ profiles: { ...getIds().profiles, [name]: r.objectId } });
    }, noop);
  },

  async listSearchProfiles(): Promise<void> {
    await run('listSearchProfiles', async () => {
      const rows = (await cloud<Row[]>('listSearchProfiles')).filter((r) => r.name);
      if (!rows.length) throw new Skip('no saved searches');
      patchIds({ profiles: Object.fromEntries(rows.map((r) => [r.name, r.objectId])) });
      const names = rows.map((r) => r.name as string);
      set({ profiles: names, activeProfile: names.includes(getState().activeProfile) ? getState().activeProfile : names[0] });
    }, noop, { quiet: true });
  },

  deleteSearchProfile(name: string): void {
    void run('deleteSearchProfile', async () => {
      await cloud('deleteSearchProfile', { id: need(getIds().profiles[name], 'no live profile') });
      const { [name]: _gone, ...rest } = getIds().profiles; void _gone;
      patchIds({ profiles: rest });
    }, noop, { quiet: true });
  },

  // City -> coordinates -> airports in range. Falls back to the sample airport list.
  async findAirports(city: string, radius: number): Promise<void> {
    await run('listNearbyAirports', async () => {
      const places = await cloud<Row[]>('searchPlaces', { query: city.split(',')[0].trim() });
      const p = need(places[0], 'no such place');
      const list = await cloud<Row[]>('listNearbyAirports', { lat: p.lat, lng: p.lng, radiusMiles: Math.min(300, Math.max(10, radius)) });
      if (!list.length) throw new Skip('no airports');
      putCache({ nearby: list.map((a) => ({ code: a.iata, name: a.name, short: a.city || a.name, meta: `${a.miles} mi` })) });
    }, noop, { quiet: true });
  },

  async getVisaNote(id: string): Promise<void> {
    await run('getVisaNote', async () => {
      const r = await cloud<Row>('getVisaNote', { slug: need(slugOf(id), 'not linked') });
      if (!r.note) throw new Skip('no note');
      putCache({ visa: { [id]: r.note } });
    }, noop, { user: false, quiet: true });
  },

  // ---------- e. Plan the trip ----------
  // Returns true when the live plan replaced the itinerary. A long timeout, because the server may ask Claude to rank places.
  async generateItinerary(pace: string, interests: string[]): Promise<boolean> {
    const done = await run('generateItinerary', async () => {
      const lower = pace.toLowerCase();
      const r = await cloud<Row>('generateItinerary', { tripId: tripId(), pace: ['relaxed', 'balanced', 'packed'].includes(lower) ? lower : 'balanced', interests: interests.map((i) => i.toLowerCase().slice(0, 30)) });
      const days = M.toDays(r.items ?? [], getState().itinerary.length);
      if (!days.some((d) => d.length)) throw new Skip('empty plan');
      patchIds({ items: (r.items as Row[]).map((i) => i.objectId) });
      set({ itinerary: days, hasItinerary: true });
      return true;
    }, () => false, { timeout: 30000 });
    return !!done;
  },

  // Sends one edited day to the server. Only stops that came from the server can be moved or dropped.
  async editItinerary(before: Stop[][], after: Stop[][]): Promise<void> {
    await run('editItinerary', async () => {
      const known = new Set(getIds().items);
      const ops: Row[] = [];
      after.forEach((stops, day) => stops.forEach((s, position) => {
        const startTime = M.hhmm(s.time);
        const was = before[day]?.findIndex((b) => b.id === s.id) ?? -1;
        if (known.has(s.id)) { if (was !== position || before[day]?.[was]?.time !== s.time) ops.push({ op: 'move', itemId: s.id, dayIndex: day, position, ...(startTime ? { startTime } : {}) }); }
        else if (!before.flat().some((b) => b.id === s.id)) ops.push({ op: 'add', dayIndex: day, position, title: s.title, ...(startTime ? { startTime } : {}) });
      }));
      before.flat().filter((s) => known.has(s.id) && !after.flat().some((a) => a.id === s.id)).forEach((s) => ops.push({ op: 'drop', itemId: s.id }));
      if (!ops.length) throw new Skip('nothing to send');
      await cloud('editItinerary', { tripId: tripId(), ops: ops.slice(0, 50) });
    }, noop, { quiet: true });
  },

  async getWeather(): Promise<void> {
    await run('getWeather', async () => {
      const r = await cloud<Row>('getWeather', { tripId: tripId() });
      if (!r.available || !r.days?.length) throw new Skip('no forecast yet');
      putCache({
        weather: (r.days as Row[]).slice(0, 4).map((d) => ({
          d: M.shortDay(d.date), kind: d.rainy ? 'rain' : (d.precipProbability ?? 0) >= 30 ? 'cloud' : 'sun',
          hi: `${M.cToF(d.tempMaxC) ?? '--'}°`, lo: `${M.cToF(d.tempMinC) ?? '--'}° low`, rain: `${d.precipProbability ?? 0}% rain`, note: d.rainy ? 'Heavy rain' : '',
        })),
      });
    }, noop, { quiet: true });
  },

  // Units of this currency per US dollar, the way the sample RATES are stored.
  async getCurrencyRate(code: string): Promise<void> {
    await run('getCurrencyRate', async () => {
      const r = await cloud<Row>('getCurrencyRate', { from: code });
      if (!(r.rate > 0)) throw new Skip('no rate');
      putCache({ rates: { ...getCache().rates, [code]: 1 / r.rate } });
    }, noop, { quiet: true });
  },

  async convertAmount(amount: number, from: string): Promise<void> {
    await run('convertAmount', async () => {
      const r = await cloud<Row>('convertAmount', { amount: Math.round(amount * 100), from });
      putCache({ converted: { key: `${amount}|${from}`, usd: r.amountUsdCents / 100 } });
    }, noop, { quiet: true });
  },

  async getBudgetSummary(): Promise<void> {
    await run('getBudgetSummary', async () => {
      const r = await cloud<Row>('getBudgetSummary', { tripId: tripId() });
      const rows = ((r.expenses as Row[]) ?? []).map((e) => ({ live: e, ex: M.toExpense(e) })).filter((x) => x.ex);
      patchIds({ expenses: { ...getIds().expenses, ...Object.fromEntries(rows.map((x) => [x.ex!.id, x.ex!.id])) } });
      set({ ...(rows.length ? { expenses: rows.map((x) => x.ex as Expense) } : {}), ...(r.budgetCents ? { budget: Math.round(r.budgetCents / 100) } : {}) });
    }, noop, { quiet: true });
  },

  async addExpense(e: Expense, o?: { amount: number; currency: string }): Promise<void> {
    await run('addExpense', async () => {
      const amountCents = Math.round((o ? o.amount : e.usd) * 100);
      const currency = o?.currency ?? 'USD';
      const body = { tripId: tripId(), amountCents, currency, category: M.fromCategory(e.category), date: need(M.isoFromLabel(e.day), 'bad date'), note: e.title.slice(0, 200) };
      let r: Row;
      try { r = await cloud<Row>('addExpense', body); } catch (err) {
        // A currency with no published rate needs the rate typed in. The app has one for each.
        if (!/manualRate is required/.test((err as Error).message) || !RATES[currency]) throw err;
        r = await cloud<Row>('addExpense', { ...body, manualRate: 1 / RATES[currency] });
      }
      patchIds({ expenses: { ...getIds().expenses, [e.id]: r.expense.objectId } });
    }, noop);
  },

  async updateExpense(e: Expense, o?: { amount: number; currency: string }): Promise<void> {
    await run('updateExpense', async () => {
      const expenseId = need(getIds().expenses[e.id], 'not a live expense');
      await cloud('updateExpense', { expenseId, category: M.fromCategory(e.category), note: e.title.slice(0, 200), date: need(M.isoFromLabel(e.day), 'bad date'), amountCents: Math.round((o ? o.amount : e.usd) * 100), currency: o?.currency ?? 'USD' });
    }, noop, { quiet: true });
  },

  deleteExpense(id: string): void {
    if (getMode() === 'mock') return;
    defer(`expense:${id}`, () => { void run('deleteExpense', async () => { await cloud('deleteExpense', { expenseId: need(getIds().expenses[id], 'not a live expense') }); }, noop, { quiet: true }); });
  },

  async addPackingItem(item: PackItem): Promise<void> {
    await run('addPackingItem', async () => {
      const r = await cloud<Row>('addPackingItem', { tripId: tripId(), text: item.text.slice(0, 80), group: item.group.slice(0, 40) });
      patchIds({ packing: { ...getIds().packing, [item.id]: r.objectId } });
    }, noop, { quiet: true });
  },

  async togglePackingItem(id: string): Promise<void> {
    await run('togglePackingItem', async () => { await cloud('togglePackingItem', { itemId: need(getIds().packing[id], 'not a live item') }); }, noop, { quiet: true });
  },

  deletePackingItem(id: string): void {
    if (getMode() === 'mock') return;
    defer(`pack:${id}`, () => { void run('deletePackingItem', async () => { await cloud('deletePackingItem', { itemId: need(getIds().packing[id], 'not a live item') }); }, noop, { quiet: true }); });
  },

  // Live suggestions as { group, text }, or undefined so the screen uses its sample suggestions.
  async suggestPackingItems(): Promise<{ group: string; text: string }[] | undefined> {
    return run('suggestPackingItems', async () => {
      const r = await cloud<Row[]>('suggestPackingItems', { tripId: tripId() });
      if (!r.length) throw new Skip('no suggestions');
      return r.map((x) => ({ group: M.packGroup(x.group), text: String(x.text) }));
    }, () => undefined, { quiet: true });
  },

  // ---------- f. Notifications and favorites ----------
  async listNotifications(): Promise<void> {
    await run('listNotifications', async () => {
      const r = await cloud<Row>('listNotifications');
      const fresh = (r.items as Row[]).map((x) => M.toNotice(x)).filter((n): n is NonNullable<typeof n> => !!n);
      if (!fresh.length) throw new Skip('no live notifications');
      fresh.forEach((n) => liveNotices.add(n.id));
      set((s) => ({ notices: [...fresh, ...s.notices.filter((n) => !liveNotices.has(n.id))] }));
    }, noop, { quiet: true });
  },

  async markNotificationsRead(ids: string[]): Promise<void> {
    await run('markNotificationsRead', async () => {
      const live = ids.filter((i) => liveNotices.has(i));
      if (!live.length) throw new Skip('no live notifications');
      await cloud('markNotificationsRead', { ids: live.slice(0, 100) });
    }, noop, { quiet: true });
  },

  async toggleFavorite(id: string): Promise<void> {
    await run('toggleFavorite', async () => { await cloud('toggleFavorite', { slug: need(slugOf(id), 'not linked') }); }, noop, { quiet: true });
  },

  async listFavorites(): Promise<void> {
    await run('listFavorites', async () => {
      const slugs = await cloud<string[]>('listFavorites');
      const ids = slugs.map(appId).filter((x): x is string => !!x && DESTINATIONS.some((d) => d.id === x));
      if (!ids.length) throw new Skip('no live favorites');
      set((s) => ({ favorites: ids, favoriteDates: { ...Object.fromEntries(ids.map((i) => [i, 'Dec 9'])), ...s.favoriteDates } }));
    }, noop, { quiet: true });
  },
};
