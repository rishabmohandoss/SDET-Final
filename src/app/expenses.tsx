import { router } from 'expo-router';
import { ChevronDown, Plus, ReceiptText } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { CATEGORIES } from '../data/seed';
import { canEdit, money, useStore } from '../data/store';
import { C } from '../theme';
import { Banner, Card, Empty, Header, IconButton, Label, ListRow, Pill, Row, Screen, Sheet, Txt, useForced } from '../ui';

export default function Expenses() {
  const s = useStore();
  const { empty } = useForced();
  const edit = canEdit(s);
  const [category, setCategory] = useState('');
  const [member, setMember] = useState('');
  const [sheet, setSheet] = useState('');
  const rows = empty ? [] : s.expenses.filter((e) => (!category || e.category === category) && (!member || e.by === member));
  const days = [...new Set(rows.map((e) => e.day))];
  const chip = (label: string, key: string) => <Pressable onPress={() => setSheet(key)} hitSlop={8}><Pill icon={ChevronDown} title={label} /></Pressable>;
  const options = sheet === 'category' ? CATEGORIES : ['Alex', 'Jordan'];
  return (
    <Screen header={<Header title="Expenses" right={edit ? <IconButton icon={Plus} label="Add expense" color={C.goldText} onPress={() => router.push('/add-expense')} /> : undefined} />}>
      {edit ? null : <Banner tone="info" body="You’re a viewer on this trip, so you can’t add or edit expenses. Ask Alex for editor access." />}
      <View><Txt v="footnote">{`${rows.length} expenses · ${member || 'all members'}`}</Txt><Txt v="large">{money(rows.reduce((n, e) => n + e.usd, 0))}</Txt></View>
      <Row>{chip(category || 'Category', 'category')}{chip(member || 'Member', 'member')}{chip('Date', 'date')}</Row>
      {days.length ? days.map((day) => {
        const list = rows.filter((e) => e.day === day);
        return (
          <View key={day} style={{ gap: 8 }}>
            <Label>{`${day} · ${money(list.reduce((n, e) => n + e.usd, 0))}`}</Label>
            <Card>{list.map((e, i) => {
              const mine = s.demo.role === 'Owner' || (s.demo.role === 'Editor' && e.by === 'Jordan');
              return <ListRow key={e.id} title={e.title} sub={`${e.category} · ${e.by}`} last={i === list.length - 1} right={<Txt v="headline">{money(e.usd)}</Txt>} chevron={mine} onPress={mine ? () => router.push(`/add-expense?id=${e.id}`) : undefined} />;
            })}</Card>
          </View>
        );
      }) : <Empty icon={ReceiptText} title="No expenses" body="Nothing matches these filters." />}
      <Sheet open={sheet === 'category' || sheet === 'member'} title={sheet === 'category' ? 'Category' : 'Member'} onClose={() => setSheet('')}>
        <Card>{['', ...options].map((o, i) => <ListRow key={o} title={o || 'All'} chevron={false} selected={(sheet === 'category' ? category : member) === o} last={i === options.length}
          onPress={() => { if (sheet === 'category') setCategory(o); else setMember(o); setSheet(''); }} />)}</Card>
      </Sheet>
      <Sheet open={sheet === 'date'} title="Date" onClose={() => setSheet('')}><Txt v="footnote">Expenses are grouped by date, newest first.</Txt></Sheet>
    </Screen>
  );
}
