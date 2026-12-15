import { useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChevronDown, NotebookPen, User } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { api, cancelDeferred } from '../data/api';
import { CATEGORIES, RATES } from '../data/seed';
import { set, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { back, Banner, Button, Card, Chip, Chips, Header, Input, Link, ListRow, Pill, Row, Screen, Sheet, success, Txt, useForced } from '../ui';

export default function AddExpense() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const s = useStore();
  const existing = s.expenses.find((e) => e.id === id);
  const [amount, setAmount] = useState(existing ? existing.usd.toFixed(2) : '42.00');
  const [currency, setCurrency] = useState('USD');
  const [category, setCategory] = useState(existing?.category ?? 'Food');
  const [by, setBy] = useState(existing?.by ?? 'Alex');
  const [note, setNote] = useState(existing?.title ?? 'Breakfast, Callie’s');
  const [date, setDate] = useState('Fri Nov 26, 2027');
  const [sheet, setSheet] = useState('');
  const { error, retry } = useForced();
  const number = Number(amount.replace(/,/g, '')) || 0;
  const usd = number / RATES[currency];
  const failed = error && currency !== 'USD';
  const save = () => {
    if (!number) return showToast('Enter an amount');
    if (s.demo.offline || failed) return;
    const row = { id: existing?.id ?? `e${Date.now()}`, title: note || category, usd: Math.round(usd * 100) / 100, category, by, day: existing?.day ?? 'FRI NOV 26' };
    set({ expenses: existing ? s.expenses.map((e) => (e.id === id ? row : e)) : [row, ...s.expenses] });
    if (existing) void api.updateExpense(row, { amount: number, currency }); else void api.addExpense(row, { amount: number, currency });
    success(); showToast('Expense saved'); back();
  };
  return (
    <Screen wiki="Husk_(restaurant)|Shrimp_and_grits" header={<Header title={existing ? 'Edit expense' : 'Add expense'} left={<Link title="Cancel" onPress={back} />} right={<Link title="Save" color={failed || s.demo.offline ? '#B0ADA6' : C.goldText} onPress={save} />} />}>
      <Txt v="footnote">Amount</Txt>
      <Row style={{ borderBottomWidth: 1, borderBottomColor: C.ink, paddingBottom: 8 }}>
        {currency === 'USD' ? <Txt v="large">$</Txt> : null}
        <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, fontSize: 34, fontWeight: '300', color: C.ink }} />
        <Pressable onPress={() => setSheet('currency')} hitSlop={10}><Pill icon={ChevronDown} title={currency} /></Pressable>
      </Row>
      {currency === 'USD' ? <Txt v="footnote">Trip currency is USD, so no conversion is needed. Pick another currency to see the rate and its date.</Txt>
        : failed ? <Banner title={`Couldn’t get the ${currency} rate`} body="The exchange rate service didn’t respond. Retry, or switch to USD and enter the dollar amount." action="Retry" onAction={retry} />
        : <View style={{ gap: 4 }}>
          <Row><Txt v="title2" style={{ flex: 1 }}>{`= $${usd.toFixed(2)}`}</Txt><Txt v="caption">Updated Nov 26</Txt></Row>
          <Txt v="footnote">{`1 USD = ${RATES[currency].toFixed(2)} ${currency} · rate dated Fri Nov 26, 2027`}</Txt>
        </View>}
      <Txt v="footnote">Category</Txt>
      <Chips>{CATEGORIES.map((c) => <Chip key={c} title={c} on={category === c} onPress={() => setCategory(c)} />)}</Chips>
      <Card>
        <ListRow icon={CalendarDays} title="Date" value={date} onPress={() => setSheet('date')} />
        <ListRow icon={User} title="Paid by" value={by === 'Alex' ? 'Alex (you)' : by} onPress={() => setSheet('by')} />
        <ListRow icon={NotebookPen} title="Note" value={note} onPress={() => setSheet('note')} last />
      </Card>
      {existing ? <Button kind="danger" write title="Delete expense" onPress={() => {
        const before = s.expenses;
        set({ expenses: before.filter((e) => e.id !== id) }); api.deleteExpense(id!); back(); showToast('Expense deleted', () => { cancelDeferred(`expense:${id}`); set({ expenses: before }); });
      }} /> : null}
      <Sheet open={sheet === 'currency'} title="Currency" onClose={() => setSheet('')}>
        <Card>{Object.keys(RATES).map((c, i, a) => <ListRow key={c} title={c} chevron={false} selected={c === currency} last={i === a.length - 1} onPress={() => { setCurrency(c); if (c === 'MXN') setAmount('1250.00'); setSheet(''); }} />)}</Card>
      </Sheet>
      <Sheet open={sheet === 'date'} title="Date" onClose={() => setSheet('')}>
        <Card>{['Thu Nov 25, 2027', 'Fri Nov 26, 2027', 'Sat Nov 27, 2027', 'Sun Nov 28, 2027'].map((d, i) => <ListRow key={d} title={d} chevron={false} selected={d === date} last={i === 3} onPress={() => { setDate(d); setSheet(''); }} />)}</Card>
      </Sheet>
      <Sheet open={sheet === 'by'} title="Paid by" onClose={() => setSheet('')}>
        <Card><ListRow chevron={false} title="Alex (you)" selected={by === 'Alex'} onPress={() => { setBy('Alex'); setSheet(''); }} /><ListRow chevron={false} title="Jordan" selected={by === 'Jordan'} last onPress={() => { setBy('Jordan'); setSheet(''); }} /></Card>
      </Sheet>
      <Sheet open={sheet === 'note'} title="Note" right="Done" onRight={() => setSheet('')} onClose={() => setSheet('')}>
        <Input value={note} onChangeText={setNote} placeholder="What was it?" />
      </Sheet>
    </Screen>
  );
}
