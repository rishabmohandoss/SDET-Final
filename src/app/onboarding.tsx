import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { set } from '../data/store';
import { Button, Photo, Row, Txt } from '../ui';

const PAGES = [
  { tag: 'WINDOWS', title: 'More days away, fewer PTO days', body: 'We line up federal holidays and weekends so one PTO day can turn into a four-day trip.', wiki: 'Bixby_Creek_Bridge', credit: 'Photo: Bixby Creek Bridge, Big Sur' },
  { tag: 'FLEXIBLE SEARCH', title: 'Pin what you know. Leave the rest open.', body: 'Fix the dates, the place or the airport. Leave anything flexible and we search it for you.', wiki: 'Tulum', credit: 'Photo: Tulum coastline' },
  { tag: 'TRIP TOOLKIT', title: 'Then plan the trip', body: 'Itinerary, packing, weather, currency and a shared budget. Prices are estimates; we never book for you.', wiki: 'Fushimi_Inari-taisha', credit: 'Photo: Fushimi Inari, Kyoto' },
];

export default function Onboarding() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const leave = (path: '/register' | '/login') => { set({ onboarded: true }); router.push(path); };
  return (
    <View style={{ flex: 1, backgroundColor: '#222' }}>
      <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {PAGES.map((p, i) => (
          <Photo key={p.tag} wiki={p.wiki} scrim style={{ width, height }}>
            <View style={{ flex: 1, justifyContent: 'flex-end', padding: 24, paddingBottom: insets.bottom + 16, gap: 14 }}>
              <Txt v="caption" color="#fff" bold>{p.tag}</Txt>
              <Txt v="large" color="#fff">{p.title}</Txt>
              <Txt color="rgba(255,255,255,0.9)">{p.body}</Txt>
              <Row gap={6}>{PAGES.map((_, d) => <View key={d} style={{ width: d === i ? 20 : 6, height: 6, borderRadius: 3, backgroundColor: d === i ? '#fff' : 'rgba(255,255,255,0.5)' }} />)}</Row>
              {i < 2 ? <Button kind="light" title="Continue" onPress={() => scroll.current?.scrollTo({ x: width * (i + 1) })} style={{ marginTop: 8 }} /> : (
                <Row gap={12} style={{ marginTop: 8 }}>
                  <Button kind="outline" title="I have an account" onPress={() => leave('/login')} style={{ flex: 1, paddingHorizontal: 8 }} />
                  <Button kind="light" title="Create account" onPress={() => leave('/register')} style={{ flex: 1, paddingHorizontal: 8 }} />
                </Row>
              )}
              <Txt v="caption" color="rgba(255,255,255,0.75)">{p.credit}</Txt>
            </View>
          </Photo>
        ))}
      </ScrollView>
      {page < 2 ? <Pressable onPress={() => leave('/register')} style={{ position: 'absolute', right: 20, top: insets.top + 8, padding: 8 }}><Txt color="#fff">Skip</Txt></Pressable> : null}
    </View>
  );
}
