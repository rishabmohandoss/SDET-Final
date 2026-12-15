import { Plus, Search } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { useCache } from '../data/api/cache';
import { AIRPORTS } from '../data/seed';
import { api } from '../data/api';
import { set, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { back, Banner, Card, Checkbox, Header, IconButton, Input, Label, Link, ListRow, Row, Screen, tap, Txt } from '../ui';

const EXTRA = [{ code: 'BOS', name: 'Boston Logan', short: 'Boston', meta: '190 mi · 4 h' }, { code: 'IAD', name: 'Washington Dulles', short: 'Dulles', meta: '215 mi · 4 h' }, { code: 'ALB', name: 'Albany', short: 'Albany', meta: '140 mi · 2 h 40' }];

const Slider = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => {
  const [width, setWidth] = useState(1);
  const move = (x: number) => onChange(Math.round((10 + Math.max(0, Math.min(1, x / width)) * 290) / 5) * 5);
  const pan = PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => move(e.nativeEvent.locationX), onPanResponderMove: (e) => move(e.nativeEvent.locationX) });
  const pct = ((value - 10) / 290) * 100;
  return (
    <View {...pan.panHandlers} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 36, justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: C.hairline }}><View style={{ width: `${pct}%`, height: 4, backgroundColor: C.gold }} /></View>
      <View pointerEvents="none" style={{ position: 'absolute', left: `${pct}%`, marginLeft: -14, width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: C.hairline }} />
    </View>
  );
};

export default function Airports() {
  const s = useStore();
  const [city, setCity] = useState('Newark, New Jersey');
  const [selected, setSelected] = useState(s.airports);
  const [added, setAdded] = useState<typeof EXTRA>([]);
  const [query, setQuery] = useState('');
  const nearby = useCache().nearby;
  useEffect(() => {
    const t = setTimeout(() => { void api.findAirports(city, s.radius); }, 700);
    return () => clearTimeout(t);
  }, [city, s.radius]);
  const all = [...(nearby ?? AIRPORTS), ...added];
  const miles = (m: string) => parseInt(m, 10);
  const list = all.filter((a) => miles(a.meta) <= s.radius || added.includes(a) || selected.includes(a.code));
  const toggle = (code: string) => {
    if (selected.includes(code)) return setSelected(selected.filter((c) => c !== code));
    if (selected.length >= 8) return showToast('Select up to 8 airports');
    setSelected([...selected, code]);
  };
  const addFar = () => {
    const q = query.trim().toLowerCase();
    const found = EXTRA.find((a) => !added.includes(a) && (a.code.toLowerCase() === q || a.name.toLowerCase().includes(q)));
    if (!q || !found) return showToast('Try BOS, IAD or ALB');
    setAdded([...added, found]); setQuery(''); tap();
  };
  const save = () => { set({ airports: selected }); void api.updateSettings({ airports: selected }); showToast('Home airports saved'); back(); };
  return (
    <Screen header={<Header title="Home airports" right={<Link title="Save" color={selected.length ? C.goldText : '#B0ADA6'} onPress={() => selected.length && save()} />} />}>
      <Input label="Home city" value={city} onChangeText={setCity} right={<Search size={20} color={C.ink} />} />
      <Row style={{ justifyContent: 'space-between' }}><Txt v="headline">Radius</Txt><Txt v="headline">{`${s.radius} mi`}</Txt></Row>
      <Slider value={s.radius} onChange={(radius) => set({ radius })} />
      <Row style={{ justifyContent: 'space-between' }}><Txt v="caption">10 mi</Txt><Txt v="caption">300 mi</Txt></Row>
      <Row style={{ justifyContent: 'space-between' }}><Label style={{ flex: 1 }}>{`${list.length} airports in range · nearest first`}</Label><Txt v="caption" color={selected.length ? C.ink : C.error}>{`${selected.length} of 8 selected`}</Txt></Row>
      {list.length ? <Card>{list.map((a, i) => <ListRow key={a.code} title={`${a.name} (${a.code})`} sub={a.meta} last={i === list.length - 1} onPress={() => toggle(a.code)} right={<Checkbox on={selected.includes(a.code)} />} />)}</Card> : <Banner tone="info" body="No airports in this radius. Make it larger." />}
      {!selected.length ? <Txt v="footnote" color={C.error}>Select at least 1 airport to save.</Txt> : null}
      <Txt v="footnote">{`Add an airport outside ${s.radius} mi`}</Txt>
      <Input value={query} onChangeText={setQuery} placeholder="Search by name or code" right={<IconButton icon={Plus} label="Add airport" onPress={addFar} />} />
    </Screen>
  );
}
