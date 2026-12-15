import { router } from 'expo-router';
import { useState } from 'react';
import { api } from '../data/api';
import { CASES, sendTest } from '../notify';
import { openDemo, reset, set, showToast, useStore, type State } from '../data/store';
import { Card, Dialog, Header, Label, ListRow, Screen, Toggle, Txt } from '../ui';

const TOGGLES: [keyof State['toggles'], string][] = [['all', 'Allow notifications'], ['reminders', 'Trip reminders'], ['weather', 'Weather alerts'], ['budget', 'Budget alerts'], ['invites', 'Invitations'], ['itinerary', 'Itinerary updates'], ['windows', 'Window suggestions']];

export default function SettingsScreen() {
  const s = useStore();
  const [confirm, setConfirm] = useState(false);
  return (
    <Screen wiki="Moraine_Lake|Lake_Louise" header={<Header title="Settings" />}>
      <Label>Notifications</Label>
      <Card>{TOGGLES.map(([key, label], i) => <ListRow key={key} title={label} last={i === TOGGLES.length - 1}
        right={<Toggle on={s.toggles[key] && (key === 'all' || s.toggles.all)} disabled={key !== 'all' && !s.toggles.all} onPress={() => { if (key === 'all') void api.updateSettings({ notifications: !s.toggles.all }); set({ toggles: { ...s.toggles, [key]: !s.toggles[key] } }); }} />} />)}</Card>
      <Label>Send a test notification</Label>
      <Card>{CASES.map((c, i) => <ListRow key={c.key} title={c.label} sub={c.body} last={i === CASES.length - 1} onPress={() => sendTest(c, s.toggles.all && s.toggles[c.toggle])} />)}</Card>
      <Txt v="footnote">Arrives in 5 seconds. Lock your phone or leave the app to see it as a real notification. Tap it to open the matching screen.</Txt>
      <Label>Defaults</Label>
      <Card>
        <ListRow title="Default search profile" value={s.activeProfile} onPress={() => router.push('/plan')} />
        <ListRow title="Holiday observance" value={s.observance.includes('federal') ? 'Federal rule' : 'No shift'} onPress={() => router.push('/calendar')} />
        <ListRow title="Work week" value="Mon–Fri" onPress={() => router.push('/profile')} />
        <ListRow title="PTO balance" value={`${s.ptoTotal} days`} onPress={() => router.push('/profile')} last />
      </Card>
      <Card>
        <ListRow title="Data sources and attributions" onPress={() => router.push('/credits')} />
        <ListRow title="Credits" onPress={() => router.push('/credits')} />
        <ListRow title="Demo controls" onPress={() => openDemo()} />
        <ListRow title="Reset demo data" chevron={false} onPress={() => { reset(); showToast('Demo data reset'); }} last />
      </Card>
      <Card><ListRow title="Delete account" chevron={false} right={<Txt color="#B3261E">›</Txt>} onPress={() => setConfirm(true)} last /></Card>
      <Dialog open={confirm} title="Delete your account?" body="This deletes your trips, expenses and saved profiles. Trips you own are deleted for everyone. This can’t be undone." confirm="Delete"
        onCancel={() => setConfirm(false)} onConfirm={() => { setConfirm(false); reset(false); void api.signOut(); router.dismissAll(); router.replace('/login'); showToast('Goodbye. Your demo account was removed.'); }} />
    </Screen>
  );
}
