// Turns backend shapes into the shapes the screens already use. Every mapper is defensive:
// a missing field returns undefined so the caller keeps the sample value.
import { ATTRACTIONS, type Expense, type Notice, type Stop } from '../seed';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const parts = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return { y, m, d, dow: DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] };
};
export const dayLabel = (iso: string) => { const p = parts(iso); return `${p.dow} ${MON[p.m - 1]} ${p.d}`; };
export const shortDay = (iso: string) => { const p = parts(iso); return `${p.dow} ${p.d}`; };
export const upperDay = (iso: string) => dayLabel(iso).toUpperCase();
export const monthDay = (iso: string) => { const p = parts(iso); return `${MON[p.m - 1]} ${p.d}`; };
export const monthName = (iso: string) => MON[parts(iso).m - 1];
// 'Thu Nov 25' -> '2027-11-25'. The sample trip is in 2027.
export const isoFromLabel = (label: string, year = 2027) => {
  const m = /([A-Za-z]{3}) (\d{1,2})$/.exec(label.trim());
  const i = m ? MON.indexOf(m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()) : -1;
  return m && i >= 0 ? `${year}-${String(i + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}` : undefined;
};
export const clock = (hhmm?: string) => {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm ?? '');
  if (!m) return undefined;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
};
export const hhmm = (time: string) => {
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(time.trim());
  if (!m) return undefined;
  const h = (Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${m[2]}`;
};
const duration = (min?: number) => (min ? (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60}` : ''}`) : undefined);

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const idOf = (r: Row) => (r.objectId ?? r.id) as string | undefined;

export const toStop = (r: Row): Stop | undefined => {
  const id = idOf(r);
  if (!id || !r.title || r.status === 'dropped') return undefined;
  const cost = Number(r.costCents) || 0;
  const hit = ATTRACTIONS.find((a) => r.title.toLowerCase().includes(a.name.toLowerCase().split(' ')[0]));
  return {
    id, time: clock(r.startTime) ?? '9:00 AM', title: r.title,
    meta: [duration(r.durationMin), r.indoor ? 'Indoor' : 'Outdoor'].filter(Boolean).join(' · '),
    price: cost ? `$${Math.round(cost / 100)}` : 'Free', estimate: cost > 0 || undefined, ref: hit?.id ?? '',
  };
};

export const toDays = (items: Row[], days: number): Stop[][] => {
  const out: Stop[][] = Array.from({ length: Math.max(days, 1) }, () => []);
  [...items].sort((a, b) => (a.dayIndex - b.dayIndex) || (a.position - b.position)).forEach((r) => {
    const s = toStop(r);
    if (s && out[r.dayIndex]) out[r.dayIndex].push(s);
  });
  return out;
};

const CATEGORY: Record<string, string> = { flights: 'Flights', stay: 'Stay', transport: 'Local transport', food: 'Food', activities: 'Activities', other: 'Other' };
export const toCategory = (c?: string) => CATEGORY[c ?? ''] ?? 'Other';
export const fromCategory = (c: string) => Object.keys(CATEGORY).find((k) => CATEGORY[k] === c) ?? 'other';

export const toExpense = (r: Row): Expense | undefined => {
  const id = idOf(r);
  if (!id || !(r.amountUsdCents >= 0)) return undefined;
  const original = r.currency && r.currency !== 'USD' ? `${(r.amountCents / 100).toLocaleString('en-US')} ${r.currency}` : undefined;
  return {
    id, title: r.note || toCategory(r.category), usd: Math.round(r.amountUsdCents / 100), category: toCategory(r.category),
    by: 'Alex', day: r.date ? upperDay(r.date) : 'THU NOV 25', ...(original ? { original } : {}),
  };
};

const ICON: Record<string, [string, string | undefined]> = {
  trip_invite: ['invite', '/notifications'], budget_80: ['wallet', '/budget'], weather_alert: ['rain', '/weather'],
  trip_reminder: ['bell', '/packing'], admin_broadcast: ['bell', undefined],
};
export const toNotice = (r: Row, now = new Date()): Notice | undefined => {
  const id = idOf(r);
  if (!id || !r.title) return undefined;
  const at = new Date(r.createdAt ?? now);
  const today = at.toDateString() === now.toDateString();
  const [icon, go] = ICON[r.type] ?? ['bell', undefined];
  return {
    id, title: r.title, body: r.body ?? '', unread: !r.readAt, today, icon, go,
    time: today ? at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : `${MON[at.getMonth()]} ${at.getDate()}`,
    ...(r.type === 'trip_invite' ? { invite: true } : {}),
  };
};

export const cToF = (c?: number) => (typeof c === 'number' ? Math.round((c * 9) / 5 + 32) : undefined);

// The packing screen only lists these groups.
const GROUPS = ['Documents', 'Clothes', 'Toiletries', 'Electronics', 'Other'];
export const packGroup = (g?: string) => (g === 'Clothing' ? 'Clothes' : GROUPS.includes(g ?? '') ? (g as string) : 'Other');
