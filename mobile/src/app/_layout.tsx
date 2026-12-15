import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { api } from '../data/api';
import { DemoSheet } from '../demo';
import { handleTap } from '../notify';
import { getState, hideToast, load, set, setDemo, useStore, useToast } from '../data/store';
import { C } from '../theme';
import { Button, Sheet, Txt } from '../ui';

// Notification taps only exist on the phone; the web preview has no native notifications module.
const useNotificationTaps = Platform.OS === 'web' ? () => {} : () => {
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => { if (last) setTimeout(() => handleTap(last), 400); }, [last]);
};

const Toast = () => {
  const toast = useToast();
  if (!toast) return null;
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: 96, backgroundColor: C.ink, borderRadius: 12, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Text style={{ flex: 1, color: '#fff', fontSize: 15 }}>{toast.text}</Text>
      {toast.undo ? <Pressable onPress={() => { toast.undo?.(); hideToast(); }} hitSlop={12}><Text style={{ color: '#E5C99A', fontWeight: '600' }}>Undo</Text></Pressable> : null}
    </View>
  );
};

const SessionExpired = () => {
  const expired = useStore().demo.sessionExpired;
  const signIn = () => { setDemo({ sessionExpired: false }); set({ signedIn: false }); router.push('/login'); };
  return (
    <Sheet open={expired} onClose={signIn} title="Please sign in again" left="">
      <Txt>For your security, you were signed out after 30 days. Nothing you saved is lost.</Txt>
      <Button title="Sign in" onPress={signIn} />
    </Sheet>
  );
};

export default function Layout() {
  useNotificationTaps();
  useEffect(() => { void load().then(() => { if (getState().signedIn) void api.hydrate(); }); }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F4F1EC' } }} />
      <Toast />
      <SessionExpired />
      <DemoSheet />
    </SafeAreaProvider>
  );
}
