import { router } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { attraction, destination } from '../data/seed';
import { api } from '../data/api';
import { set, showToast, useStore } from '../data/store';
import { Button, Empty, Header, HeartButton, Photo, Screen, Segmented, Txt, useForced } from '../ui';

export default function Favorites() {
  const s = useStore();
  const { empty } = useForced();
  const [tab, setTab] = useState('Destinations');
  const places = tab === 'Destinations';
  const items = empty ? [] : places
    ? s.favorites.map((id) => destination(id)).map((d) => ({ id: d.id, title: d.label, wiki: d.wiki, sub: `Saved ${s.favoriteDates[d.id] ?? 'Dec 9'} · ${d.cost} · ${d.tags.slice(0, 2).join(', ')}`, path: `/destination/${d.id}` }))
    : s.favAttractions.map((id) => attraction(id)).map((a) => ({ id: a.id, title: a.name, wiki: a.wiki, sub: a.tags, path: `/attraction/${a.id}` }));
  const remove = (id: string) => {
    const key = places ? 'favorites' : 'favAttractions';
    const before = s[key];
    set({ [key]: before.filter((x) => x !== id) });
    if (places) void api.toggleFavorite(id);
    showToast('Removed from Favorites', () => { set({ [key]: before }); if (places) void api.toggleFavorite(id); });
  };
  return (
    <Screen wiki="Alfama|Lisbon" header={<Header title="Favorites" />}>
      <Segmented options={['Destinations', 'Attractions']} value={tab} onChange={setTab} />
      {items.length ? items.map((it) => (
        <Pressable key={it.id} onPress={() => router.push(it.path as never)} style={{ gap: 6 }}>
          <Photo wiki={it.wiki} radius={16} style={{ height: 172 }}>
            <View style={{ position: 'absolute', right: 12, bottom: 12 }}><HeartButton on onPress={() => remove(it.id)} /></View>
          </Photo>
          <Txt v="headline">{it.title}</Txt>
          <Txt v="footnote">{it.sub}</Txt>
        </Pressable>
      )) : (
        <Empty icon={Heart} title={`No saved ${tab.toLowerCase()} yet`} body={`Tap the heart on any ${places ? 'destination' : 'attraction'} to keep it here for later trips.`}>
          <Button kind="secondary" title={`Browse ${tab.toLowerCase()}`} onPress={() => router.push(places ? '/explore' : '/attractions')} />
        </Empty>
      )}
    </Screen>
  );
}
