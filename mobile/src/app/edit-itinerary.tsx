import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronUp, CircleMinus, Lock, LockOpen, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { api } from '../data/api';
import { DAYS, type Stop } from '../data/seed';
import { set, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { back, Button, Card, Header, Link, ListRow, Row, Screen, Segmented, Sheet, success, tap, Txt } from '../ui';

export default function EditItinerary() {
  const s = useStore();
  const params = useLocalSearchParams<{ day?: string }>();
  const [day, setDay] = useState(Number(params.day ?? 0));
  const [draft, setDraft] = useState<Stop[][]>(s.itinerary);
  const [moving, setMoving] = useState<Stop | null>(null);
  const stops = draft[day];
  const update = (list: Stop[]) => setDraft(draft.map((d, i) => (i === day ? list : d)));
  const shift = (i: number, by: number) => {
    const list = [...stops];
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    tap(); update(list);
  };
  const remove = (id: string) => {
    const before = draft;
    update(stops.filter((x) => x.id !== id));
    showToast('Activity removed', () => setDraft(before));
  };
  const move = (to: number) => {
    setDraft(draft.map((d, i) => (i === to ? [...d.filter((x) => x.id !== moving!.id), moving!] : d.filter((x) => x.id !== moving!.id))));
    setMoving(null);
    showToast(`Moved to Day ${to + 1}`);
  };
  return (
    <Screen header={<Header title={`Edit day ${day + 1}`} left={<Link title="Cancel" onPress={back} />} right={<Link title="Save" onPress={() => { success(); void api.editItinerary(s.itinerary, draft); set({ itinerary: draft }); showToast('Itinerary saved'); back(); }} />} />}>
      <Segmented options={DAYS} value={DAYS[day]} onChange={(v) => setDay(DAYS.indexOf(v))} />
      {stops.map((st, i) => (
        <Pressable key={st.id} onLongPress={() => { tap(); setMoving(st); }} style={{ borderRadius: 12, borderWidth: 1, borderColor: st.locked ? C.gold : 'transparent', backgroundColor: st.locked ? C.goldTint : 'transparent', borderBottomColor: st.locked ? C.gold : C.hairline }}>
          <Row gap={10} style={{ minHeight: 64, paddingHorizontal: 8 }}>
            <Pressable accessibilityLabel="Remove" hitSlop={8} onPress={() => remove(st.id)}><CircleMinus size={22} color={C.error} strokeWidth={1.5} /></Pressable>
            <View style={{ flex: 1 }}><Txt v="headline">{st.title}</Txt><Txt v="footnote">{st.locked ? 'Locked · stays when you regenerate' : `${st.time} · ${st.meta.split(' · ')[0]}`}</Txt></View>
            <Pressable accessibilityLabel="Lock" hitSlop={8} onPress={() => { tap(); update(stops.map((x) => (x.id === st.id ? { ...x, locked: !x.locked } : x))); }}>
              {st.locked ? <Lock size={20} color={C.ink} /> : <LockOpen size={20} color={C.secondary} />}
            </Pressable>
            <View>
              <Pressable accessibilityLabel="Move up" hitSlop={4} onPress={() => shift(i, -1)}><ChevronUp size={20} color={i ? C.ink : C.hairline} /></Pressable>
              <Pressable accessibilityLabel="Move down" hitSlop={4} onPress={() => shift(i, 1)}><ChevronDown size={20} color={i < stops.length - 1 ? C.ink : C.hairline} /></Pressable>
            </View>
          </Row>
        </Pressable>
      ))}
      <Txt v="footnote">Long-press a row to move it to another day. Locked items keep their time and day when you regenerate.</Txt>
      <Button kind="secondary" icon={Plus} title="Add activity" onPress={() => { set({ itinerary: draft }); router.push('/attractions'); }} />
      <Sheet open={!!moving} title="Move to day" onClose={() => setMoving(null)}>
        <Card>{DAYS.map((d, i) => <ListRow key={d} title={`Day ${i + 1} · ${d}`} selected={i === day} chevron={false} last={i === 3} onPress={() => move(i)} />)}</Card>
      </Sheet>
    </Screen>
  );
}
