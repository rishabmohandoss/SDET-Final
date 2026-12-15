import { router } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../data/api';
import { useStore } from '../data/store';
import { C } from '../theme';
import { Banner, Button, Input, Link, Photo, Row, Txt } from '../ui';

export default function Login() {
  const insets = useSafeAreaInsets();
  const saved = useStore();
  const [email, setEmail] = useState(saved.email);
  const [password, setPassword] = useState('demo1234');
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const signIn = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await api.signIn(email, password);
    setBusy(false);
    if (ok) router.replace('/home');
    else if (ok === false) setError(true);
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#fff' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <Photo wiki="Zion_National_Park" scrim style={{ height: error ? 260 : 320 }}>
          <Pressable style={{ flex: 1, justifyContent: 'flex-end', padding: 24, paddingBottom: 44 }} onLongPress={() => { setEmail('alex.rivera@gmail.com'); setPassword('demo1234'); setError(false); }}>
            <Txt v="headline" color="#fff">TripSmart</Txt>
            <Txt v="large" color="#fff">Welcome back</Txt>
          </Pressable>
        </Photo>
        <View style={{ flex: 1, marginTop: -20, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: '#fff', padding: 24, paddingBottom: insets.bottom + 12, gap: 16 }}>
          {error ? <Banner title="Email or password is incorrect" body="Check both and try again, or reset your password." /> : null}
          <Input label="Email" value={email} keyboard="email-address" onChangeText={(v) => { setEmail(v); setError(false); }} error={error ? 'Check your email' : undefined} />
          <Input label="Password" value={password} secure={!show} onChangeText={(v) => { setPassword(v); setError(false); }}
            right={<Pressable accessibilityLabel="Show password" onPress={() => setShow(!show)} hitSlop={12}>{show ? <EyeOff size={20} color={C.ink} /> : <Eye size={20} color={C.ink} />}</Pressable>} />
          <Link title="Forgot password?" onPress={() => router.push('/forgot')} />
          <View style={{ flex: 1 }} />
          <Button title="Sign in" loading={busy} onPress={signIn} />
          <Row style={{ justifyContent: 'center' }}><Txt color={C.secondary}>New here?</Txt><Link title="Create an account" onPress={() => router.push('/register')} /></Row>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
