import { router } from 'expo-router';
import { CircleX, Clock, SearchX, SlidersHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DESTINATIONS } from '../data/seed';
import { C } from '../theme';
import { back, Card, Chip, Chips, Empty, Input, Label, Link, ListRow, Row, Screen, Segmented, Sheet, Txt } from '../ui';

const NONE = { scope: 'Any', region: '', interests: [] as string[], cost: '' };

export default function DestinationSearch() {
  const [query, setQuery] = useState('char');
  const [sheet, setSheet] = useState(false);
  const [f, setF] = useState({ ...NONE, scope: 'Domestic', region: 'Southeast' });
  const q = query.trim().toLowerCase();
  const results = DESTINATIONS.filter((d) => (!q || d.label.toLowerCase().includes(q))
    && (f.scope === 'Any' || d.scope === f.scope) && (!f.region || d.area === f.region)
    && (!f.interests.length || f.interests.some((i) => d.tags.includes(i))) && (!f.cost || d.cost === f.cost));
  const count = [f.scope !== 'Any', !!f.region, f.interests.length > 0, !!f.cost].filter(Boolean).length;
  const open = (id: string) => router.push(`/destination/${id}`);
  return (
    <Screen header={<Row style={{ justifyContent: 'flex-end', paddingHorizontal: 24 }}><Link title="Cancel" onPress={back} /></Row>}>
      <Input value={query} onChangeText={setQuery} placeholder="Search places" right={query ? <Pressable accessibilityLabel="Clear" onPress={() => setQuery('')} hitSlop={12}><CircleX size={20} color={C.secondary} /></Pressable> : null} />
      <Row style={{ justifyContent: 'space-between' }}><Label>{`${results.length} results`}</Label><Link icon={SlidersHorizontal} color={C.ink} title={count ? `Filters · ${count}` : 'Filters'} onPress={() => setSheet(true)} /></Row>
      {results.length ? <Card>{results.map((d, i) => <ListRow key={d.id} title={d.label} sub={`${d.cost} · Best ${d.best} · ${d.tags.slice(0, 2).join(', ')}`} last={i === results.length - 1} onPress={() => open(d.id)} />)}</Card>
        : <Empty icon={SearchX} title="No places match" body="Try a shorter name or clear a filter." />}
      <Label>Recent</Label>
      <Card>{['Mexico City', 'Savannah'].map((r, i) => <ListRow key={r} icon={Clock} title={r} chevron={false} last={i === 1} onPress={() => { setQuery(r); setF(NONE); }} />)}</Card>
      <Sheet open={sheet} title="Filters" left="Reset" right={`Show ${results.length}`} onClose={() => { setF(NONE); }} onRight={() => setSheet(false)}>
        <Label>Scope</Label>
        <Segmented options={['Any', 'Domestic', 'International']} value={f.scope} onChange={(scope) => setF({ ...f, scope })} />
        <Label>Region</Label>
        <Chips>{['Northeast', 'Southeast', 'West', 'Midwest'].map((r) => <Chip key={r} title={r} on={f.region === r} onPress={() => setF({ ...f, region: f.region === r ? '' : r })} />)}</Chips>
        <Label>Interests</Label>
        <Chips>{['Food', 'History', 'Scenic', 'Beaches'].map((i) => <Chip key={i} title={i} on={f.interests.includes(i)} onPress={() => setF({ ...f, interests: f.interests.includes(i) ? f.interests.filter((x) => x !== i) : [...f.interests, i] })} />)}</Chips>
        <Label>Cost level</Label>
        <Segmented options={['$', '$$', '$$$', '$$$$']} value={f.cost} onChange={(cost) => setF({ ...f, cost: f.cost === cost ? '' : cost })} />
        <View />
      </Sheet>
    </Screen>
  );
}
