import { router, useLocalSearchParams } from 'expo-router';
import { CloudRain, CloudSun, ListOrdered, Lock, RefreshCw, Route } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { attraction, DAYS } from '../data/seed';
import { canEdit, set, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { Banner, Button, Card, CardsSkeleton, Empty, Estimate, Header, Link, Photo, Pill, Row, Screen, Segmented, Txt, useForced, useLoading } from '../ui';

const HEADS = [['Day 1 · Thanksgiving Day', 'Arrive CHS 11:10 AM', '66° / 49° · 10%'], ['Day 2 · Friday', 'Fort Sumter and lunch', '63° / 48° · 20%'], ['Day 3 · Rainy day', 'Indoor stops moved to the front', '58° · 70% rain'], ['Day 4 · Sunday', 'Fly home 5:40 PM', '64° / 47° · 25%']];
const mins = (t: string) => { const [h, rest] = t.split(':'); return (Number(h) % 12 + (t.includes('PM') ? 12 : 0)) * 60 + parseInt(rest, 10); };

export default function Itinerary() {
  const s = useStore();
  const loading = useLoading(500);
  const { empty } = useForced();
  const params = useLocalSearchParams<{ day?: string }>();
  const [day, setDay] = useState(Number(params.day ?? 0));
  const edit = canEdit(s);
  const tabs = DAYS.map((d, i) => (i === 2 ? `${d} ☂` : d));
  const stops = s.itinerary[day];
  if (empty || !s.hasItinerary) {
    return (
      <Screen header={<Header title="Itinerary" />}>
        <Empty icon={ListOrdered} title="No itinerary yet" body="Build a day-by-day plan for Charleston from places that match your interests.">
          <Button title="Generate itinerary" onPress={() => { set({ hasItinerary: true }); router.push('/generate'); }} />
        </Empty>
      </Screen>
    );
  }
  const optimize = () => {
    set((x) => ({ itinerary: x.itinerary.map((list, i) => (i === day ? [...list].sort((a, b) => mins(a.time) - mins(b.time)) : list)) }));
    showToast('Route optimized');
  };
  return (
    <Screen wiki="Rainbow_Row|Charleston,_South_Carolina" header={<Header title="Itinerary" right={edit ? <Link title="Edit" onPress={() => router.push(`/edit-itinerary?day=${day}`)} /> : undefined} />}>
      <Segmented options={tabs} value={tabs[day]} onChange={(v) => setDay(tabs.indexOf(v))} />
      <Row>
        <View style={{ flex: 1 }}><Txt v="headline">{HEADS[day][0]}</Txt><Txt v="footnote">{HEADS[day][1]}</Txt></View>
        <Pressable onPress={() => router.push('/weather')}><Pill icon={day === 2 ? CloudRain : CloudSun} title={HEADS[day][2]} /></Pressable>
      </Row>
      {day === 2 ? <Banner tone="info" icon={CloudRain} title="Rain likely all day" body="We swapped Middleton Place to Sunday and added indoor options." /> : null}
      {s.demo.strict ? <Banner tone="gold" title="Budget is strict." body="We dropped 2 activities to fit the $400 activities estimate: Middleton Place ($76 for 2) and a harbor cruise ($64 for 2)." /> : null}
      {loading ? <CardsSkeleton /> : stops.map((st) => (
        <View key={st.id} style={{ gap: 6 }}>
          <Row gap={10} style={{ alignItems: 'flex-start' }}>
            <Txt v="caption" bold color={C.ink} style={{ width: 62, paddingTop: 10 }}>{st.time}</Txt>
            <Card style={{ flex: 1, flexDirection: 'row', padding: 10, gap: 10 }} onPress={() => router.push(`/attraction/${st.ref}`)}>
              <Photo wiki={attraction(st.ref).wiki} radius={10} style={{ width: 56, height: 56 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="headline">{st.title}</Txt>
                <Txt v="footnote">{st.meta}</Txt>
                <Row><Txt v="caption" color={C.ink} bold>{st.price}</Txt>{st.estimate ? <Estimate /> : null}</Row>
              </View>
              {st.locked ? <Lock size={16} color={C.ink} /> : null}
            </Card>
          </Row>
          {st.next ? <View style={{ marginLeft: 84, borderLeftWidth: 2, borderLeftColor: C.gold, paddingLeft: 10 }}><Txt v="caption">{st.next}</Txt></View> : null}
        </View>
      ))}
      {edit ? (
        <Row gap={12}>
          <Button kind="secondary" write icon={Route} title="Optimize" onPress={optimize} style={{ flex: 1 }} />
          <Button kind="secondary" write icon={RefreshCw} title="Regenerate" onPress={() => router.push('/generate')} style={{ flex: 1 }} />
        </Row>
      ) : null}
    </Screen>
  );
}
