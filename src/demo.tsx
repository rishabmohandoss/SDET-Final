// Hidden sheet (long press any screen title) that shows every wireframe state on demand.
import { api } from './data/api';
import { setMode, useMode, useSource, type Mode } from './data/api/config';
import { openDemo, reset, set, setDemo, showToast, useDemoOpen, useStore, type Force, type Role } from './data/store';
import { CASES, sendTest } from './notify';
import { Button, Chip, Chips, Label, Row, Sheet, Toggle, Txt } from './ui';

export const DemoSheet = () => {
  const open = useDemoOpen();
  const s = useStore();
  const d = s.demo;
  const mode = useMode();
  const source = useSource();
  const flag = (label: string, key: 'offline' | 'sessionExpired' | 'rateLimit' | 'strict' | 'aiFallback') => (
    <Row style={{ justifyContent: 'space-between', minHeight: 40 }}>
      <Txt>{label}</Txt>
      <Toggle on={d[key]} onPress={() => { setDemo({ [key]: !d[key] }); if (key === 'sessionExpired') openDemo(false); }} />
    </Row>
  );
  const notify = () => { sendTest(CASES[0], true); openDemo(false); };
  return (
    <Sheet open={open} onClose={() => openDemo(false)} title="Demo controls" left="Close">
      <Label>Data mode</Label>
      <Chips>{(['mock', 'hybrid', 'live'] as Mode[]).map((m) => <Chip key={m} title={m[0].toUpperCase() + m.slice(1)} on={mode === m} onPress={() => { setMode(m); if (m !== 'mock' && s.signedIn) void api.hydrate(); }} />)}</Chips>
      <Txt v="footnote">{source ? `Last call used ${source} data` : 'No calls yet'}</Txt>
      <Label>Screen state</Label>
      <Chips>{(['none', 'loading', 'empty', 'error'] as Force[]).map((f) => <Chip key={f} title={f === 'none' ? 'Normal' : f[0].toUpperCase() + f.slice(1)} on={d.force === f} onPress={() => setDemo({ force: f })} />)}</Chips>
      <Label>Your role on the trip</Label>
      <Chips>{(['Owner', 'Editor', 'Viewer', 'Pending', 'Removed'] as Role[]).map((r) => <Chip key={r} title={r === 'Removed' ? 'Access removed' : r} on={d.role === r} onPress={() => setDemo({ role: r })} />)}</Chips>
      <Label>Budget level</Label>
      <Chips>{([['seed', '28%'], ['0', '0%'], ['80', '80%'], ['over', 'Over 100%']] as const).map(([v, t]) => <Chip key={v} title={t} on={d.budgetLevel === v} onPress={() => setDemo({ budgetLevel: v })} />)}</Chips>
      {flag('Offline', 'offline')}
      {flag('Session expired', 'sessionExpired')}
      {flag('Itinerary rate limit', 'rateLimit')}
      {flag('Strict budget notice', 'strict')}
      {flag('AI ranking unavailable', 'aiFallback')}
      <Button kind="secondary" title="Simulate invite accepted" onPress={() => {
        if (!s.pending.length) return showToast('No pending invites');
        const [first, ...rest] = s.pending;
        set({ pending: rest, accepted: [...s.accepted, first] });
        showToast(`${first.name} accepted`);
      }} />
      <Button kind="secondary" title="Send test notification" onPress={notify} />
      <Button kind="danger" title="Reset demo data" onPress={() => { reset(); openDemo(false); showToast('Demo data reset'); }} />
    </Sheet>
  );
};
