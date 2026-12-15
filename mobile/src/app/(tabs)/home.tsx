import { router } from 'expo-router';
import { Bell, CalendarDays, CalendarX2, Clock } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { api } from '../../data/api';
import { useCache } from '../../data/api/cache';
import { openDemo, ptoLeft, set, setDemo, showToast, useStore } from '../../data/store';
import { C } from '../../theme';
import { Avatar, Banner, Button, Card, Empty, IconButton, Link, Photo, Pill, Progress, Row, Screen, Skeleton, Txt, useForced, useLoading } from '../../ui';

const Bars = ({ off }: { off: number[] }) => (
  <Row gap={4}>{off.map((pto, i) => <View key={i} style={{ flex: 1, height: 3, backgroundColor: pto ? 'rgba(255,255,255,0.4)' : '#fff' }} />)}</Row>
);

export default function Home() {
  const s = useStore();
  const loading = useLoading(600);
  const { empty, error, retry } = useForced();
  const [nextYear, setNextYear] = useState(false);
  const liveWindows = useCache().windows;
  useEffect(() => { void api.getHolidayWindows(); }, []);
  const unread = s.notices.some((n) => n.unread);
  const first = s.name.split(' ')[0];
  const results = () => router.push('/results');
  return (
    <Screen tabs wiki="Rainbow_Row|Charleston,_South_Carolina" onRefresh={() => showToast('Windows updated')}>
      <Row style={{ paddingTop: 8 }}>
        <Pressable style={{ flex: 1 }} onLongPress={() => openDemo()}>
          <Txt v="footnote">Thursday, December 9</Txt>
          <Txt v="large">{`Hello, ${first}`}</Txt>
        </Pressable>
        <View>
          <IconButton icon={Bell} label="Notifications" onPress={() => router.push('/notifications')} />
          {unread ? <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: C.gold }} /> : null}
        </View>
        <Avatar letter={first[0]} onPress={() => router.push('/profile')} />
      </Row>

      {loading ? (
        <View style={{ gap: 12 }}><Skeleton w="70%" h={20} /><Skeleton h={4} /><Skeleton h={200} r={16} /><Skeleton w="60%" /><Skeleton w="40%" h={12} /></View>
      ) : (
        <>
          {error ? <Banner title="Couldn’t refresh windows" body="The holiday service didn’t respond. Showing windows from 3 hours ago." action="Retry" onAction={retry} /> : null}
          <Row gap={16}>
            <View style={{ flex: 1, gap: 8 }}>
              <Row><Txt v="headline" style={{ flex: 1 }}>{`${ptoLeft(s)} of ${s.ptoTotal} PTO days left`}</Txt><Txt v="footnote">{`${s.ptoReserved} reserved`}</Txt></Row>
              <Progress value={(ptoLeft(s) / s.ptoTotal) * 100} />
            </View>
            <IconButton icon={CalendarDays} label="Holiday calendar" onPress={() => router.push('/calendar')} />
          </Row>

          {empty && !nextYear ? (
            <Empty icon={CalendarX2} title="No windows left this year" body={`Your ${ptoLeft(s)} PTO days don’t line up with a holiday window under your cap of ${s.profile.ptoCap} days.`}>
              <Button title="Raise PTO cap to 4" onPress={() => { set({ profile: { ...s.profile, ptoCap: 4 } }); setDemo({ force: 'none' }); router.push('/plan'); }} />
              <Button kind="secondary" title="Include next year" onPress={() => setNextYear(true)} />
            </Empty>
          ) : error ? (
            <Card style={{ padding: 16, gap: 8 }} onPress={results}>
              <Row><Txt v="caption" color={C.goldText} style={{ flex: 1 }}>BEST WINDOW · THANKSGIVING</Txt><Clock size={12} color={C.error} /><Txt v="caption" color={C.error}>Updated 3 h ago</Txt></Row>
              <Txt v="large">4 days off for 1 PTO day</Txt>
              <Txt>Thu Nov 25 – Sun Nov 28, 2027</Txt>
            </Card>
          ) : (
            <>
              <Pressable onPress={results}>
                <Photo wiki="Rainbow_Row|Charleston,_South_Carolina" scrim radius={16} style={{ height: 300 }}>
                  <View style={{ flex: 1, padding: 16, gap: 10 }}>
                    <Row style={{ alignItems: 'flex-start' }}><Txt v="caption" color="#fff" bold style={{ flex: 1, maxWidth: 130 }}>BEST WINDOW · THANKSGIVING</Txt><Pill title="Top match: Charleston" /></Row>
                    <View style={{ flex: 1 }} />
                    <Bars off={[0, 1, 0, 0]} />
                    <Txt v="large" color="#fff">4 days off for 1 PTO day</Txt>
                    <Txt color="#fff">Thu Nov 25 – Sun Nov 28 · take Fri off</Txt>
                  </View>
                </Photo>
              </Pressable>
              <Row style={{ justifyContent: 'space-between' }}><Txt v="title2">More windows</Txt><Link title="See all" onPress={() => router.push('/calendar')} /></Row>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -24 }} contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }}>
                {(liveWindows ? liveWindows.map((w, i) => [w.tag, w.head, w.sub, ['Acadia_National_Park', 'Palacio_de_Bellas_Artes'][i % 2]]) : [['MEMORIAL DAY', '4 days · 1 PTO', 'May 28–31 · Acadia', 'Acadia_National_Park'], ['THANKSGIVING WEEK', '9 days · 4 PTO', 'Nov 20–28 · Mexico City', 'Palacio_de_Bellas_Artes']]).map(([tag, head, sub, wiki]) => (
                  <Pressable key={tag} onPress={results}>
                    <Photo wiki={wiki} scrim radius={16} style={{ width: 250, height: 210 }}>
                      <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
                        <Txt v="caption" color="#fff" bold>{tag}</Txt>
                        <View style={{ gap: 4 }}><Txt v="title2" color="#fff">{head}</Txt><Txt v="footnote" color="#fff">{sub}</Txt></View>
                      </View>
                    </Photo>
                  </Pressable>
                ))}
              </ScrollView>
              {nextYear ? <Banner tone="info" title="2028 included" body="Memorial Day 2028: 4 days off for 1 PTO day, May 26 – 29." /> : null}
            </>
          )}

          <Txt v="title2">Next trip</Txt>
          <Pressable onPress={() => router.push('/trip/portland')}>
            <Photo wiki="Portland_Head_Light" scrim radius={16} style={{ height: 200 }}>
              <View style={{ flex: 1, padding: 16, justifyContent: 'space-between' }}>
                <Row style={{ justifyContent: 'space-between' }}><Pill title="IN 203 DAYS" /><Pill title="Itinerary ready" /></Row>
                <View><Txt v="title2" color="#fff">Portland, Maine</Txt><Txt v="footnote" color="#fff">Wed Jun 30 – Mon Jul 5 · 3 PTO days</Txt></View>
              </View>
            </Photo>
          </Pressable>
        </>
      )}
    </Screen>
  );
}
