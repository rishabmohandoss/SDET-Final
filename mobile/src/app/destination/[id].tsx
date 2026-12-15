import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../data/api';
import { useCache } from '../../data/api/cache';
import { destination } from '../../data/seed';
import { money, setDemo, useStore } from '../../data/store';
import { C } from '../../theme';
import { back, Banner, Button, Card, Chip, Chips, Estimate, HeartButton, IconButton, Link, Photo, Pill, Row, Screen, Skeleton, Txt, useForced, useLoading } from '../../ui';
import { toggleFavorite } from '../results';

export default function Destination() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = destination(id);
  const s = useStore();
  const visa = useCache().visa?.[d.id];
  useEffect(() => { void api.getVisaNote(d.id); }, [d.id]);
  const insets = useSafeAreaInsets();
  const loading = useLoading(600);
  const { error } = useForced();
  const [refreshed, setRefreshed] = useState(false);
  const stale = error && !refreshed;
  const limited = d.id === 'hudson';
  const international = d.scope === 'International';
  const refresh = () => { setRefreshed(true); setDemo({ force: 'none' }); };
  const heights = [30, 34, 52, 70, 80, 62, 46, 46, 64, 82, 74, 44];
  return (
    <View style={{ flex: 1 }}>
      <Screen pad={false} wiki={d.wiki} onRefresh={refresh}
        footer={loading ? undefined : <>
          <Row><View style={{ flex: 1 }}>
            <Txt v="footnote">{limited ? 'Nov 25–28 · 2 adults · drive, no flights' : international ? 'Nov 25–28 · 2 adults · EWR → MEX' : 'Thu Nov 25 – Sun Nov 28 · 2 adults'}</Txt>
            <Row><Txt v="headline">{`About ${money(d.price)}`}</Txt><Estimate /></Row>
            {stale ? <Txt v="caption">Updated Nov 30</Txt> : null}
          </View>{limited ? null : <Link title="See attractions" onPress={() => router.push('/attractions')} />}</Row>
          <Button title="Plan this trip" onPress={() => router.push(`/create-trip?id=${d.id}`)} />
        </>}>
        {loading ? <Skeleton h={300} r={0} /> : <Photo wiki={d.wiki} style={{ height: 300 }} />}
        <View style={{ paddingHorizontal: 24, gap: 14 }}>
          {loading ? <><Skeleton w="50%" h={34} /><Skeleton w="70%" /><Skeleton h={90} r={12} /><Skeleton /><Skeleton /><Skeleton w="60%" /></> : <>
            <View>
              <Row><Txt v="large">{d.name}</Txt>{limited ? <Pill title="Limited data" /> : null}</Row>
              <Txt v="footnote">{international ? `${d.region} · ${d.cost} · ${d.tags.join(', ')}` : `${d.region}, United States`}</Txt>
            </View>
            {stale ? <Banner tone="info" title="This page is 9 days old" body="Summary and cost level were last updated Nov 30. Pull down to refresh." action="Refresh" onAction={refresh} /> : null}
            {limited ? <Banner tone="info" body="We have little data for this place: no comfort-by-month, no cost level, and fewer attractions. Estimates use state averages." /> : null}
            {international ? <Card style={{ padding: 16, gap: 8 }}>
              <Txt v="headline">Passport and entry</Txt>
              <Txt>{visa ?? (d.id === 'lisbon' ? 'US citizens need a passport valid for the stay. Short tourist visits usually need no visa.' : 'US citizens need a valid passport book. Tourist stays of up to 180 days usually need no visa.')}</Txt>
              <Txt v="footnote">Entry rules change. Confirm with the official source before you book.</Txt>
              <Link title="travel.state.gov" onPress={() => Linking.openURL('https://travel.state.gov')} />
              <Txt v="caption">Last checked Dec 1, 2026</Txt>
            </Card> : null}
            {limited || international ? null : <>
              <Chips><Chip small title={`${d.cost} · moderate`} />{d.tags.map((t) => <Chip key={t} small title={t} />)}</Chips>
              <Row style={{ justifyContent: 'space-between' }}><Txt v="headline">Comfort by month</Txt><Txt v="caption">Nov highlighted</Txt></Row>
              <Row gap={6} style={{ alignItems: 'flex-end', height: 100 }}>
                {heights.map((h, i) => (
                  <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                    <View style={{ alignSelf: 'stretch', height: h, backgroundColor: i === 10 ? C.gold : '#E3E0DA', borderRadius: 3 }} />
                    <Txt v="caption" bold={i === 10} color={i === 10 ? C.ink : C.secondary}>{'JFMAMJJASOND'[i]}</Txt>
                  </View>
                ))}
              </Row>
            </>}
            <Txt>{d.summary}</Txt>
            <Txt v="caption">From Wikipedia · CC BY-SA 4.0</Txt>
            {d.id === 'charleston' ? <Banner tone="gold" body="Thanksgiving Day, Thu Nov 25, is a holiday here too. Some sites close and restaurants book early." /> : null}
          </>}
        </View>
      </Screen>
      <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconButton filled icon={ChevronLeft} label="Back" onPress={back} />
        <HeartButton on={s.favorites.includes(d.id)} onPress={() => toggleFavorite(d.id, s.favorites)} />
      </View>
    </View>
  );
}
