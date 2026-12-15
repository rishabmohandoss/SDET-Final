import { Check, TriangleAlert, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useDemo } from '../data/demo';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export const Button = ({ kind, loading, full, children, ...p }: { kind?: 'secondary' | 'danger'; loading?: boolean; full?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button {...p} disabled={p.disabled || loading} className={cx('btn', kind, full && 'full')}>{loading ? <span className="spin" aria-label="Working" /> : null}{children}</button>
);

export const Badge = ({ tone, children }: { tone?: 'ink' | 'gold' | 'err'; children: ReactNode }) => <span className={cx('badge', tone)}>{children}</span>;
export const StatusBadge = ({ status }: { status: string }) =>
  status === 'Delivered' ? <Badge tone="gold"><Check size={12} />Delivered</Badge>
    : status === 'Failed' ? <Badge tone="err"><TriangleAlert size={12} />Failed</Badge>
    : <Badge>{status}</Badge>;

export const Seg = <T extends string>({ options, value, onChange, label }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) => (
  <div className="seg" role="radiogroup" aria-label={label}>
    {options.map((o) => <button key={o.id} role="radio" aria-checked={o.id === value} className={cx(o.id === value && 'on')} onClick={() => onChange(o.id)}>{o.label}</button>)}
  </div>
);
export const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button className={cx('chip', on && 'on')} aria-pressed={on} onClick={onClick}>{on ? <Check size={14} /> : null}{children}</button>
);
export const Switch = ({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) => (
  <button role="switch" aria-checked={on} aria-label={label} className={cx('switch', on && 'on')} onClick={onChange} />
);

export const Head = ({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) => (
  <div className="head"><div><h1>{title}</h1>{sub ? <p className="sub">{sub}</p> : null}</div>{right}</div>
);

export const Skeleton = ({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) => (
  <table className="table" aria-busy="true" aria-label="Loading"><tbody>
    {Array.from({ length: rows }, (_, r) => <tr key={r}>{Array.from({ length: cols }, (_, c) => <td key={c}><div className="skel" style={{ width: `${55 + ((r * 7 + c * 13) % 40)}%` }} /></td>)}</tr>)}
  </tbody></table>
);

export const StateBox = ({ icon, title, body, action, plain }: { icon?: ReactNode; title: string; body: string; action?: ReactNode; plain?: boolean }) => (
  <div className={cx('state', plain && 'plain')} role="status">{icon}<h2>{title}</h2><p>{body}</p>{action}</div>
);

export const Banner = ({ title, body, action, tone }: { title: string; body: string; action?: ReactNode; tone?: 'err' }) => (
  <div className={cx('banner', tone)} role="alert"><TriangleAlert size={22} color={tone ? 'var(--error)' : 'var(--goldText)'} /><div className="grow"><b>{title}</b>{body}</div>{action}</div>
);

export const Dialog = ({ title, children, onClose, labelledBy = 'dlg-title' }: { title: string; children: ReactNode; onClose: () => void; labelledBy?: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input,textarea,button')?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); prev?.focus(); };
  }, [onClose]);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}><h3 id={labelledBy}>{title}</h3>{children}</div>
    </div>
  );
};

export const CloseButton = ({ onClick }: { onClick: () => void }) => <button className="xbtn" aria-label="Close panel" onClick={onClick}><X size={20} strokeWidth={1.5} /></button>;

// Small shared toast.
let message = '';
const subs = new Set<() => void>();
export const toast = (m: string) => { message = m; subs.forEach((s) => s()); setTimeout(() => { if (message === m) { message = ''; subs.forEach((s) => s()); } }, 2600); };
export const Toaster = () => {
  const m = useSyncExternalStore((l) => { subs.add(l); return () => { subs.delete(l); }; }, () => message);
  return m ? <div className="toast" role="status"><Check size={16} />{m}</div> : null;
};

// Loads data for one table. The Demo controls can force this table into loading, error or empty.
export type Phase = 'loading' | 'error' | 'empty' | 'ready';
export function useResource<T>(fetcher: () => Promise<T>, deps: unknown[], isEmpty?: (d: T) => boolean) {
  const demo = useDemo();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true); setFailed(false);
    fetcher().then((d) => { if (alive) { setData(d); setLoading(false); } }, () => { if (alive) { setFailed(true); setLoading(false); } });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const phase: Phase = demo.forceLoading || loading ? 'loading' : demo.forceError || failed ? 'error' : demo.forceEmpty || (data !== null && isEmpty?.(data)) ? 'empty' : 'ready';
  return { data, setData, phase, reload: () => setTick((t) => t + 1) };
}
