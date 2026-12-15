import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, Check, Sparkles, TriangleAlert, Users, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '../data/api';
import { destination } from '../data/seed';
import { money, ptoLeft, set, useStore } from '../data/store';
import { C } from '../theme';
import { back, Banner, Button, Card, Chip, Chips, Estimate, Header, Link, ListRow, Photo, Row, Screen, Sheet, Stats, success, Txt } from '../ui';

export default function CreateTrip() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = destination(id);
  const s = useStore();
  const p = s.profile;
  const [long, setLong] = useState(false);
  const [sheet, setSheet] = useState('');
  const [busy, setBusy] = useState(false);
  const used = long ? 4 : 1;
  const base = d.id === 'charleston' ? 2533 : d.price;
  const price = long ? Math.round(base * 1.627) : base;
  const over = price - s.budget;
  const create = async () => { setBusy(true); await api.createTrip(); setBusy(false); success(); router.replace('/trip/charleston'); };
  return (
    <Screen wiki={d.wiki} header={<Header title="Create trip" left={<Link title="Cancel" onPress={back} />} />} footer={<Button write title="Create trip" loading={busy} onPress={create} />}>
      <Row gap={12}>
        <Photo wiki={d.wiki} radius={12} style={{ width: 64, height: 64 }} />
        <View style={{ flex: 1 }}><Txt v="headline">{d.label}</Txt><Txt v="footnote">{long ? 'Sat Nov 20 – Sun Nov 28, 2027' : 'Thu Nov 25 – Sun Nov 28, 2027'}</Txt></View>
      </Row>
      <Stats items={[[String(used), `PTO day${used > 1 ? 's' : ''} used`], [`${ptoLeft(s)} → ${ptoLeft(s) - used}`, 'PTO balance after']]} />
      {used > p.ptoCap ? <Banner tone="gold" icon={TriangleAlert} title={`Over your PTO cap of ${p.ptoCap} days`} body={`This window uses ${used}. You can still create it, or pick the 4 day window instead.`} action="Change" onAction={back} /> : null}
      <Card>
        <ListRow icon={CalendarDays} title="Dates" sub={long ? '9 days off · 5 free days' : '4 days off · 3 free days'} onPress={() => setSheet('dates')} />
        <ListRow icon={Users} title="Travelers" sub={`Couple · ${p.travelers} adults`} onPress={() => setSheet('travelers')} />
        <ListRow icon={Wallet} title="Budget" sub={`${money(s.budget)} · ${s.budgetType.toLowerCase()}, up to ${p.flexPct}% over`} onPress={() => setSheet('budget')} />
        <ListRow icon={Sparkles} title="Interests" sub={p.interests.join(', ')} onPress={() => setSheet('interests')} last />
      </Card>
      <Row><Txt v="headline" style={{ flex: 1 }}>{`About ${money(price)}`}</Txt><Estimate /></Row>
      <Txt v="footnote">{over <= 0 ? `For 2, ${long ? 8 : 3} nights. Within ${money(s.budget)}, ${money(-over)} to spare.` : `For 2, ${long ? 8 : 3} nights. ${Math.round((over / s.budget) * 100)}% over ${money(s.budget)}, outside your ${p.flexPct}% tolerance.`}</Txt>
      <Row gap={6}>{over <= 0 ? <Check size={14} color={C.goldText} /> : <TriangleAlert size={14} color={C.error} />}<Txt v="caption" color={over <= 0 ? C.goldText : C.error}>{over <= 0 ? `Within ${money(s.budget)}` : `${Math.round((over / s.budget) * 100)}% over`}</Txt></Row>

      <Sheet open={sheet === 'dates'} title="Dates" onClose={() => setSheet('')}>
        <Card>
          <ListRow chevron={false} title="Thu Nov 25 – Sun Nov 28" sub="4 days off · 1 PTO" selected={!long} onPress={() => { setLong(false); setSheet(''); }} />
          <ListRow chevron={false} title="Sat Nov 20 – Sun Nov 28" sub="9 days off · 4 PTO" selected={long} last onPress={() => { setLong(true); setSheet(''); }} />
        </Card>
      </Sheet>
      <Sheet open={sheet === 'travelers'} title="Travelers" onClose={() => setSheet('')}>
        <Chips>{[1, 2, 3, 4].map((n) => <Chip key={n} title={`${n} adult${n > 1 ? 's' : ''}`} on={p.travelers === n} onPress={() => { set({ profile: { ...p, travelers: n } }); setSheet(''); }} />)}</Chips>
      </Sheet>
      <Sheet open={sheet === 'budget'} title="Budget" onClose={() => setSheet('')}>
        <Chips>{[2000, 2500, 3000, 3500, 4000].map((n) => <Chip key={n} title={money(n)} on={s.budget === n} onPress={() => { set({ budget: n }); setSheet(''); }} />)}</Chips>
      </Sheet>
      <Sheet open={sheet === 'interests'} title="Interests" onClose={() => setSheet('')}>
        <Chips>{['Food', 'History', 'Scenic views', 'Art', 'Outdoors'].map((i) => <Chip key={i} title={i} on={p.interests.includes(i)} onPress={() => set({ profile: { ...p, interests: p.interests.includes(i) ? p.interests.filter((x) => x !== i) : [...p.interests, i] } })} />)}</Chips>
      </Sheet>
    </Screen>
  );
}
