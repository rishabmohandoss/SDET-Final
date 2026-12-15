import { router } from 'expo-router';
import { Bookmark, Briefcase, CalendarDays, Plane, Settings } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '../../data/api';
import { ptoLeft, set, showToast, useStore } from '../../data/store';
import { Avatar, Button, Card, Chip, Chips, Input, Link, ListRow, Row, Screen, Sheet, Stats, Txt } from '../../ui';

export default function Profile() {
  const s = useStore();
  const [sheet, setSheet] = useState('');
  const [name, setName] = useState(s.name);
  const [email, setEmail] = useState(s.email);
  const flip = (i: number) => set({ workDays: s.workDays.includes(i) ? s.workDays.filter((d) => d !== i) : [...s.workDays, i] });
  return (
    <Screen tabs wiki="Moraine_Lake|Lake_Louise">
      <View style={{ paddingTop: 8 }}><Txt v="large">Profile</Txt></View>
      <Row gap={16}>
        <Avatar letter={s.name[0]} size={64} />
        <View style={{ flex: 1 }}><Txt v="headline">{s.name}</Txt><Txt v="footnote">{s.email}</Txt></View>
        <Link title="Edit" onPress={() => { setName(s.name); setEmail(s.email); setSheet('edit'); }} />
      </Row>
      <Stats items={[[String(ptoLeft(s)), 'PTO left'], [String(s.ptoReserved), 'reserved'], [String(s.ptoTotal), 'per year']]} />
      <Card>
        <ListRow icon={Briefcase} title="Work week and PTO balance" sub={`Mon–Fri · ${s.ptoTotal} days`} onPress={() => setSheet('work')} />
        <ListRow icon={CalendarDays} title="Holidays" sub={`${s.holidaysOn.filter(Boolean).length} of 11 federal holidays`} onPress={() => router.push('/calendar')} />
        <ListRow icon={Plane} title="Home airports" sub={s.airports.join(', ')} onPress={() => router.push('/airports')} />
        <ListRow icon={Bookmark} title="Saved search profiles" sub={`${s.profiles.length} of 5`} onPress={() => router.push('/plan')} />
        <ListRow icon={Settings} title="Settings" onPress={() => router.push('/settings')} last />
      </Card>
      <Button kind="secondary" title="Sign out" onPress={() => { void api.signOut(); router.replace('/login'); }} />
      <Sheet open={sheet === 'edit'} title="Personal info" right="Done" onClose={() => setSheet('')} onRight={() => { set({ name: name.trim() || s.name, email }); void api.updateSettings({ name: name.trim() }); setSheet(''); showToast('Saved'); }}>
        <Input label="Display name" value={name} onChangeText={setName} />
        <Input label="Email" value={email} onChangeText={setEmail} keyboard="email-address" />
      </Sheet>
      <Sheet open={sheet === 'work'} title="Work week" right="Done" onClose={() => setSheet('')} onRight={() => setSheet('')}>
        <Chips>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => <Chip key={d} title={d} on={s.workDays.includes(i)} onPress={() => flip(i)} />)}</Chips>
        <Txt v="footnote">PTO days this year</Txt>
        <Chips>{[10, 12, 14, 16, 20, 25].map((n) => <Chip key={n} title={String(n)} on={s.ptoTotal === n} onPress={() => { set({ ptoTotal: n }); void api.updateSettings({ ptoTotal: n }); }} />)}</Chips>
      </Sheet>
    </Screen>
  );
}
