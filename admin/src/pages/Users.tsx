import { Search, SearchX, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { api } from '../data/api';
import type { UserRow } from '../data/types';
import { Badge, Button, Dialog, Head, Skeleton, StateBox, toast, useResource } from '../components/ui';

export const Users = () => {
  const [q, setQ] = useState('');
  const [target, setTarget] = useState<UserRow | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const r = useResource(() => api.listUsers(''), []);
  const rows = (r.data?.users ?? []).filter((u) => !q.trim() || `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()));
  const phase = r.phase === 'ready' && !rows.length ? 'empty' : r.phase;

  const change = (u: UserRow, status: UserRow['status']) => r.data && r.setData({ ...r.data, users: r.data.users.map((x) => (x.id === u.id ? { ...x, status } : x)) });
  const confirm = async () => {
    if (!target || !reason.trim()) return;
    setBusy(true);
    try { await api.setUserDisabled(target, true, reason.trim()); change(target, 'Disabled'); toast(`${target.name}’s account is disabled`); setTarget(null); setReason(''); }
    catch { toast('Couldn’t disable the account. Nothing changed.'); }
    setBusy(false);
  };
  const enable = async (u: UserRow) => {
    try { await api.setUserDisabled(u, false, ''); change(u, 'Active'); toast(`${u.name}’s account is enabled`); }
    catch { toast('Couldn’t enable the account. Nothing changed.'); }
  };

  return (
    <>
      <Head title="Users" sub={phase === 'loading' ? 'Loading…' : `${(r.data?.total ?? 12480).toLocaleString('en-US')} accounts`}
        right={<div className="search"><Search size={20} strokeWidth={1.5} /><input className="input" aria-label="Search name or email" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>} />
      {phase === 'loading' ? <Skeleton rows={7} cols={6} />
        : phase === 'error' ? <StateBox icon={<TriangleAlert size={32} strokeWidth={1.5} />} title="Couldn’t load users" body="The user service returned 503 at 9:14 AM. No changes were made." action={<Button onClick={r.reload}>Retry</Button>} />
        : phase === 'empty' ? <StateBox icon={<SearchX size={32} strokeWidth={1.5} />} title={`No users match “${q}”`} body="Check the spelling or search by full email." action={<Button kind="secondary" onClick={() => setQ('')}>Clear search</Button>} />
        : (
          <table className="table"><thead><tr><th>Name</th><th>Email</th><th>Joined</th><th className="r">Trips</th><th>Status</th><th /></tr></thead>
            <tbody>{rows.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td><td>{u.email}</td><td>{u.joined}</td><td className="r">{u.trips}</td>
                <td>{u.status === 'Disabled' ? <Badge tone="err">Disabled</Badge> : <Badge>Active</Badge>}</td>
                <td className="r">{u.status === 'Disabled'
                  ? <button className="act en" aria-label={`Enable ${u.name}`} onClick={() => void enable(u)}>Enable</button>
                  : <button className="act dis" aria-label={`Disable ${u.name}`} onClick={() => { setTarget(u); setReason(''); }}>Disable</button>}</td>
              </tr>))}</tbody></table>
        )}
      {target ? (
        <Dialog title={`Disable ${target.name}’s account?`} onClose={() => setTarget(null)}>
          <p>{target.email} will be signed out on all devices and can’t sign in. Trips they own stay visible to members as read only.</p>
          <div className="field"><label htmlFor="reason">Reason (required, saved to the audit log)</label>
            <input id="reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Sent 140 trip invitations to unknown emails in 1 hour" maxLength={200} /></div>
          <div className="row"><Button kind="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button kind="danger" loading={busy} disabled={!reason.trim()} onClick={() => void confirm()}>Disable account</Button></div>
        </Dialog>
      ) : null}
    </>
  );
};
