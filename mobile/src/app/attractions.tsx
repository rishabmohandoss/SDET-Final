import { router } from 'expo-router';
import { Map as MapIcon, SearchX, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ATTRACTIONS } from '../data/seed';
import { useStore } from '../data/store';
import { C } from '../theme';
import { Banner, Button, CardsSkeleton, Chip, Chips, Empty, Estimate, Header, IconButton, Photo, Row, Screen, Txt, useForced, useLoading } from '../ui';

const FILTERS = ['Food', 'History', 'Scenic', 'Art', 'Indoor'];

export default function Attractions() {
  const s = useStore();
  const loading = useLoading(700);
  const { empty, error, retry } = useForced();
  const [on, setOn] = useState<string[]>([]);
  const list = ATTRACTIONS.slice(0, 6).filter((a) => !on.length || on.some((f) => a.tags.includes(f)));
  const toggle = (f: string) => setOn(on.includes(f) ? on.filter((x) => x !== f) : [...on, f]);
  const fallback = s.demo.aiFallback || error;
  return (
    <Screen wiki="Fort_Sumter" header={<Header title="Attractions" right={<IconButton icon={MapIcon} label="Map" color={C.goldText} onPress={() => router.push('/map')} />} />}>
      <Banner tone="info" icon={Sparkles}
        title={fallback ? 'Ranked by interests and popularity' : 'Ranked by AI from map and Wikipedia data, not reviews'}
        body={fallback ? 'AI ranking is unavailable right now, so we sorted by your interests and how often places are visited.' : 'Matched to your interests: history, scenic views, food.'}
        action={error ? 'Retry' : undefined} onAction={retry} />
      <Chips scroll><Chip title="All" on={!on.length} onPress={() => setOn([])} />{FILTERS.map((f) => <Chip key={f} title={f} on={on.includes(f)} onPress={() => toggle(f)} />)}</Chips>
      {loading ? <CardsSkeleton /> : empty || !list.length ? (
        <Empty icon={SearchX} title="No attractions match" body="Nothing in Hudson matches Art and Indoor. Clear a filter to see more.">
          <Button title="Clear filters" onPress={() => { setOn([]); retry(); }} />
        </Empty>
      ) : list.map((a, i) => (
        <Pressable key={a.id} onPress={() => router.push(`/attraction/${a.id}`)} style={{ flexDirection: 'row', gap: 12, borderBottomWidth: 0.5, borderBottomColor: '#D8D5CE', paddingBottom: 14 }}>
          <Txt style={{ width: 18 }}>{i + 1}</Txt>
          <Photo wiki={a.wiki} radius={12} style={{ width: 72, height: 72 }} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="headline">{a.name}</Txt>
            <Txt v="footnote">{a.tags}</Txt>
            <Txt v="footnote" color={C.ink}>{a.blurb}</Txt>
            <Row><Txt v="footnote" color={C.ink} bold>{a.price === 'Free' ? 'Free' : `${a.price} per adult`}</Txt><Estimate /></Row>
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}
