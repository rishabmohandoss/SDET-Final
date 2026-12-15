import { useEffect } from 'react';
import { resetMock } from '../data/api';
import { getDemo, setDemo, useDemo } from '../data/demo';
import { hasKeys } from '../data/live/liveApi';
import type { Mode } from '../data/types';
import { Button, Seg, Switch, toast } from './ui';

export const DemoPanel = () => {
  const d = useDemo();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
      if (e.shiftKey && e.key.toLowerCase() === 'd') setDemo({ open: !getDemo().open });
      if (e.key === 'Escape') setDemo({ open: false });
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  if (!d.open) return null;
  const row = (label: string, k: 'forceLoading' | 'forceError' | 'forceEmpty') => (
    <div className="trow"><span>{label}</span><Switch label={label} on={d[k]} onChange={() => setDemo({ [k]: !d[k] })} /></div>
  );
  return (
    <aside className="demo" aria-label="Demo controls">
      <h3>Demo controls</h3>
      <p className="sub">Shift+D to close. Forced states apply to the table on the current screen.</p>
      <Seg<Mode> label="Data mode" value={d.mode} onChange={(mode) => setDemo({ mode })} options={[{ id: 'mock', label: 'Mock' }, { id: 'hybrid', label: 'Hybrid' }, { id: 'live', label: 'Live' }]} />
      {d.mode !== 'mock' && !hasKeys ? <p className="sub" style={{ marginTop: -4 }}>No Parse keys in .env, so {d.mode === 'live' ? 'live calls will fail' : 'hybrid uses mock data'}.</p> : null}
      {row('Force loading', 'forceLoading')}
      {row('Force error', 'forceError')}
      {row('Force empty', 'forceEmpty')}
      <div className="trow"><span>Reset demo data</span>
        <Button kind="secondary" onClick={() => { resetMock(); setDemo({ forceLoading: false, forceError: false, forceEmpty: false, open: false }); toast('Demo data reset'); setTimeout(() => window.location.reload(), 500); }}>Reset</Button></div>
    </aside>
  );
};
