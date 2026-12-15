import { TriangleAlert } from 'lucide-react';
import { api } from '../data/api';
import { Button, Head, Skeleton, StateBox, useResource } from '../components/ui';

export const Audit = () => {
  const r = useResource(() => api.listAudit(), [], (d) => d.length === 0);
  return (
    <>
      <Head title="Audit log" sub="Every admin action is recorded here, newest first." />
      {r.phase === 'loading' ? <Skeleton rows={7} cols={4} />
        : r.phase === 'error' ? <StateBox icon={<TriangleAlert size={32} strokeWidth={1.5} />} title="Couldn’t load the audit log" body="The admin service didn’t respond. No changes were made." action={<Button onClick={r.reload}>Retry</Button>} />
        : r.phase === 'empty' || !r.data ? <StateBox title="No admin actions yet" body="Disabling an account, sending a push or saving a setting shows up here." />
        : <table className="table"><thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th></tr></thead>
          <tbody>{r.data.map((a) => <tr key={a.id}><td>{a.when}</td><td>{a.admin}</td><td>{a.action}</td><td>{a.target}</td></tr>)}</tbody></table>}
    </>
  );
};
