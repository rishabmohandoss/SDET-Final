import { ArrowUpDown, ChevronDown, Info, RefreshCw } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { api } from '../data/api';
import { useCache } from '../data/api/cache';
import { RATES as SAMPLE_RATES } from '../data/seed';
import { C } from '../theme';
import { Banner, Card, Header, IconButton, ListRow, Pill, Row, Screen, Sheet, Txt, useForced } from '../ui';

export default function Currency() {
  const [amount, setAmount] = useState('100.00');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('MXN');
  const [pick, setPick] = useState<'' | 'from' | 'to'>('');
  const { error, retry } = useForced();
  const cache = useCache();
  const RATES: Record<string, number> = { ...SAMPLE_RATES, ...cache.rates };
  const n = Number(amount.replace(/,/g, '')) || 0;
  useEffect(() => { Object.keys(SAMPLE_RATES).filter((c) => c !== 'USD').forEach((c) => { void api.getCurrencyRate(c); }); }, []);
  useEffect(() => {
    if (from === 'USD' || !n) return;
    const t = setTimeout(() => { void api.convertAmount(n, from); }, 600);
    return () => clearTimeout(t);
  }, [n, from]);
  const rate = RATES[to] / RATES[from];
  const viaServer = from !== 'USD' && cache.converted?.key === `${n}|${from}` ? cache.converted.usd * RATES[to] : undefined;
  const value = viaServer ?? n * rate;
  const chip = (code: string, side: 'from' | 'to') => <Pressable onPress={() => setPick(side)} hitSlop={10}><Pill icon={ChevronDown} title={code} /></Pressable>;
  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <Screen wiki="Zócalo|Mexico_City" header={<Header title="Currency" />}>
      <Txt v="large">Convert</Txt>
      {error ? <Banner title="Couldn’t get the latest rate" body="Showing the rate from Nov 12." action="Retry" onAction={retry} /> : null}
      <Txt v="footnote">Amount</Txt>
      <Card style={{ borderColor: C.ink }}><Row style={{ paddingHorizontal: 16, height: 66 }}>
        <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, fontSize: 34, fontWeight: '300', color: C.ink }} />
        {chip(from, 'from')}
      </Row></Card>
      <View style={{ alignItems: 'center' }}><IconButton filled icon={ArrowUpDown} label="Swap currencies" onPress={() => { setFrom(to); setTo(from); }} /></View>
      <Txt v="footnote">Converted</Txt>
      <Card><Row style={{ paddingHorizontal: 16, height: 66 }}><Txt v="large" style={{ flex: 1 }}>{fmt(value)}</Txt>{chip(to, 'to')}</Row></Card>
      <Row><Txt v="headline" style={{ flex: 1 }}>{`1 ${from} = ${fmt(rate)} ${to}`}</Txt><RefreshCw size={12} color={C.secondary} /><Txt v="caption">Updated Nov 12</Txt></Row>
      <Txt v="footnote">Reference rate from Frankfurter, dated Fri Nov 12, 2027.</Txt>
      <Banner tone="info" icon={Info} body="Some currencies have no rate source. Enter those amounts in US dollars." />
      <Sheet open={!!pick} title="Currency" onClose={() => setPick('')}>
        <Card>{Object.keys(RATES).map((c, i, a) => <ListRow key={c} title={c} chevron={false} selected={c === (pick === 'from' ? from : to)} last={i === a.length - 1}
          onPress={() => { if (pick === 'from') setFrom(c); else setTo(c); setPick(''); }} />)}</Card>
      </Sheet>
    </Screen>
  );
}
