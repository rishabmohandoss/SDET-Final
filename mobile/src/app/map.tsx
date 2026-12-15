import { router } from 'expo-router';
import { Image } from 'expo-image';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../data/store';
import { C } from '../theme';
import { back, Chip, IconButton, ListRow, tap, Txt } from '../ui';

// OpenStreetMap tiles around downtown Charleston (zoom 15), with attribution.
const X = [9107, 9108, 9109];
const Y = [13219, 13220, 13221, 13222];
const PINS = [[0.22, 0.34], [0.38, 0.55], [0.46, 0.22], [0.58, 0.68], [0.7, 0.4], [0.3, 0.75]];

export default function MapScreen() {
  const s = useStore();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [day, setDay] = useState(0);
  const [selected, setSelected] = useState(1);
  const stops = s.itinerary[day];
  const mapHeight = height * 0.6;
  const tile = Math.max(width / 3, mapHeight / 4);
  return (
    <View style={{ flex: 1, backgroundColor: '#E8E4DA' }}>
      <View style={{ height: mapHeight, overflow: 'hidden' }}>
        <View style={{ width: tile * 3, flexDirection: 'row', flexWrap: 'wrap', left: (width - tile * 3) / 2 }}>
          {Y.map((y) => X.map((x) => <Image key={`${x}-${y}`} source={{ uri: `https://tile.openstreetmap.org/15/${x}/${y}.png`, headers: { 'User-Agent': 'TripSmart/1.0 (student project)' } }} style={{ width: tile, height: tile }} />))}
        </View>
        {stops.map((st, i) => {
          const [px, py] = PINS[i % PINS.length];
          const on = i === selected;
          return (
            <Pressable key={st.id} accessibilityLabel={st.title} onPress={() => { tap(); setSelected(i); router.push(`/attraction/${st.ref}`); }}
              style={{ position: 'absolute', left: px * width, top: insets.top + 50 + py * (mapHeight - insets.top - 110), width: 34, height: 34, borderRadius: 17, borderBottomRightRadius: 2, transform: [{ rotate: '45deg' }], backgroundColor: on ? C.ink : '#fff', borderWidth: 1.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Txt v="footnote" bold color={on ? '#fff' : C.ink} style={{ transform: [{ rotate: '-45deg' }] }}>{String(i + 1)}</Txt>
            </Pressable>
          );
        })}
        <View style={{ position: 'absolute', right: 8, bottom: 24, backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 6 }}><Txt v="caption">© OpenStreetMap contributors</Txt></View>
      </View>
      <View style={{ position: 'absolute', top: insets.top + 4, left: 12, right: 0, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <IconButton filled icon={ChevronLeft} label="Back" onPress={back} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {s.itinerary.map((_, i) => <Chip key={i} title={`Day ${i + 1}`} on={day === i} onPress={() => { setDay(i); setSelected(0); }} />)}
        </ScrollView>
      </View>
      <View style={{ flex: 1, marginTop: -16, backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
        <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: C.hairline, alignSelf: 'center', marginTop: 8 }} />
        <Txt v="headline" style={{ paddingHorizontal: 24, paddingTop: 12 }}>{`Day ${day + 1} · ${stops.length} stop${stops.length === 1 ? '' : 's'}`}</Txt>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: insets.bottom + 8 }}>
          {stops.map((st, i) => <ListRow key={st.id} title={`${i + 1}  ${st.title}`} sub={i === selected ? `${st.time} · selected` : st.time} selected={i === selected} chevron last={i === stops.length - 1}
            onPress={() => (selected === i ? router.push(`/attraction/${st.ref}`) : setSelected(i))} />)}
        </ScrollView>
      </View>
    </View>
  );
}
