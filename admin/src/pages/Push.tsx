import { Send } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../data/api';
import { useDemo } from '../data/demo';
import type { Audience, PushResult } from '../data/types';
import { Banner, Button, Dialog, Head, Seg, Skeleton, StateBox, useResource } from '../components/ui';

const AUDIENCES: { id: Audience; label: string }[] = [
  { id: 'all', label: 'All users' }, { id: 'has trip', label: 'Have a trip' }, { id: 'no trip yet', label: 'No trip yet' }, { id: 'test devices', label: 'Test devices' },
];
const name = (a: Audience) => AUDIENCES.find((x) => x.id === a)!.label;
const fmt = (n: number) => n.toLocaleString('en-US');

export const Push = () => {
  const demo = useDemo();
  const nav = useNavigate();
  const counts = useResource(() => api.getAudienceCounts(), []);
  const [audience, setAudience] = useState<Audience>('has trip');
  const [title, setTitle] = useState('Memorial Day windows are open');
  const [body, setBody] = useState('Take Fri May 28 off for 4 days away. See trips that fit your budget.');
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<PushResult | null>(null);
  const [composing, setComposing] = useState(false);

  const n = counts.data?.[audience] ?? 0;
  const showError = failed || demo.forceError; // the Expo 429 variant
  const send = async () => {
    setBusy(true);
    try {
      if (demo.forceError) throw new Error('429');
      setResult(await api.sendPush({ audience, title: title.trim(), body: body.trim() }));
      setFailed(false);
    } catch { setFailed(true); }
    setBusy(false); setReview(false);
  };
  const fresh = () => { setResult(null); setTitle(''); setBody(''); setFailed(false); setComposing(true); };

  const header = <Head title="Push notifications" sub="Sends through Expo. Every send asks for confirmation and is logged." />;

  if (counts.phase === 'loading') {
    return <>{header}<div className="cols"><div><div className="skel" style={{ width: 460, height: 52, marginBottom: 16 }} /><div className="skel" style={{ width: 280, marginBottom: 32 }} /><Skeleton rows={3} cols={1} /></div><div className="skel" style={{ height: 220, borderRadius: 32 }} /></div><p className="sub" style={{ marginTop: 16 }}>Audience counts load first</p></>;
  }
  if (result) {
    return (
      <>
        <Head title="Sent" sub={`${result.when} by ${result.by}`} />
        <div className="result">
          <div className="grid">
            <div><div className="lab">Sent</div><div className="n">{fmt(result.sent)}</div><div className="sub">to Expo</div></div>
            <div><div className="lab">Delivered</div><div className="n">{fmt(result.delivered)}</div><div className="sub">{result.pct}</div></div>
            <div><div className="lab">Failed</div><div className="n">{fmt(result.failed)}</div><div className="sub">invalid or expired tokens</div></div>
          </div>
          <div className="chips"><Button onClick={() => nav(`/notifications?send=${result.id}`)}>View in history</Button><Button kind="secondary" onClick={fresh}>New message</Button></div>
        </div>
      </>
    );
  }
  if (demo.forceEmpty && !composing) {
    return <>{header}<StateBox icon={<Send size={32} strokeWidth={1.5} />} title="No messages sent yet" body="Write a title and body, pick an audience, and review before sending." action={<Button onClick={() => setComposing(true)}>Write a message</Button>} /></>;
  }

  return (
    <>
      {header}
      {showError ? <Banner tone="err" title="Send failed" body="Expo rejected the request (429, too many requests). Nothing was sent. Your message is kept." action={<Button kind="secondary" onClick={() => setReview(true)}>Retry</Button>} /> : null}
      <div className="cols">
        <div>
          <div className="field"><label>Audience</label><Seg<Audience> label="Audience" options={AUDIENCES} value={audience} onChange={setAudience} /></div>
          <p className="sub" style={{ margin: '-8px 0 24px', fontSize: 14 }}>{audience === 'test devices' ? `Test devices: ${fmt(n)} devices` : `${name(audience)}: ${fmt(n)} users with notifications on`}</p>
          <div className="field"><label htmlFor="t">Title · {title.length} of 50</label><input id="t" className="input" maxLength={50} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="field"><label htmlFor="b">Body · {body.length} of 150</label><textarea id="b" className="area" maxLength={150} value={body} onChange={(e) => setBody(e.target.value)} /></div>
          <Button disabled={!title.trim() || !body.trim()} onClick={() => setReview(true)}>Review and send</Button>
        </div>
        <div className="lock" aria-label="Lock screen preview">
          <p className="cap">Lock screen preview</p>
          <div className="note"><div className="ico" /><div style={{ flex: 1 }}><div className="t"><span>TRIPSMART</span><span>now</span></div><b>{title || 'Title'}</b><span>{body || 'Message body'}</span></div></div>
        </div>
      </div>
      {review ? (
        <Dialog title={`Send to ${fmt(n)} ${audience === 'test devices' ? 'devices' : 'users'}?`} onClose={() => setReview(false)}>
          <p style={{ marginBottom: 8 }}>Audience: {name(audience)} · notifications on</p>
          <div style={{ marginBottom: 20 }}><b>{title}</b><p style={{ color: 'var(--secondary)', marginTop: 4 }}>{body}</p></div>
          <p style={{ color: 'var(--secondary)', marginBottom: 12 }}>This can’t be unsent. Sending usually takes under 2 minutes.</p>
          <div className="row"><Button kind="secondary" onClick={() => setReview(false)}>Cancel</Button><Button loading={busy} onClick={() => void send()}>Send now</Button></div>
        </Dialog>
      ) : null}
    </>
  );
};
