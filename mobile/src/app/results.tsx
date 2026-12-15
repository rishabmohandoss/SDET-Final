import { router } from 'expo-router';
import { ArrowUpDown, Check, RefreshCw, SearchX, SlidersHorizontal, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { api } from '../data/api';
import { useCache } from '../data/api/cache';
import { destination } from '../data/seed';
import { money, set, setDemo, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { Banner, Card, CardsSkeleton, Chip, Chips, Empty, Estimate, Header, HeartButton, IconButton, ListRow, Photo, Row, Screen, Sheet, Txt, useForced, useLoading } from '../ui';

const OPTIONS = [
  { id: 'charleston', code: 'EWR → CHS', there: 'about 3.5 at destination', why: ['Short nonstop, so more time there', 'Strong on food and history'] },
  { id: 'mexico-city', code: 'EWR → MEX', there: 'about 3 at destination', why: ['Lowest total of your options', 'Passport required'] },
  { id: 'new-orleans', code: 'EWR → MSY', there: 'about 3 at destination', why: ['Holiday hotel rates are high', 'Best match for food'] },
  { id: 'savannah', code: 'EWR → SAV', there: 'about 3 at destination', why: ['Walkable squares', 'Mild late November weather'] },
];
export const toggleFavorite = (id: string, current: string[]) => {
  const on = current.includes(id);
  void api.toggleFavorite(id);
  set((s) => ({ favorites: on ? s.favorites.filter((f) => f !== id) : [...s.favorites, id], favoriteDates: { ...s.favoriteDates, [id]: 'Dec 9' } }));
  showToast(on ? 'Removed from Favorites' : 'Saved to Favorites');
};

export default function Results() {
  const s = useStore();
  const loading = useLoading(900);
  const { empty, error, retry } = useForced();
  const [sort, setSort] = useState('Best match');
  const [sheet, setSheet] = useState('');
  const [within, setWithin] = useState(false);
  const live = useCache().results;
  useEffect(() => { void api.searchTrips(); }, []);
  const p = s.profile;
  const limit = p.budgetType === 'Flexible' ? p.budget * (1 + p.flexPct / 100) : p.budget;
  let list = OPTIONS.map((o) => ({ ...o, d: { ...destination(o.id), price: live?.find((r) => r.id === o.id)?.price ?? destination(o.id).price } }));
  list = list.filter((o) => o.d.price <= (within ? p.budget : limit) && (p.placeMode === 'Flexible' || o.id === 'charleston'));
  if (sort === 'Lowest total') list = [...list].sort((a, b) => a.d.price - b.d.price);
  const chips = ['Nov 25–28', `${p.travelers} adults`, `${money(p.budget)} ${p.budgetType.toLowerCase()}`, s.airports.join(' ')];
  return (
    <Screen wiki="Rainbow_Row|Charleston,_South_Carolina" header={<Header title="Trip options" right={<Pressable onPress={() => router.push('/plan')}><Txt color={C.goldText} bold>Edit</Txt></Pressable>} />}>
      <Chips scroll>{chips.map((c) => <Chip key={c} small title={c} onPress={() => router.push('/plan')} />)}</Chips>
      {loading ? <CardsSkeleton /> : empty || !list.length ? (
        <Empty icon={SearchX} title="No trips fit these settings" body={`Nothing came in under ${money(p.budget)} from ${s.airports.join(', ')} for Nov 25–28.`}>
          <Txt v="footnote">Try one of these</Txt>
          <Chips>
            <Chip title="Budget $3,500" onPress={() => { set({ profile: { ...p, budget: 3500 } }); setDemo({ force: 'none' }); }} />
            <Chip title="Add PHL airport" onPress={() => { set({ airports: [...new Set([...s.airports, 'PHL'])] }); setDemo({ force: 'none' }); }} />
            <Chip title="Use flexible dates" onPress={() => { set({ profile: { ...p, dateMode: 'Flexible', placeMode: 'Flexible' } }); setDemo({ force: 'none' }); }} />
          </Chips>
        </Empty>
      ) : (
        <>
          {error ? <Banner title="Couldn’t update prices" body="Estimates are from yesterday at 6:10 PM. They may be off by a little." action="Retry" onAction={retry} /> : null}
          <Row>
            <Txt v="caption" bold color={C.goldText} style={{ flex: 1 }}>{`FIND A PLACE · ${list.length} OPTIONS`}</Txt>
            <Pressable onPress={() => setSheet('sort')}><Row gap={4}><ArrowUpDown size={18} color={C.ink} /><Txt bold>{sort}</Txt></Row></Pressable>
            <IconButton icon={SlidersHorizontal} label="Filters" onPress={() => setSheet('filter')} />
          </Row>
          <Row><Estimate /><Txt v="caption" style={{ flex: 1 }}>Totals for 2 from formulas, not live fares.</Txt><RefreshCw size={12} color={C.secondary} /><Txt v="caption">{error ? 'Updated yesterday' : 'Updated 9:12 AM'}</Txt></Row>
          {list.map((o) => {
            const over = o.d.price - p.budget;
            return (
              <Pressable key={o.id} onPress={() => router.push(`/destination/${o.id}`)} style={{ gap: 6, marginBottom: 8 }}>
                <Photo wiki={o.d.wiki} radius={16} style={{ height: 188 }}>
                  <View style={{ position: 'absolute', right: 12, bottom: 12 }}><HeartButton on={s.favorites.includes(o.id)} onPress={() => toggleFavorite(o.id, s.favorites)} /></View>
                </Photo>
                <Row><Txt v="headline" style={{ flex: 1 }}>{o.d.label}</Txt><Txt v="headline">{money(o.d.price)}</Txt></Row>
                <Txt v="footnote">Thu Nov 25 – Sun Nov 28, 2027</Txt>
                <Txt v="footnote">{`4 days off · ${o.there} · 1 PTO · ${o.code}`}</Txt>
                <Row gap={6} style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderColor: over > 0 ? C.error : C.goldTint, backgroundColor: over > 0 ? 'transparent' : C.goldTint }}>
                  {over > 0 ? <TriangleAlert size={12} color={C.error} /> : <Check size={12} color={C.goldText} />}
                  <Txt v="caption" color={over > 0 ? C.error : C.goldText}>{over > 0 ? `${money(over)} over · within ${p.flexPct}%` : `Within ${money(p.budget)}`}</Txt>
                </Row>
                {o.why.map((w) => <Txt key={w} v="footnote" color={C.ink}>{`· ${w}`}</Txt>)}
              </Pressable>
            );
          })}
        </>
      )}
      <Sheet open={sheet === 'sort'} title="Sort" onClose={() => setSheet('')}>
        <Card>{['Best match', 'Lowest total'].map((o, i) => <ListRow key={o} title={o} chevron={false} selected={sort === o} last={i === 1} onPress={() => { setSort(o); setSheet(''); }} />)}</Card>
      </Sheet>
      <Sheet open={sheet === 'filter'} title="Filter" onClose={() => setSheet('')}>
        <Card>
          <ListRow chevron={false} title={`Include up to ${p.flexPct}% over budget`} selected={!within} onPress={() => { setWithin(false); setSheet(''); }} />
          <ListRow chevron={false} title={`Only within ${money(p.budget)}`} selected={within} last onPress={() => { setWithin(true); setSheet(''); }} />
        </Card>
      </Sheet>
    </Screen>
  );
}
