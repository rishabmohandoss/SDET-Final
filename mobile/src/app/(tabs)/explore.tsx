import { router } from 'expo-router';
import { Check, Heart, Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DESTINATIONS } from '../../data/seed';
import { useStore } from '../../data/store';
import { C } from '../../theme';
import { Card, CardsSkeleton, Chip, Empty, HeartButton, IconButton, Photo, Row, Screen, tap, Txt, useLoading } from '../../ui';
import { toggleFavorite } from '../results';

const TILES = [['Beaches', 'Key_West'], ['Food', 'Husk_(restaurant)|Shrimp_and_grits'], ['History', 'Fort_Sumter']];

export default function Explore() {
  const s = useStore();
  const loading = useLoading();
  const [scope, setScope] = useState('Domestic');
  const [tag, setTag] = useState('');
  const list = DESTINATIONS.filter((d) => d.scope === scope && (!tag || d.tags.includes(tag)) && d.id !== 'hudson');
  return (
    <Screen tabs wiki="Charleston,_South_Carolina">
      <Row style={{ paddingTop: 8 }}><Txt v="large" style={{ flex: 1 }}>Explore</Txt><IconButton icon={Heart} label="Favorites" onPress={() => router.push('/favorites')} /></Row>
      <Pressable onPress={() => router.push('/search')}><Card><Row style={{ height: 50, paddingHorizontal: 16 }}><Search size={20} color={C.secondary} /><Txt color={C.secondary}>Search places</Txt></Row></Card></Pressable>
      <Row><Txt v="headline" style={{ flex: 1 }}>Browse by</Txt><Chip title="Domestic" on={scope === 'Domestic'} onPress={() => setScope('Domestic')} /><Chip title="International" on={scope === 'International'} onPress={() => setScope('International')} /></Row>
      <Row gap={12}>
        {TILES.map(([name, wiki]) => (
          <Pressable key={name} style={{ flex: 1, gap: 6 }} onPress={() => { tap(); setTag(tag === name ? '' : name); }}>
            <Photo wiki={wiki} radius={12} style={{ aspectRatio: 1, borderWidth: 2, borderColor: tag === name ? C.gold : 'transparent' }}>
              {tag === name ? <View style={{ position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Check size={14} color={C.ink} /></View> : null}
            </Photo>
            <Txt v="caption" color={C.ink}>{name}</Txt>
          </Pressable>
        ))}
      </Row>
      <Txt v="title2">Late fall · Southeast</Txt>
      {loading ? <CardsSkeleton /> : list.length ? list.map((d) => (
        <Pressable key={d.id} onPress={() => router.push(`/destination/${d.id}`)}>
          <Photo wiki={d.wiki} scrim radius={16} style={{ height: 214 }}>
            <View style={{ flex: 1, padding: 12, justifyContent: 'space-between' }}>
              <View style={{ alignItems: 'flex-end' }}><HeartButton on={s.favorites.includes(d.id)} onPress={() => toggleFavorite(d.id, s.favorites)} /></View>
              <View style={{ padding: 4 }}><Txt v="title2" color="#fff">{d.name}</Txt><Txt v="footnote" color="#fff">{`${d.region} · ${d.cost} · ${d.tags.slice(0, 2).join(', ')}`}</Txt></View>
            </View>
          </Photo>
        </Pressable>
      )) : <Empty icon={Search} title="No places match" body="Try another filter." />}
    </Screen>
  );
}
