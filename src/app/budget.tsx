import { router } from 'expo-router';
import { Plus, ReceiptText, TriangleAlert } from 'lucide-react-native';
import { View } from 'react-native';
import { ESTIMATE } from '../data/seed';
import { canEdit, money, spent, useStore } from '../data/store';
import { C } from '../theme';
import { Banner, Button, Empty, Estimate, Header, IconButton, Link, Pill, Progress, Row, Screen, Skeleton, Stats, Txt, useForced, useLoading } from '../ui';

export default function Budget() {
  const s = useStore();
  const loading = useLoading(500);
  const { empty, error, retry } = useForced();
  const edit = canEdit(s);
  const total = empty ? 0 : spent(s);
  const budget = s.budget;
  const used = Math.round((total / budget) * 100);
  const over = total - budget;
  const seeded = s.demo.budgetLevel === 'seed' && !empty;
  const by = (cat: string) => (seeded ? s.expenses.filter((e) => e.category === cat).reduce((n, e) => n + e.usd, 0) : 0);
  const add = () => router.push('/add-expense');
  return (
    <Screen wiki="Charleston,_South_Carolina" header={<Header title="Budget" right={edit ? <IconButton icon={Plus} label="Add expense" color={C.goldText} onPress={add} /> : undefined} />}>
      {error ? <Banner title="Couldn’t refresh your budget" body="Showing saved numbers." action="Retry" onAction={retry} /> : null}
      {over > 0 ? <Banner icon={TriangleAlert} title={`Over budget by ${money(over)}`} body={`${money(total)} spent of ${money(budget)}. Still inside your 15% flexible limit of ${money(budget * 1.15)}.`} />
        : used >= 80 ? <Banner tone="gold" icon={TriangleAlert} title="You’ve used 80% of your budget" body={`${money(budget - total)} left for 2 days. Food is running highest.`} /> : null}
      <Row><View style={{ flex: 1 }}><Txt v="footnote">Budget for 2</Txt><Txt v="large">{money(budget)}</Txt></View><Pill title="Flexible · up to 15% over" /></Row>
      {loading ? <><Skeleton h={90} r={16} /><Skeleton h={220} r={12} /></> : <>
        <Stats items={[[money(total), 'spent'], over > 0 ? [money(over), 'over budget'] : [money(budget - total), 'remaining']]} />
        <View style={{ gap: 6 }}>
          <Progress value={used} mark={80} color={over > 0 ? C.error : C.gold} />
          <Row style={{ justifyContent: 'space-between' }}><Txt v="footnote">{`${Math.min(100, used)}% used`}</Txt><Txt v="footnote">Warning at 80%</Txt></Row>
        </View>
        {total === 0 ? (
          <Empty icon={ReceiptText} title="No expenses yet" body="Add what you spend and we’ll compare it with the $2,533 estimate.">{edit ? <Button write title="Add expense" onPress={add} /> : null}</Empty>
        ) : <>
          <Row><Txt v="headline" style={{ flex: 1 }}>By category</Txt><Estimate /></Row>
          <View>
            {[['Category', 'Estimate', 'Spent'], ...ESTIMATE.map(([c, e]) => [c, money(e), c.startsWith('Buffer') ? '—' : seeded ? money(by(c)) : '—']), ['Total', '$2,533', money(total)]].map((r, i, a) => (
              <Row key={r[0]} style={{ paddingVertical: 10, borderBottomWidth: i < a.length - 1 ? 0.5 : 0, borderBottomColor: '#D8D5CE' }}>
                <Txt v={i === 0 ? 'footnote' : 'body'} bold={i === a.length - 1} style={{ flex: 1 }}>{r[0]}</Txt>
                <Txt v={i === 0 ? 'footnote' : 'body'} color={i === a.length - 1 ? C.ink : C.secondary} bold={i === a.length - 1} style={{ width: 80, textAlign: 'right' }}>{r[1]}</Txt>
                <Txt v={i === 0 ? 'footnote' : 'body'} bold={i === a.length - 1} style={{ width: 70, textAlign: 'right' }}>{r[2]}</Txt>
              </Row>
            ))}
          </View>
          <Row gap={12}>{edit ? <Button write title="Add expense" onPress={add} style={{ flex: 1 }} /> : null}<Link title="See all" onPress={() => router.push('/expenses')} /></Row>
        </>}
      </>}
    </Screen>
  );
}
