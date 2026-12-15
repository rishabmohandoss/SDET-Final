import { TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../data/api';
import { useDemo } from '../data/demo';
import { NOW_LABEL } from '../data/clock';
import { SETTING_META } from '../data/mock/mockApi';
import type { ChangeLogRow, Settings } from '../data/types';
import { Button, Dialog, Head, Skeleton, StateBox, Switch, cx, toast, useResource } from '../components/ui';

type Key = keyof Settings;
const num = (v: number) => v.toLocaleString('en-US');
const show = (k: Key, v: Settings[Key]) => (SETTING_META[k].fmt as (x: unknown) => string)(v);
const display = (k: Key, v: Settings[Key]) => (k === 'claudeDaily' || k === 'claudeMonthly' ? `${num(v as number)} calls` : show(k, v));

const GROUPS: { title: string; keys: Key[] }[][] = [
  [{ title: 'Search defaults', keys: ['radius', 'options'] }, { title: 'Score weights', keys: ['wPto', 'wBudget', 'wInterest', 'wTravel'] }],
  [{ title: 'Price estimates', keys: ['buffer', 'ground'] }, { title: 'Rate limits', keys: ['itinLimit', 'claudeDaily', 'claudeMonthly'] }, { title: 'Features', keys: ['windowSuggestions'] }],
];
const WEIGHTS: Key[] = ['wPto', 'wBudget', 'wInterest', 'wTravel'];

export const SettingsPage = () => {
  const demo = useDemo();
  const r = useResource(() => api.getSettings(), []);
  const [saved, setSaved] = useState<Settings | null>(null);
  const [draft, setDraft] = useState<Settings | null>(null);
  const [log, setLog] = useState<ChangeLogRow[]>([]);
  const [editing, setEditing] = useState<Key | null>(null);
  const [text, setText] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!r.data) return;
    setSaved(r.data.saved); setDraft({ ...r.data.saved, ...r.data.draft }); setLog(r.data.log);
  }, [r.data]);

  const heading = <Head title="Application settings" sub="Every change asks for confirmation and is recorded." />;
  if (r.phase === 'error') {
    return <>{heading}<StateBox icon={<TriangleAlert size={32} strokeWidth={1.5} />} title="Couldn’t load settings" body="The settings service didn’t respond. No changes were made." action={<Button onClick={r.reload}>Retry</Button>} /></>;
  }
  if (r.phase === 'loading' || !saved || !draft) return <>{heading}<Skeleton rows={8} cols={2} /></>;

  const changed = (Object.keys(draft) as Key[]).filter((k) => draft[k] !== saved[k]);
  const sum = Math.round(WEIGHTS.reduce((t, k) => t + (draft[k] as number), 0) * 100) / 100;
  const weightsOk = sum === 1;

  const startEdit = (k: Key) => { setEditing(k); setText(String(draft[k])); };
  const commit = () => {
    if (!editing) return;
    const k = editing;
    const cur = draft[k];
    let next: Settings[Key] = cur;
    if (typeof cur === 'number') { const n = Number(text.replace(/,/g, '')); if (Number.isFinite(n) && n >= 0) next = WEIGHTS.includes(k) ? Math.min(1, Math.round(n * 100) / 100) : n; }
    else if (typeof cur === 'string' && text.trim()) next = text.trim();
    setDraft({ ...draft, [k]: next });
    setEditing(null);
  };

  const save = async () => {
    setBusy(true);
    const changes = Object.fromEntries(changed.map((k) => [k, draft[k]])) as Partial<Settings>;
    try {
      const res = await api.updateSettings(changes);
      const entries = changed.map((k): ChangeLogRow => ({ id: `n${Date.now()}${k}`, when: NOW_LABEL, admin: 'Dana Whitfield', text: `${SETTING_META[k].logLabel} ${show(k, saved[k])} → ${show(k, draft[k])}` }));
      setSaved({ ...saved, ...res.saved, ...changes }); setDraft({ ...saved, ...res.saved, ...changes });
      setLog([...entries, ...log]);
      toast(changed.length === 1 ? 'Setting saved and added to the change log' : `${changed.length} settings saved and added to the change log`);
    } catch { toast('Couldn’t save. Nothing changed.'); }
    setBusy(false); setConfirm(false);
  };

  const row = (k: Key) => {
    const m = SETTING_META[k];
    const isChanged = draft[k] !== saved[k];
    return (
      <div key={k} className={cx('srow', isChanged && 'chg')}>
        <div>
          <span>{m.label}</span>
          {isChanged ? <small>Changed from {k === 'claudeDaily' || k === 'claudeMonthly' ? num(saved[k] as number) : show(k, saved[k])} · unsaved</small> : null}
          {k === 'wTravel' ? <small className={weightsOk ? '' : 'bad'}>{weightsOk ? 'Weights sum to 1.00' : `Weights sum to ${sum.toFixed(2)}. They must add up to 1.00.`}</small> : null}
        </div>
        {k === 'windowSuggestions'
          ? <Switch label="Window suggestions" on={draft[k]} onChange={() => setDraft({ ...draft, windowSuggestions: !draft.windowSuggestions })} />
          : editing === k
            ? <input className="val-in" autoFocus onFocus={(e) => e.target.select()} inputMode={typeof draft[k] === 'number' ? 'decimal' : 'text'} aria-label={m.label} value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(null); }} />
            : <button className="val" aria-label={`${m.label}: ${display(k, draft[k])}. Edit`} onClick={() => startEdit(k)}>{display(k, draft[k])}</button>}
      </div>
    );
  };

  const n = changed.length;
  return (
    <>
      <Head title="Application settings" sub="Every change asks for confirmation and is recorded."
        right={<Button disabled={!n || !weightsOk} onClick={() => setConfirm(true)}>{n ? `Save ${n} change${n > 1 ? 's' : ''}` : 'No changes'}</Button>} />
      <div className="set3">
        {GROUPS.map((col, i) => <div key={i} className="grp">{col.map((g) => <div key={g.title}><h3>{g.title}</h3>{g.keys.map(row)}</div>)}</div>)}
        <div className="grp">
          <h3 style={{ marginTop: 0 }}>Change log</h3>
          {demo.forceEmpty || !log.length ? <p className="sub" style={{ marginTop: 12 }}>No changes recorded yet.</p>
            : log.map((l) => <div key={l.id} className="log"><small>{l.when} · {l.admin}</small>{l.text}</div>)}
        </div>
      </div>
      {confirm ? (
        <Dialog title={`Save ${n} change${n > 1 ? 's' : ''}?`} onClose={() => setConfirm(false)}>
          <div className="changes">{changed.map((k) => (
            <div key={k}><span>{SETTING_META[k].label}</span><b>{k === 'claudeDaily' || k === 'claudeMonthly' ? num(saved[k] as number) : show(k, saved[k])} → {display(k, draft[k])}</b></div>))}</div>
          <p>Applies to new requests right away. Recorded in the change log under your name.</p>
          <div className="row" style={{ marginTop: 20 }}><Button kind="secondary" onClick={() => setConfirm(false)}>Cancel</Button><Button loading={busy} onClick={() => void save()}>{n > 1 ? 'Save changes' : 'Save change'}</Button></div>
        </Dialog>
      ) : null}
    </>
  );
};
