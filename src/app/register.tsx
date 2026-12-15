import { router } from 'expo-router';
import { Check, Circle, Eye } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { api } from '../data/api';
import { C } from '../theme';
import { Button, Header, Input, Row, Screen, Txt } from '../ui';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    const ok = await api.register(name, email, password);
    setBusy(false);
    if (ok) router.replace('/setup');
  };
  const rules: [string, boolean][] = [['At least 10 characters', password.length >= 10], ['One letter', /[a-z]/i.test(password)], ['One number', /\d/.test(password)]];
  const ready = name.trim().length > 0 && /\S+@\S+\.\S+/.test(email) && rules.every(([, ok]) => ok);
  return (
    <Screen header={<Header />} footer={<>
      <Button title="Create account" disabled={!ready} loading={busy} onPress={create} />
      <Txt v="footnote">Create account turns on once all three password rules are met.</Txt>
    </>}>
      <Txt v="large">Create your account</Txt>
      <Txt color={C.secondary}>Takes a minute. Then we set up your work week.</Txt>
      <Input label="Display name" value={name} onChangeText={setName} placeholder="Alex" />
      <Input label="Email" value={email} onChangeText={setEmail} placeholder="alex.rivera@gmail.com" keyboard="email-address" />
      <Input label="Password" value={password} onChangeText={setPassword} secure={!show}
        right={<Pressable accessibilityLabel="Show password" onPress={() => setShow(!show)} hitSlop={12}><Eye size={20} color={C.ink} /></Pressable>} />
      {rules.map(([label, ok]) => (
        <Row key={label}>{ok ? <Check size={16} color={C.ink} /> : <Circle size={16} color={C.secondary} />}<Txt v="footnote" color={ok ? C.ink : C.secondary}>{ok ? label : `${label} · not yet`}</Txt></Row>
      ))}
    </Screen>
  );
}
