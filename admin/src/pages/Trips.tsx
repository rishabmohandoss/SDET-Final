import { Search, SearchX, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { api } from '../data/api';
import { Button, Head, Skeleton, StateBox, useResource } from '../components/ui';

export const Trips = () => {
  const [q, setQ] = useState('');
  const r = useResource(() => api.listTrips(''), []);
  const rows = (r.data?.trips ?? []).filter((t) => !q.trim() || `${t.owner} ${t.destination}`.toLowerCase().includes(q.trim().toLowerCase()));
  const phase = r.phase === 'ready' && !rows.length ? 'empty' : r.phase;
  return (
    <>
      <Head title="Trips" sub={`${(r.data?.total ?? 3912).toLocaleString('en-US')} trips · metadata only. Itineraries and expenses are never shown here.`}
        right={<div className="search"><Search size={20} strokeWidth={1.5} /><input className="input" aria-label="Search owner or destination" placeholder="Search owner or destination" value={q} onChange={(e) => setQ(e.target.value)} /></div>} />
      {phase === 'loading' ? <Skeleton rows={6} cols={5} />
        : phase === 'error' ? <StateBox icon={<TriangleAlert size={32} strokeWidth={1.5} />} title="Couldn’t load trips" body="The trip service didn’t respond. No changes were made." action={<Button onClick={r.reload}>Retry</Button>} />
        : phase === 'empty' ? <StateBox icon={<SearchX size={32} strokeWidth={1.5} />} title={q ? `No trips match “${q}”` : 'No trips yet'} body="Check the spelling or search by owner or destination." action={q ? <Button kind="secondary" onClick={() => setQ('')}>Clear search</Button> : undefined} />
        : (
          <table className="table"><thead><tr><th>Owner</th><th>Destination</th><th>Dates</th><th className="r">Members</th><th>Created</th></tr></thead>
            <tbody>{rows.map((t) => <tr key={t.id}><td>{t.owner}</td><td>{t.destination}</td><td>{t.dates}</td><td className="r">{t.members}</td><td>{t.created}</td></tr>)}</tbody></table>
        )}
    </>
  );
};
