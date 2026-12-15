import { router } from 'expo-router';
import { Briefcase, Check, Pencil, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { set, useStore } from '../../data/store';
import { Banner, Button, CardsSkeleton, Empty, Link, Photo, Pill, Row, Screen, Segmented, Txt, useForced, useLoading } from '../../ui';

export default function Trips() {
  const s = useStore();
  const loading = useLoading();
  const { empty } = useForced();
  const [tab, setTab] = useState('Upcoming');
  const trips = [
    { id: 'portland', name: 'Portland, Maine', dates: 'Wed Jun 30 – Mon Jul 5, 2027 · in 203 days', info: '6 days off · 3 PTO days', status: 'Itinerary ready', role: '', wiki: 'Portland_Head_Light' },
    ...(s.tripDeleted ? [] : [{ id: 'charleston', name: 'Charleston, South Carolina', dates: `${s.tripStart} – Sun Nov 28, 2027 · in ${s.tripStart === 'Wed Nov 24' ? 350 : 351} days`, info: `${s.tripStart === 'Wed Nov 24' ? '5 days off · 2 PTO days' : '4 days off · 1 PTO day'} · shared with 2`, status: 'Planning', role: s.demo.role === 'Removed' ? '' : s.demo.role, wiki: 'Rainbow_Row|Charleston,_South_Carolina' }]),
    { id: 'lisbon', name: 'Lisbon, Portugal', dates: 'Sat Mar 18 – Sun Mar 26, 2028', info: 'Owned by Priya Shah · 2028 PTO', status: 'Planning', role: s.joinedLisbon ? 'Editor' : 'Viewer', wiki: 'Alfama|Lisbon' },
  ];
  const list = empty ? [] : tab === 'Upcoming' ? trips : [{ id: 'asheville', name: 'Asheville, North Carolina', dates: 'Sat Oct 9 – Mon Oct 11, 2026', info: '3 days off · 0 PTO days', status: 'Past', role: '', wiki: 'Asheville,_North_Carolina' }];
  return (
    <Screen tabs wiki="Portland_Head_Light">
      <Row style={{ paddingTop: 8 }}><Txt v="large" style={{ flex: 1 }}>Trips</Txt><Link icon={Plus} title="New trip" onPress={() => router.push('/plan')} /></Row>
      <Segmented options={['Upcoming', 'Past']} value={tab} onChange={setTab} />
      {!s.joinedLisbon && s.notices.some((n) => n.invite) && tab === 'Upcoming' ? (
        <Banner tone="gold" title="1 pending invite" body="Priya Shah invited you to Lisbon." action="View" onAction={() => router.push('/notifications')} />
      ) : null}
      {loading ? <CardsSkeleton /> : list.length ? list.map((t) => (
        <Pressable key={t.id} onPress={() => (t.id === 'asheville' ? null : router.push(`/trip/${t.id}`))}>
          <Photo wiki={t.wiki} scrim radius={16} style={{ height: 212 }}>
            <View style={{ flex: 1, padding: 16, justifyContent: 'space-between' }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Pill title={t.status} icon={t.status === 'Planning' ? Pencil : Check} />
                {t.role ? <Pill title={t.role} /> : null}
              </Row>
              <View><Txt v="title2" color="#fff">{t.name}</Txt><Txt v="footnote" color="#fff">{t.dates}</Txt><Txt v="footnote" color="#fff" bold>{t.info}</Txt></View>
            </View>
          </Photo>
        </Pressable>
      )) : (
        <Empty icon={Briefcase} title="No trips yet" body="Find a window and plan your first trip.">
          <Button title="Find trips" onPress={() => { set({ tripDeleted: false }); router.push('/plan'); }} />
        </Empty>
      )}
    </Screen>
  );
}
