import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
import { api } from './data/api';
import type { Session } from './data/types';

type Denied = { email: string } | null;
type Ctx = { session: Session | null; denied: Denied; signIn: (e: string, p: string) => Promise<'ok' | 'error' | 'denied'>; signOut: () => Promise<void> };
const KEY = 'tsa:session:v1';
const AuthCtx = createContext<Ctx>(null as never);
export const useAuth = () => useContext(AuthCtx);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(() => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } });
  const [denied, setDenied] = useState<Denied>(null);

  const signIn = useCallback<Ctx['signIn']>(async (email, password) => {
    const r = await api.signIn(email, password);
    if (r.kind === 'ok') { localStorage.setItem(KEY, JSON.stringify(r.session)); setSession(r.session); setDenied(null); return 'ok'; }
    if (r.kind === 'not-authorized') { setDenied({ email: r.email }); return 'denied'; }
    return 'error';
  }, []);
  const signOut = useCallback(async () => {
    await api.signOut().catch(() => undefined);
    localStorage.removeItem(KEY); setSession(null); setDenied(null);
  }, []);
  return <AuthCtx.Provider value={{ session, denied, signIn, signOut }}>{children}</AuthCtx.Provider>;
};
