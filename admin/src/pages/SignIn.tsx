import { Eye, EyeOff } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Banner, Button } from '../components/ui';

export const SignIn = () => {
  const { session, denied, signIn, signOut } = useAuth();
  const [email, setEmail] = useState('dana.whitfield@tripsmart.app');
  const [password, setPassword] = useState('demo-pass-12');
  const [show, setShow] = useState(false);
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setBad(false);
    const r = await signIn(email, password);
    setBusy(false);
    if (r === 'error') { setBad(true); setPassword(''); } // fields keep the email; the password clears
  };

  return (
    <div className="signin">
      <header className="top">TripSmart<span>Admin</span></header>
      <div className="center">
        {denied ? (
          <div className="form">
            <h1>Not authorized</h1>
            <p className="sub" style={{ fontSize: 15, lineHeight: 1.5 }}>You’re signed in as {denied.email}, which doesn’t have the admin role. Ask an existing admin to grant access.</p>
            <Button kind="secondary" full onClick={() => void signOut()}>Sign out and use another account</Button>
          </div>
        ) : (
          <form className="form" onSubmit={submit} noValidate>
            <h1>Admin sign in</h1>
            <p className="sub">For TripSmart staff with the admin role. Every sign-in is logged.</p>
            {bad ? <Banner tone="err" title="Email or password is incorrect" body="Check both and try again. After 5 tries the account locks for 15 minutes." /> : null}
            <div className="field"><label htmlFor="email">Work email</label>
              <input id="email" className={bad ? 'input bad' : 'input'} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="field" style={{ position: 'relative' }}><label htmlFor="pw">Password</label>
              <input id="pw" className={bad ? 'input bad' : 'input'} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="eye" style={{ top: 26 }} aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <EyeOff size={20} strokeWidth={1.5} /> : <Eye size={20} strokeWidth={1.5} />}</button></div>
            <Button type="submit" full loading={busy} style={{ height: 52 }}>Sign in</Button>
          </form>
        )}
      </div>
    </div>
  );
};
