import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../data/api';
import type { Stat } from '../data/types';
import { Button, Head, Skeleton, StateBox, useResource } from '../components/ui';

const Tile = ({ label, s }: { label: string; s: Stat }) => (
  <div className="stat"><div className="lab">{label}</div><div className="n">{s.total.toLocaleString('en-US')}</div><div className="d">+{s.delta.toLocaleString('en-US')} · {s.pct}% in 30 days</div></div>
);

export const Dashboard = () => {
  const stats = useResource(() => api.getDashboard(), []);
  const audit = useResource(() => api.listAudit(), []);
  const failed = stats.phase === 'error' || audit.phase === 'error';
  return (
    <>
      <Head title="Dashboard" sub={`Last 30 days, compared with the 30 days before. Updated ${stats.data?.updated ?? '9:12 AM'}.`} />
      {failed ? (
        <StateBox icon={<TriangleAlert size={32} strokeWidth={1.5} />} title="Couldn’t load the dashboard" body="The admin service didn’t respond. No changes were made."
          action={<Button onClick={() => { stats.reload(); audit.reload(); }}>Retry</Button>} />
      ) : (
        <>
          <div className="stats">
            {stats.phase === 'loading' || !stats.data
              ? [0, 1, 2].map((i) => <div className="stat" key={i}><div className="skel" style={{ width: 60, marginBottom: 20 }} /><div className="skel" style={{ width: 200, height: 48, marginBottom: 14 }} /><div className="skel" style={{ width: 140 }} /></div>)
              : <><Tile label="Users" s={stats.data.users} /><Tile label="Trips" s={stats.data.trips} /><Tile label="Notifications sent" s={stats.data.notifications} /></>}
          </div>
          <div className="sect"><h2>Recent admin actions</h2><Link className="linkbtn" to="/audit">View all</Link></div>
          {audit.phase === 'loading' || !audit.data ? <Skeleton rows={5} cols={4} /> : audit.phase === 'empty' || !audit.data.length ? (
            <StateBox plain title="No admin actions yet" body="Disabling an account, sending a push or saving a setting shows up here." />
          ) : (
            <table className="table"><thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th></tr></thead>
              <tbody>{audit.data.slice(0, 5).map((a) => <tr key={a.id}><td>{a.when}</td><td>{a.admin}</td><td>{a.action}</td><td>{a.target}</td></tr>)}</tbody></table>
          )}
        </>
      )}
    </>
  );
};
