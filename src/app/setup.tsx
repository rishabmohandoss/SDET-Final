import { router } from 'expo-router';
import { MapPin, Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { AIRPORTS, HOLIDAYS } from '../data/seed';
import { api } from '../data/api';
import { set, useStore } from '../data/store';
import { C } from '../theme';
import { Button, Card, Checkbox, Chip, Chips, Header, IconButton, Link, ListRow, Row, Screen, Toggle, Txt, useBusy } from '../ui';

export default function Setup() {
  const s = useStore();
  const [step, setStep] = useState(1);
  const [busy, run] = useBusy();
  const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const next = () => (step < 3 ? setStep(step + 1) : run(() => { set({ signedIn: true, onboarded: true }); void api.updateSettings({ ptoTotal: s.ptoTotal, airports: s.airports }); router.replace('/home'); }));
  return (
    <Screen
      header={<Header title={`Step ${step} of 3`} left={step > 1 ? undefined : <View />} />}
      footer={<Button title={step < 3 ? 'Continue' : 'Finish setup'} loading={busy} onPress={next} write />}
    >
      <Row gap={4}>{[1, 2, 3].map((n) => <View key={n} style={{ flex: 1, height: 3, backgroundColor: n <= step ? C.gold : C.hairline }} />)}</Row>
      {step === 1 ? (
        <>
          <Txt v="large">Your work week</Txt>
          <Txt color={C.secondary}>Tell us which days you work and how much PTO you have this year.</Txt>
          <Txt v="footnote">Work days</Txt>
          <Chips>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => <Chip key={d} title={d} on={s.workDays.includes(i)} onPress={() => set({ workDays: flip(s.workDays, i) })} />)}</Chips>
          <Card>
            <ListRow title="PTO days this year" right={
              <Row><IconButton icon={Minus} label="Fewer days" onPress={() => set({ ptoTotal: Math.max(s.ptoReserved, s.ptoTotal - 1) })} />
                <Txt v="headline">{s.ptoTotal}</Txt>
                <IconButton icon={Plus} label="More days" onPress={() => set({ ptoTotal: Math.min(40, s.ptoTotal + 1) })} /></Row>} />
            <ListRow last title="Already reserved" sub="For trips you have planned" right={<Txt v="headline">{s.ptoReserved}</Txt>} />
          </Card>
          <Txt v="footnote">{`${s.ptoTotal - s.ptoReserved} days left to plan with. You can change this later in Profile.`}</Txt>
        </>
      ) : step === 2 ? (
        <>
          <Txt v="large">Holidays you get off</Txt>
          <Txt color={C.secondary}>We count these as free days. Turn off any your employer doesn’t give.</Txt>
          <Card>
            {HOLIDAYS.map((h, i) => <ListRow key={h.name} title={h.name} sub={h.date} last={i === HOLIDAYS.length - 1}
              right={<Toggle on={s.holidaysOn[i]} onPress={() => set({ holidaysOn: s.holidaysOn.map((v, k) => (k === i ? !v : v)) })} />} />)}
          </Card>
          <Txt v="footnote">{`${s.holidaysOn.filter(Boolean).length} of 11 on`}</Txt>
        </>
      ) : (
        <>
          <Txt v="large">Home airports</Txt>
          <Txt color={C.secondary}>Where you’re happy to fly from. We include ground time in each trip.</Txt>
          <Txt v="footnote">Home</Txt>
          <Card><ListRow title="Newark, New Jersey" last right={<MapPin size={20} color={C.ink} />} /></Card>
          <Card>
            {AIRPORTS.slice(0, 3).map((a, i) => <ListRow key={a.code} title={`${a.short} (${a.code})`} sub={a.meta} last={i === 2}
              onPress={() => set({ airports: flip(s.airports, a.code) })} right={<Checkbox on={s.airports.includes(a.code)} />} />)}
          </Card>
          <Link title="Adjust radius and more airports" onPress={() => router.push('/airports')} />
        </>
      )}
    </Screen>
  );
}
