import { Luggage, Plus, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { api, cancelDeferred } from '../data/api';
import { canEdit, getState, set, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { Banner, Button, Checkbox, Empty, Header, IconButton, Input, Label, Progress, Row, Screen, tap, Txt, useForced } from '../ui';

const SUGGESTIONS = ['Rain shell', 'Reusable water bottle', 'Portable umbrella'];

export default function Packing() {
  const s = useStore();
  const { empty } = useForced();
  const edit = canEdit(s) && !s.demo.offline;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const items = empty ? [] : s.packing;
  const packed = items.filter((i) => i.packed).length;
  const pct = items.length ? Math.round((packed / items.length) * 100) : 0;
  const groups = ['Documents', 'Clothes', 'Toiletries', 'Electronics', 'Other', 'Added by you'].filter((g) => items.some((i) => i.group === g));
  const add = (value: string, suggested = false, group = 'Added by you') => {
    const item = { id: `p${Date.now()}${value}`, group, text: value, packed: false, suggested };
    set((x) => ({ packing: [...x.packing, item] }));
    void api.addPackingItem(item);
  };
  const suggest = async () => {
    setBusy(true);
    const [live] = await Promise.all([api.suggestPackingItems(), new Promise((r) => setTimeout(r, 1100))]);
    setBusy(false);
    const list = live ?? SUGGESTIONS.map((text) => ({ group: 'Other', text }));
    const fresh = list.filter((x) => !getState().packing.some((p) => p.text === x.text));
    fresh.forEach((x) => add(x.text, true, x.group));
    showToast(fresh.length ? `Added ${fresh.length} suggestions` : 'You already have every suggestion');
  };
  return (
    <Screen wiki="Rainbow_Row|Charleston,_South_Carolina" header={<Header title="Packing" />}>
      {canEdit(s) ? null : <Banner tone="info" body="Viewers can see the list but not check items." />}
      <View style={{ gap: 8 }}>
        <Row><Txt v="headline" style={{ flex: 1 }}>{`${packed} of ${items.length} packed`}</Txt><Txt v="footnote">{`${pct}%`}</Txt></Row>
        <Progress value={pct} />
      </View>
      {!items.length ? <Empty icon={Luggage} title="Your list is empty" body="Add items or let us suggest some." /> : groups.map((g) => {
        const list = items.filter((i) => i.group === g);
        return (
          <View key={g}>
            <Label style={{ marginBottom: 4 }}>{`${g} · ${list.filter((i) => i.packed).length} of ${list.length}`}</Label>
            {list.map((item) => (
              <Pressable key={item.id} disabled={!edit} onPress={() => { tap(); set((x) => ({ packing: x.packing.map((p) => (p.id === item.id ? { ...p, packed: !p.packed } : p)) })); void api.togglePackingItem(item.id); }}
                onLongPress={() => { const before = s.packing; set({ packing: before.filter((p) => p.id !== item.id) }); api.deletePackingItem(item.id); showToast('Item removed', () => { cancelDeferred(`pack:${item.id}`); set({ packing: before }); }); }}>
                <Row gap={12} style={{ minHeight: 48, borderBottomWidth: 0.5, borderBottomColor: '#D8D5CE' }}>
                  <Checkbox on={item.packed} />
                  <Txt style={{ flex: 1, textDecorationLine: item.packed ? 'line-through' : 'none' }} color={item.packed ? C.secondary : C.ink}>{item.text}</Txt>
                  {item.suggested ? <Txt v="caption">Suggested</Txt> : null}
                </Row>
              </Pressable>
            ))}
          </View>
        );
      })}
      {canEdit(s) ? <>
        <Input value={text} onChangeText={setText} placeholder="Add an item" right={<IconButton icon={Plus} label="Add item" onPress={() => { if (text.trim() && edit) { add(text.trim()); setText(''); showToast('Item added'); } }} />} />
        <Button kind="secondary" write icon={Sparkles} title="Suggest items" loading={busy} onPress={suggest} />
      </> : null}
    </Screen>
  );
}
