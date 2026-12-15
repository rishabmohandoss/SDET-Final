import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { attraction, DAYS } from '../../data/seed';
import { set, showToast, useStore } from '../../data/store';
import { C } from '../../theme';
import { back, Button, Card, HeartButton, IconButton, Link, ListRow, Photo, Screen, Sheet, Stats, Txt } from '../../ui';

export default function Attraction() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const a = attraction(id);
  const s = useStore();
  const insets = useSafeAreaInsets();
  const [picking, setPicking] = useState(false);
  const [day, setDay] = useState(1);
  const fav = s.favAttractions.includes(a.id);
  const sub = ['3 activities · arrive 11:10 AM', '2 activities', 'Rain likely · 2 indoor activities', 'Fly home 5:40 PM'];
  const add = () => {
    set((x) => ({ hasItinerary: true, itinerary: x.itinerary.map((stops, i) => (i === day ? [...stops, { id: `a${Date.now()}`, time: '4:30 PM', title: a.name, meta: `${a.visit} · ${a.tags.split(' · ')[1] ?? ''}`, price: a.price === 'Free' ? 'Free' : `${a.price} per adult`, estimate: a.price !== 'Free', ref: a.id }] : stops)) }));
    setPicking(false);
    showToast(`Added to Day ${day + 1}`);
  };
  return (
    <View style={{ flex: 1 }}>
      <Screen pad={false} wiki={a.wiki} footer={<Button write title="Add to itinerary" onPress={() => setPicking(true)} />}>
        <Photo wiki={a.wiki} style={{ height: 300 }} />
        <View style={{ paddingHorizontal: 24, gap: 14 }}>
          <View><Txt v="title2">{a.name}</Txt><Txt v="footnote">{`${a.tags} · Ranked ${a.id === 'fort-sumter' ? 1 : 2} in Charleston`}</Txt></View>
          <Stats items={[[a.price, 'per adult · Estimate'], [a.visit, 'typical visit']]} />
          <Txt>{a.about}</Txt>
          <Txt v="caption">From Wikipedia · CC BY-SA 4.0</Txt>
          <Card style={{ height: 96, backgroundColor: '#EDEBE7', alignItems: 'center', justifyContent: 'center' }} onPress={() => router.push('/map')}>
            <MapPin size={24} color={C.ink} />
            <Txt v="caption" style={{ position: 'absolute', right: 10, bottom: 6 }}>© OpenStreetMap</Txt>
          </Card>
          <Txt v="footnote" color={C.ink}>{a.address}</Txt>
          <Link title="Open in Maps" onPress={() => Linking.openURL(`${Platform.OS === 'ios' ? 'https://maps.apple.com/?q=' : 'https://maps.google.com/?q='}${encodeURIComponent(`${a.name} Charleston`)}`)} />
        </View>
      </Screen>
      <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconButton filled icon={ChevronLeft} label="Back" onPress={back} />
        <HeartButton on={fav} onPress={() => { set({ favAttractions: fav ? s.favAttractions.filter((f) => f !== a.id) : [...s.favAttractions, a.id] }); showToast(fav ? 'Removed from Favorites' : 'Saved to Favorites'); }} />
      </View>
      <Sheet open={picking} title="Add to which day?" right="Add" onClose={() => setPicking(false)} onRight={add}>
        <Card>{DAYS.map((d, i) => <ListRow key={d} title={`Day ${i + 1} · ${d.split(' ')[0]} Nov ${d.split(' ')[1]}`} sub={sub[i]} chevron={false} selected={day === i} last={i === 3} onPress={() => setDay(i)} />)}</Card>
        <Txt v="footnote">Trip: Charleston, Nov 25–28. Only your trips where you can edit are listed.</Txt>
      </Sheet>
    </View>
  );
}
