import { Search, SearchX, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../data/api';
import type { NoteRow, NoteStatus, NoteType } from '../data/types';
import { Button, Chip, CloseButton, Head, Skeleton, StateBox, StatusBadge, cx, useResource } from '../components/ui';

const TYPES: (NoteType | 'All')[] = ['All', 'Itinerary ready', 'Invitation', 'Budget', 'Rain alert', 'Reminder'];
const STATUSES: (NoteStatus | 'All')[] = ['All', 'Sent', 'Delivered', 'Failed'];

export const History = () => {
  const [params, setParams] = useSearchParams();
  const sendId = params.get('send') ?? undefined;
  const [type, setType] = useState<NoteType | 'All'>('All');
  const [status, setStatus] = useState<NoteStatus | 'All'>('All');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<NoteRow | null>(null);
  const r = useResource(() => api.listHistory({ sendId }), [sendId], (d) => d.length === 0);
  const rows = (r.data ?? []).filter((n) => (type === 'All' || n.type === type) && (status === 'All' || n.status === status)
    && (!search.trim() || `${n.recipient} ${n.dedupe}`.toLowerCase().includes(search.trim().toLowerCase())));
  const types = [...TYPES, ...((r.data ?? []).some((n) => n.type === 'Broadcast') ? (['Broadcast'] as const) : [])];
  const phase = r.phase === 'ready' && !rows.length ? 'empty' : r.phase;
  const clear = () => { setType('All'); setStatus('All'); setSearch(''); setParams({}); };
  const why = [type !== 'All' && `type ${type}`, status !== 'All' && `status ${status}`].filter(Boolean).join(' and ');
  const detail = open && (
    <aside className="detail" aria-label="Notification detail">
      <div className="top2"><h3>{open.type} · {open.status}</h3><CloseButton onClick={() => setOpen(null)} /></div>
      <p className="sub" style={{ margin: '2px 0 16px' }}>{open.trip} · {open.recipient}</p>
      <p style={{ lineHeight: 1.4 }}>{open.fullMessage ?? open.message}</p>
      <div className="kv">
        <div><span>Dedupe key</span><small>{open.dedupe}</small></div>
        <div><span>Expo ticket</span><small>{open.ticket ?? '—'}</small></div>
        <div><span>Error</span><small>{open.error ?? '—'}</small></div>
        <div><span>Attempts</span><small>1 of 1</small></div>
      </div>
      <p className="sub">{open.note ?? (open.status === 'Delivered' ? 'Delivered to the device.' : 'Accepted by Expo. Waiting for the delivery receipt.')}</p>
    </aside>
  );

  return (
    <>
      <Head title="Notification history" sub={phase === 'loading' ? 'Loading…' : '48,207 in 30 days'}
        right={<div className="search"><Search size={20} strokeWidth={1.5} /><input className="input" aria-label="Search recipient or key" placeholder="Search recipient or key" value={search} onChange={(e) => setSearch(e.target.value)} /></div>} />
      {phase !== 'loading' ? (
        <div className="chips" style={{ gap: 24, marginBottom: 24 }}>
          <div className="chips"><span className="lab">Type</span>{types.map((t) => <Chip key={t} on={type === t} onClick={() => setType(t as NoteType | 'All')}>{t}</Chip>)}</div>
          <div className="chips"><span className="lab">Status</span>{STATUSES.map((s) => <Chip key={s} on={status === s} onClick={() => setStatus(s)}>{s}</Chip>)}</div>
        </div>
      ) : null}
      {sendId ? <p className="sub" style={{ marginBottom: 16, fontSize: 14 }}>Showing the notification from this send. <button className="linkbtn" onClick={clear}>Show all</button></p> : null}
      {phase === 'loading' ? <Skeleton rows={6} cols={6} />
        : phase === 'error' ? <StateBox icon={<TriangleAlert size={32} strokeWidth={1.5} />} title="Couldn’t load history" body="The log query timed out after 30 s. Try a narrower date range." action={<Button onClick={r.reload}>Retry</Button>} />
        : phase === 'empty' ? <StateBox icon={<SearchX size={32} strokeWidth={1.5} />} title="No notifications match" body={`Nothing with ${why || (search ? `“${search}”` : 'these filters')} in 30 days.`} action={<Button kind="secondary" onClick={clear}>Clear filters</Button>} />
        : (
          <div className={cx('hist', open && 'open')}>
            <table className="table"><thead><tr><th>Time</th><th>Type</th><th>Recipient</th><th>Message</th><th>Status</th>{open ? null : <th>Dedupe key</th>}</tr></thead>
              <tbody>{rows.map((n) => (
                <tr key={n.id} className={cx('click', open?.id === n.id && 'hi')} tabIndex={0} onClick={() => setOpen(n)} onKeyDown={(e) => e.key === 'Enter' && setOpen(n)}>
                  <td>{n.time}</td><td>{n.type}</td><td>{n.recipient}</td><td>{n.message}</td><td><StatusBadge status={n.status} /></td>{open ? null : <td style={{ color: 'var(--secondary)', fontSize: 13 }}>{n.dedupe}</td>}
                </tr>))}</tbody></table>
            {detail}
          </div>
        )}
    </>
  );
};
