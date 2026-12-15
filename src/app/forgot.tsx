import { router } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { api } from '../data/api';
import { useStore } from '../data/store';
import { C } from '../theme';
import { Button, Header, Input, Link, Row, Screen, Txt } from '../ui';

export default function Forgot() {
  const [email, setEmail] = useState(useStore().email);
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  const send = async () => {
    setBusy(true);
    await api.forgotPassword(email); // the screen says "check your email" either way, so nobody can probe for accounts
    setBusy(false);
    setSent(true);
    setWait(42);
  };
  return (
    <Screen header={<Header />} footer={sent
      ? <Button kind="secondary" title="Back to sign in" onPress={() => router.replace('/login')} />
      : <Button title="Send reset link" loading={busy} disabled={!/\S+@\S+\.\S+/.test(email)} onPress={send} />}>
      {sent ? (
        <>
          <MailCheck size={32} color={C.ink} strokeWidth={1.5} />
          <Txt v="large">Check your email</Txt>
          <Txt color={C.secondary}>{`We sent a reset link to ${email}. It may take a minute.`}</Txt>
          <Row><Txt v="footnote">Didn’t get it?</Txt>{wait ? <Txt v="footnote" bold>{`Resend in 0:${String(wait).padStart(2, '0')}`}</Txt> : <Link title="Resend" onPress={send} />}</Row>
        </>
      ) : (
        <>
          <Txt v="large">Reset your password</Txt>
          <Txt color={C.secondary}>Enter the email you signed up with. We’ll send a link that works for 30 minutes.</Txt>
          <Input label="Email" value={email} onChangeText={setEmail} keyboard="email-address" />
        </>
      )}
    </Screen>
  );
}
