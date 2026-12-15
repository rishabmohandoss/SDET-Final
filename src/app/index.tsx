import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReady, useStore } from '../data/store';
import { C } from '../theme';
import { Photo, Row, Txt } from '../ui';

export default function Splash() {
  const ready = useReady();
  const { signedIn, onboarded } = useStore();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => router.replace(signedIn ? '/home' : onboarded ? '/login' : '/onboarding'), 1800);
    return () => clearTimeout(t);
  }, [ready, signedIn, onboarded]);
  return (
    <Photo wiki="Moraine_Lake|Lake_Louise" scrim style={{ flex: 1 }}>
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: 24, paddingBottom: insets.bottom + 24, gap: 12 }}>
        <Txt v="large" color="#fff">TripSmart</Txt>
        <View style={{ width: 24, height: 2, backgroundColor: C.gold }} />
        <Txt color="rgba(255,255,255,0.9)">More time away for fewer PTO days.</Txt>
        <Row style={{ marginTop: 24 }}><ActivityIndicator size="small" color="#fff" /><Txt v="footnote" color="rgba(255,255,255,0.8)">Checking your session…</Txt></Row>
        <Txt v="caption" color="rgba(255,255,255,0.75)">Photo: Moraine Lake, Banff</Txt>
      </View>
    </Photo>
  );
}
