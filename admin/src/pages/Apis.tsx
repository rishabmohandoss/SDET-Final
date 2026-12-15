import { CircleCheck, TriangleAlert } from 'lucide-react';
import { api } from '../data/api';
import { Badge, Button, Head, Skeleton, StateBox, useResource } from '../components/ui';

const FLOOR = 97;
const ms = (n: number) => `${n.toLocaleString('en-US')} ms`;

export const Apis = () => {
  const r = useResource(() => api.getMonitoring(), []);
  const m = r.data;
  const head = <Head title="API monitoring" sub={r.phase === 'loading' ? 'Loading…' : `Today since midnight ET. Updated ${m?.updated ?? '9:12 AM'}.`} />;
  if (r.phase === 'loading' || (!m && r.phase !== 'error')) return <>{head}<Skeleton rows={8} cols={4} /></>;
  if (r.phase === 'error' || !m) return <>{head}<StateBox icon={<TriangleAlert size={32} strokeWidth={1.5} />} title="Couldn’t load monitoring data" body="The metrics store didn’t respond. Last good data was from 8:55 AM." action={<Button onClick={r.reload}>Retry</Button>} /></>;
  const noFailures = r.phase === 'empty' || m.failures.length === 0;
  return (
    <>
      {head}
      <div className="two" style={{ gridTemplateColumns: '1.1fr 1fr' }}>
        <table className="table"><thead><tr><th>Service</th><th className="r">Success rate</th><th className="r">Average time</th><th className="r">Calls today</th></tr></thead>
          <tbody>{m.services.map((s) => (
            <tr key={s.name} className={s.rate < FLOOR ? 'hi' : ''}>
              <td>{s.name} {s.rate < FLOOR ? <Badge tone="err"><TriangleAlert size={12} />Below 97%</Badge> : null}</td>
              <td className="r">{s.rate === 100 ? '100%' : `${s.rate}%`}</td><td className="r">{ms(s.avgMs)}</td><td className="r">{s.calls.toLocaleString('en-US')}</td>
            </tr>))}</tbody></table>
        <div>
          <div className="lab">Claude ranking fallback rate</div>
          <div className="big">{m.fallback.rate}%</div>
          <p className="sub" style={{ fontSize: 13, paddingBottom: 28, borderBottom: '1px solid var(--hairline)' }}>{m.fallback.count} of {m.fallback.total.toLocaleString('en-US')} rankings used the interests-and-popularity fallback today.</p>
          <h2 style={{ margin: '28px 0 16px' }}>Recent failures</h2>
          {noFailures ? <StateBox icon={<CircleCheck size={32} strokeWidth={1.5} />} title="No failures in the last 24 hours" body="All 8 services answered every call." />
            : <table className="table"><thead><tr><th>Time</th><th>Service</th><th>Status</th><th className="r">Duration</th></tr></thead>
              <tbody>{m.failures.map((f, i) => <tr key={i}><td>{f.time}</td><td>{f.service}</td><td>{f.status}</td><td className="r">{ms(f.durationMs)}</td></tr>)}</tbody></table>}
        </div>
      </div>
    </>
  );
};
