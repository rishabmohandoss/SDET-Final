import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Month } from '../calendar';
import { HOLIDAYS } from '../data/seed';
import { set, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { Card, Header, Input, Label, Link, ListRow, Row, Screen, Segmented, Sheet, Toggle, Txt } from '../ui';

export default function HolidayCalendar() {
  const s = useStore();
  const [tab, setTab] = useState('Calendar');
  const [adding, setAdding] = useState(false);
  const [rule, setRule] = useState(false);
  const [name, setName] = useState('Product launch');
  const [range, setRange] = useState<[number, number]>([8, 12]);
  const results = () => router.push('/results');
  const pick = (d: number) => setRange(d < range[0] || range[1] !== range[0] ? [d, d] : [range[0], d]);
  const on = s.holidaysOn.filter(Boolean).length;
  return (
    <Screen wiki="Acadia_National_Park" header={<Header title="Holiday calendar" />}>
      <Segmented options={['Calendar', 'Holidays']} value={tab} onChange={setTab} />
      {tab === 'Calendar' ? (
        <>
          <Row gap={14}>
            <Row gap={6}><View style={{ width: 14, height: 3, backgroundColor: C.gold }} /><Txt v="caption">Window</Txt></Row>
            <Txt v="caption">• Holiday</Txt>
            <Row gap={4}><Txt v="caption" bold color={C.goldText}>P</Txt><Txt v="caption">PTO day</Txt></Row>
            <Row gap={4}><Txt v="caption" bold color={C.ink}>Bold</Txt><Txt v="caption">Free day</Txt></Row>
          </Row>
          <Month year={2027} month={10} bands={[[11, 14], [25, 28]]} holidays={[11, 25]} pto={[12, 26]} onBand={results} />
          {[['Thu Nov 11 · Veterans Day', '4 days · 1 PTO'], ['Thu Nov 25 · Thanksgiving Day', '4 days · 1 PTO']].map(([a, b]) => (
            <Row key={a}><Txt v="footnote" style={{ flex: 1 }}>{a}</Txt><Txt v="footnote" color={C.goldText}>{b}</Txt></Row>
          ))}
          <Month year={2027} month={11} bands={[[24, 26]]} holidays={[24]} onBand={results} />
        </>
      ) : (
        <>
          <Label>{`Federal holidays 2027 · ${on} of 11 on`}</Label>
          <Card>{HOLIDAYS.map((h, i) => <ListRow key={h.name} title={h.name} sub={h.date} last={i === HOLIDAYS.length - 1}
            right={<Toggle on={s.holidaysOn[i]} onPress={() => { set({ holidaysOn: s.holidaysOn.map((v, k) => (k === i ? !v : v)) }); showToast('Windows updated'); }} />} />)}</Card>
          <Label>Observance</Label>
          <Card><ListRow last title="When a holiday is on a weekend" value={s.observance} onPress={() => setRule(true)} /></Card>
          <Row style={{ justifyContent: 'space-between' }}><Label>Blackout dates</Label><Link icon={Plus} title="Add" onPress={() => setAdding(true)} /></Row>
          <Card>
            {s.blackouts.length ? s.blackouts.map((b, i) => <ListRow key={b.name + i} title={b.name} sub={b.range} last={i === s.blackouts.length - 1}
              right={<Link title="Remove" onPress={() => set({ blackouts: s.blackouts.filter((_, k) => k !== i) })} />} />) : <ListRow last title="No blackout dates" />}
          </Card>
        </>
      )}
      <Sheet open={adding} title="Add blackout" right="Save" onClose={() => setAdding(false)} onRight={() => {
        set({ blackouts: [...s.blackouts, { name: name || 'Blackout', range: `Mar ${range[0]} – Mar ${range[1]}` }] });
        setAdding(false);
      }}>
        <Input label="Name" value={name} onChangeText={setName} />
        <Month year={2027} month={2} bands={[range]} onDay={pick} />
        <Txt v="footnote">{`Mar ${range[0]} – Mar ${range[1]} · windows touching these dates are hidden`}</Txt>
      </Sheet>
      <Sheet open={rule} title="Observance" onClose={() => setRule(false)}>
        <Card>{['Use the federal rule', 'Do not shift weekend holidays'].map((o, i) => <ListRow key={o} title={o} chevron={false} selected={s.observance === o} last={i === 1} onPress={() => { set({ observance: o }); setRule(false); }} />)}</Card>
      </Sheet>
    </Screen>
  );
}
