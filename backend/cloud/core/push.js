const C = require('../generated/constants');
const db = require('./db');
const { outbound } = require('./http');

const EXPO = 'https://exp.host/--/api/v2/push';
const headers = () => ({
  'Content-Type': 'application/json',
  ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
});
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const deactivate = async (token) => {
  const row = await db.first('PushToken', { token });
  if (row) await db.save(row, { active: false });
};

// Send saved notifications. Opted-out users and users without a token keep the in app row only.
const deliver = async (notifications, fnName = 'push') => {
  if (!notifications.length) return { sent: 0, failed: 0 };
  const userIds = [...new Set(notifications.map((n) => n.get('user').id))];
  const users = await db.all(new Parse.Query(Parse.User).containedIn('objectId', userIds));
  const allowed = new Set(users.filter((u) => u.get('notificationsEnabled') !== false && !u.get('isDisabled')).map((u) => u.id));
  const tokens = await db.all(db.query('PushToken', { active: true }).containedIn('user', [...allowed].map((id) => Parse.User.createWithoutData(id))));

  const messages = [];
  for (const n of notifications) {
    const userId = n.get('user').id;
    if (!allowed.has(userId)) continue;
    for (const t of tokens.filter((x) => x.get('user').id === userId)) {
      messages.push({ n, token: t.get('token'), payload: { to: t.get('token'), title: n.get('title'), body: n.get('body'), data: n.get('data') || {} } });
    }
  }
  const results = new Map();
  for (const batch of chunks(messages, C.PUSH_BATCH_SIZE)) {
    let tickets = [];
    try {
      const res = await outbound({ service: 'expo', endpoint: 'send', fnName, url: `${EXPO}/send`, method: 'POST', headers: headers(), body: JSON.stringify(batch.map((m) => m.payload)) });
      tickets = res.data || [];
    } catch (e) {
      console.error('Push send failed:', e.message);
    }
    for (let i = 0; i < batch.length; i += 1) {
      const { n, token } = batch[i];
      const ticket = tickets[i] || { status: 'error' };
      const entry = results.get(n.id) || { n, tickets: [], error: null };
      if (ticket.status === 'ok') entry.tickets.push({ id: ticket.id, token });
      else {
        entry.error = (ticket.details && ticket.details.error) || 'SendFailed';
        if (entry.error === 'DeviceNotRegistered') await deactivate(token);
      }
      results.set(n.id, entry);
    }
  }
  let sent = 0;
  for (const { n, tickets, error } of results.values()) {
    if (tickets.length) {
      sent += 1;
      await db.save(n, { pushStatus: 'ticketed', sentAt: new Date(), expoTicketId: tickets[0].id, data: { ...n.get('data'), pushTickets: tickets } });
    } else {
      await db.save(n, { pushStatus: 'failed', errorCode: error });
    }
  }
  return { sent, failed: results.size - sent };
};

// Resolve tickets older than the minimum age.
const checkReceipts = async (fnName, now = new Date()) => {
  const cutoff = new Date(now.getTime() - C.RECEIPT_MIN_AGE_MINUTES * 60000);
  const rows = await db.query('Notification', { pushStatus: 'ticketed' }).lessThan('sentAt', cutoff).limit(500).find(db.MASTER);
  const ids = rows.flatMap((n) => ((n.get('data') || {}).pushTickets || [{ id: n.get('expoTicketId') }]).map((t) => t.id));
  const receipts = {};
  for (const batch of chunks(ids, 300)) {
    try {
      const res = await outbound({ service: 'expo', endpoint: 'getReceipts', fnName, url: `${EXPO}/getReceipts`, method: 'POST', headers: headers(), body: JSON.stringify({ ids: batch }) });
      Object.assign(receipts, res.data);
    } catch (e) {
      console.error('Receipt check failed:', e.message);
    }
  }
  let resolved = 0;
  for (const n of rows) {
    const tickets = (n.get('data') || {}).pushTickets || [{ id: n.get('expoTicketId') }];
    const found = tickets.map((t) => ({ ...t, receipt: receipts[t.id] })).filter((t) => t.receipt);
    if (!found.length) continue;
    for (const t of found) {
      if (t.receipt.details && t.receipt.details.error === 'DeviceNotRegistered' && t.token) await deactivate(t.token);
    }
    const bad = found.find((t) => t.receipt.status !== 'ok');
    await db.save(n, {
      pushStatus: found.some((t) => t.receipt.status === 'ok') ? 'delivered' : 'failed',
      receiptCheckedAt: now, errorCode: bad ? (bad.receipt.details || {}).error || 'ReceiptError' : undefined,
    });
    resolved += 1;
  }
  return { checked: rows.length, resolved };
};

module.exports = { deliver, checkReceipts, chunks };
