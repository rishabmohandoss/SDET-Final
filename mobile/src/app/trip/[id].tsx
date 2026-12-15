import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeftRight, ChevronLeft, CircleOff, CloudSun, Map as MapIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../data/api';
import { money, set, setDemo, showToast, spent, useStore } from '../../data/store';
import { C } from '../../theme';
import { back, Banner, Button, Card, Empty, IconButton, Link, ListRow, Photo, Progress, Row, Screen, Segmented, Stats, tap, Txt } from '../../ui';

const OTHER = {
  portland: { name: 'Portland', dates: 'Wed Jun 30 – Mon Jul 5, 2027 · in 203 days', wiki: 'Portland_Head_Light', stats: [['6', 'days off'], ['3', 'PTO days'], ['3', 'free days']] as [string, string][], estimate: 1440, budget: 1800 },
  lisbon: { name: 'Lisbon', dates: 'Sat Mar 18 – Sun Mar 26, 2028 · Owned by Priya Shah', wiki: 'Alfama|Lisbon', stats: [['9', 'days off'], ['5', 'PTO days'], ['4', 'free days']] as [string, string][], estimate: 3400, budget: 4000 },
};

export default function Trip() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStore();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState('Overview');
  const other = id === 'portland' || id === 'lisbon' ? OTHER[id] : null;
  const role = id === 'lisbon' ? (s.joinedLisbon ? 'Editor' : 'Viewer') : id === 'portland' ? 'Owner' : s.demo.role;
  const longer = s.tripStart === 'Wed Nov 24';
  const name = other?.name ?? 'Charleston';
  const dates = other?.dates ?? `${s.tripStart} – Sun Nov 28, 2027 · in ${longer ? 350 : 351} days`;
  const stats = other?.stats ?? ([[longer ? '5' : '4', 'days off'], [longer ? '2' : '1', longer ? 'PTO days' : 'PTO day'], ['3', 'free days']] as [string, string][]);
  const estimate = other?.estimate ?? 2533;
  const budget = other?.budget ?? s.budget;
  const stops = s.itinerary.reduce((n, d) => n + d.length, 0);
  const packed = s.packing.filter((p) => p.packed).length;

  if (role === 'Removed' || (id === 'charleston' && s.tripDeleted)) {
    return (
      <Screen>
        <View style={{ paddingTop: 80 }}>
          <Empty icon={CircleOff} title="This trip is no longer available" body="The owner removed you or deleted the trip.">
            <Button title="Back to My trips" onPress={() => { setDemo({ role: 'Owner' }); router.replace('/trips'); }} />
          </Empty>
        </View>
      </Screen>
    );
  }
  if (role === 'Pending') {
    return (
      <Screen wiki="Rainbow_Row|Charleston,_South_Carolina" footer={<>
        <Button write title="Accept" onPress={() => { void api.respondToInvite(true); setDemo({ role: 'Viewer' }); showToast('You joined the trip'); }} />
        <Button kind="secondary" title="Decline" onPress={() => { void api.respondToInvite(false); setDemo({ role: 'Owner' }); router.replace('/trips'); showToast('Invitation declined'); }} />
      </>}>
        <Row><IconButton icon={ChevronLeft} label="Back" color={C.goldText} onPress={back} /></Row>
        <Txt v="large">{name}</Txt>
        <Txt v="footnote">Thu Nov 25 – Sun Nov 28, 2027</Txt>
        <Banner tone="gold" title="Alex Rivera invited you as a Viewer" body="Sent Dec 2 to sam.patel@icloud.com. Expires Dec 16." />
      </Screen>
    );
  }

  const summaries = [
    { key: 'Itinerary', sub: s.hasItinerary ? `4 days · ${stops} activities` : 'No itinerary yet', path: '/itinerary' },
    { key: 'Budget', sub: `${money(spent(s))} spent · ${money(Math.max(0, budget - spent(s)))} left`, path: '/budget' },
    { key: 'Packing', sub: `${packed} of ${s.packing.length} packed`, path: '/packing' },
    { key: 'People', sub: `${1 + (s.jordanRemoved ? 0 : 1) + s.accepted.length} members${s.pending.length ? ` · ${s.pending.length} pending` : ''}`, path: '/companions' },
  ];
  const shown = tab === 'Overview' ? summaries : summaries.filter((x) => x.key === tab);
  const wiki = other?.wiki ?? 'Rainbow_Row|Charleston,_South_Carolina';
  return (
    <View style={{ flex: 1 }}>
      <Screen pad={false} wiki={wiki}>
        <Photo wiki={wiki} style={{ height: 270 }} />
        <View style={{ paddingHorizontal: 24, gap: 16 }}>
          <View><Txt v="large">{name}</Txt><Txt v="footnote">{dates}</Txt></View>
          {id === 'charleston' && role === 'Editor' ? <Banner tone="info" body="Owned by Alex Rivera. You can edit the plan, packing and your own expenses." /> : null}
          {id === 'charleston' && role === 'Viewer' ? <Banner tone="info" body="You can view this trip. Changes are off for viewers." /> : null}
          <Stats items={stats} />
          <View style={{ gap: 8 }}>
            <Row><Txt v="footnote" color={C.ink} style={{ flex: 1 }}>{`Estimate ${money(estimate)} of ${money(budget)} budget`}</Txt><Txt v="footnote" color={C.ink}>{`${Math.round((estimate / budget) * 100)}%`}</Txt></Row>
            <Progress value={(estimate / budget) * 100} />
          </View>
          <Row gap={12}>
            {([['Weather', CloudSun, '/weather'], ['Map', MapIcon, '/map'], ['Currency', ArrowLeftRight, '/currency']] as const).map(([label, Icon, path]) => (
              <Pressable key={label} style={{ flex: 1 }} onPress={() => { tap(); router.push(path); }}>
                <Card style={{ alignItems: 'center', paddingVertical: 12, gap: 6 }}><Icon size={22} color={C.ink} strokeWidth={1.5} /><Txt v="caption" color={C.ink}>{label}</Txt></Card>
              </Pressable>
            ))}
          </Row>
          <Segmented options={['Overview', 'Itinerary', 'Budget', 'Packing', 'People']} value={tab} onChange={setTab} />
          <View>
            {shown.map((x) => (
              <Pressable key={x.key} onPress={() => router.push(x.path as never)} style={{ borderBottomWidth: 0.5, borderBottomColor: '#D8D5CE', paddingVertical: 8 }}>
                <Row><View style={{ flex: 1 }}><Txt v="headline">{x.key}</Txt><Txt v="footnote">{x.sub}</Txt></View><Link title="Open ›" onPress={() => router.push(x.path as never)} /></Row>
              </Pressable>
            ))}
            {tab !== 'Overview' ? <View style={{ paddingTop: 16 }}>
              {tab === 'Itinerary' ? <Card>{s.itinerary[0].map((st, i) => <ListRow key={st.id} title={st.title} sub={st.time} last={i === s.itinerary[0].length - 1} />)}</Card> : null}
              {tab === 'Budget' ? <Card>{s.expenses.slice(0, 3).map((e, i) => <ListRow key={e.id} title={e.title} sub={`${e.category} · ${e.by}`} value={money(e.usd)} last={i === 2} />)}</Card> : null}
              {tab === 'Packing' ? <Card>{s.packing.filter((p) => !p.packed).slice(0, 3).map((p, i) => <ListRow key={p.id} title={p.text} sub={p.group} last={i === 2} />)}</Card> : null}
              {tab === 'People' ? <Card><ListRow title="Alex Rivera" value="Owner" />{s.jordanRemoved ? null : <ListRow title="Jordan Lee" value={s.jordanRole} last />}</Card> : null}
            </View> : null}
          </View>
        </View>
      </Screen>
      <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconButton filled icon={ChevronLeft} label="Back" onPress={back} />
        {role === 'Owner' && id === 'charleston' ? (
          <Pressable onPress={() => router.push('/edit-trip')} style={{ backgroundColor: '#fff', borderRadius: 22, paddingHorizontal: 16, height: 44, justifyContent: 'center' }}><Txt bold color={C.goldText}>Edit</Txt></Pressable>
        ) : role !== 'Owner' ? (
          <Pressable onPress={() => router.push('/edit-trip')} style={{ backgroundColor: '#fff', borderRadius: 22, paddingHorizontal: 16, height: 44, justifyContent: 'center' }}><Txt bold>{role}</Txt></Pressable>
        ) : null}
      </View>
    </View>
  );
}
