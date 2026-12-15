// Push and Claude handling with the database and network replaced.
const saved = [];
const rows = {};
const obj = (id, attrs) => ({ id, get: (k) => attrs[k], attrs });
jest.mock('../cloud/core/db', () => ({
  MASTER: {},
  query: (cls) => { const q = { cls, containedIn: () => q, lessThan: () => q, limit: () => q, find: async () => rows[cls] || [], greaterThanOrEqualTo: () => q, count: async () => 0 }; return q; },
  all: async (q) => rows[q.cls] || [],
  first: async (cls, where) => (rows[cls] || []).find((r) => r.get('token') === where.token),
  save: async (o, values) => { Object.assign(o.attrs, values); saved.push(o.id); return o; },
  create: async () => {},
}));
jest.mock('../cloud/core/http', () => ({ outbound: jest.fn() }));
jest.mock('../cloud/core/settings', () => ({ getSetting: async (k) => (k === 'claudeDailyCallLimit' ? 5 : true) }));

const { outbound } = require('../cloud/core/http');
const push = require('../cloud/core/push');
const claude = require('../cloud/services/claude');

global.Parse = {
  User: { createWithoutData: (id) => ({ id }) },
  Query: class { constructor() { this.cls = '_User'; } containedIn() { return this; } },
};

beforeEach(() => {
  saved.length = 0;
  rows._User = [obj('u1', {}), obj('u2', { notificationsEnabled: false })];
  rows.PushToken = [obj('p1', { user: { id: 'u1' }, token: 'good', active: true }), obj('p2', { user: { id: 'u1' }, token: 'gone', active: true })];
});

test('tickets are stored, opted-out users are skipped, dead tokens are switched off', async () => {
  const n1 = obj('n1', { user: { id: 'u1' }, title: 't', body: 'b' });
  const n2 = obj('n2', { user: { id: 'u2' }, title: 't', body: 'b' });
  outbound.mockResolvedValueOnce({ data: [{ status: 'ok', id: 'tk1' }, { status: 'error', details: { error: 'DeviceNotRegistered' } }] });
  expect(await push.deliver([n1, n2])).toEqual({ sent: 1, failed: 0 });
  expect(n1.attrs).toMatchObject({ pushStatus: 'ticketed', expoTicketId: 'tk1' });
  expect(n2.attrs.pushStatus).toBeUndefined();
  expect(rows.PushToken[1].attrs.active).toBe(false);
});

test('receipts resolve to delivered or failed', async () => {
  const ok = obj('n1', { data: { pushTickets: [{ id: 'a', token: 'good' }] } });
  const bad = obj('n2', { data: { pushTickets: [{ id: 'b', token: 'gone' }] } });
  rows.Notification = [ok, bad];
  outbound.mockResolvedValueOnce({ data: { a: { status: 'ok' }, b: { status: 'error', details: { error: 'DeviceNotRegistered' } } } });
  expect(await push.checkReceipts('t')).toEqual({ checked: 2, resolved: 2 });
  expect(ok.attrs.pushStatus).toBe('delivered');
  expect(bad.attrs).toMatchObject({ pushStatus: 'failed', errorCode: 'DeviceNotRegistered' });
  expect(rows.PushToken[1].attrs.active).toBe(false);
});

test('batches of 100', () => expect(push.chunks([...Array(250).keys()], 100).map((c) => c.length)).toEqual([100, 100, 50]));

describe('Claude ranking', () => {
  const list = [{ title: 'A', category: 'park' }, { title: 'B', category: 'museum' }];
  beforeAll(() => { process.env.ANTHROPIC_API_KEY = 'test-only'; });
  afterAll(() => { delete process.env.ANTHROPIC_API_KEY; });

  test('orders by score and ignores unknown or repeated ids', async () => {
    const ranking = [{ id: 0, score: 10, reason: 'x' }, { id: 1, score: 90, reason: 'y' }, { id: 1, score: 5, reason: 'z' }, { id: 7, score: 99, reason: 'no' }];
    outbound.mockResolvedValueOnce({ stop_reason: 'end_turn', content: [{ type: 'thinking' }, { type: 'text', text: JSON.stringify({ ranking }) }] });
    const out = await claude.rank(list, { travelerType: 'solo' }, 't');
    expect(out.map((c) => [c.title, c.source])).toEqual([['B', 'claude'], ['A', 'claude']]);
    const sent = JSON.parse(outbound.mock.calls.at(-1)[0].body);
    expect(sent.model).toBe('claude-haiku-5-5');
  });
  test.each([
    ['a refusal', async () => ({ stop_reason: 'refusal', content: [] })],
    ['bad JSON', async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'nope' }] })],
    ['an outage', async () => { throw new Error('down'); }],
  ])('falls back on %s', async (name, reply) => {
    outbound.mockImplementationOnce(reply);
    expect(await claude.rank(list, {}, 't')).toBeNull();
  });
});
