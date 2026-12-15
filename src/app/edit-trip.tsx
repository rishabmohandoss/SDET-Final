import { router } from 'expo-router';
import { CalendarDays, MapPin, Users } from 'lucide-react-native';
import { useState } from 'react';
import { api, cancelDeferred } from '../data/api';
import { money, ptoLeft, set, showToast, useStore } from '../data/store';
import { back, Button, Card, Chip, Chips, Dialog, Header, Input, Label, Link, ListRow, Screen, Segmented, Sheet, Stats, success, Txt } from '../ui';

export default function EditTrip() {
  const s = useStore();
  const [start, setStart] = useState(s.tripStart);
  const [budget, setBudget] = useState(String(s.budget));
  const [type, setType] = useState(s.budgetType);
  const [dates, setDates] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const longer = start === 'Wed Nov 24';

  if (s.demo.role !== 'Owner') {
    return (
      <Screen header={<Header title="Trip settings" />}>
        <Txt color="#6B6B70">Only the owner, Alex Rivera, can change dates, budget or delete the trip.</Txt>
        <Card>
          <ListRow title="Dates" sub="Thu Nov 25 – Sun Nov 28, 2027" />
          <ListRow title="Destination" sub="Charleston, South Carolina" />
          <ListRow title="Budget for 2" sub={`${money(s.budget)} · ${s.budgetType.toLowerCase()}`} last />
        </Card>
      </Screen>
    );
  }
  const save = () => { success(); const next = Number(budget.replace(/\D/g, '')) || s.budget; set({ tripStart: start, budget: next, budgetType: type }); void api.updateTrip({ start, budget: next, type }); showToast('Trip saved'); back(); };
  const remove = () => {
    setConfirm(false);
    set({ tripDeleted: true });
    api.deleteTrip();
    router.dismissAll();
    router.replace('/trips');
    showToast('Charleston trip deleted', () => { cancelDeferred('trip'); set({ tripDeleted: false }); });
  };
  return (
    <Screen wiki="Rainbow_Row|Charleston,_South_Carolina" header={<Header title="Edit trip" left={<Link title="Cancel" onPress={back} />} right={<Link title="Save" onPress={save} />} />}>
      <Label>Dates</Label>
      <Card><ListRow icon={CalendarDays} title={`${start} – Sun Nov 28, 2027`} sub={longer ? 'Changed from Nov 25–28' : 'Tap to change'} onPress={() => setDates(true)} last /></Card>
      <Stats gold items={longer ? [['5', 'days off'], ['2', 'PTO days'], [String(ptoLeft(s) - 2), `left after, was ${ptoLeft(s)}`]] : [['4', 'days off'], ['1', 'PTO day'], [String(ptoLeft(s) - 1), 'left after']]} />
      <Txt v="footnote">{longer ? 'Recalculated live: 5 days off − 2 PTO = 3 free days. One more PTO day than before.' : 'Recalculated live: 4 days off − 1 PTO = 3 free days.'}</Txt>
      <Label>Trip</Label>
      <Card><ListRow icon={MapPin} title="Charleston, South Carolina" onPress={() => router.push('/search')} /><ListRow icon={Users} title={`${s.profile.travelers} adults`} onPress={() => router.push('/plan')} last /></Card>
      <Input label="Budget for 2" value={budget.startsWith('$') ? budget : money(Number(budget) || 0)} onChangeText={(v) => setBudget(v.replace(/\D/g, ''))} keyboard="decimal-pad" />
      <Segmented options={['Flexible', 'Strict']} value={type} onChange={setType} />
      <Button kind="danger" write title="Delete trip" onPress={() => setConfirm(true)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
      <Sheet open={dates} title="Dates" onClose={() => setDates(false)}>
        <Chips>{['Wed Nov 24', 'Thu Nov 25'].map((d) => <Chip key={d} title={`${d} – Sun Nov 28`} on={start === d} onPress={() => { setStart(d); setDates(false); }} />)}</Chips>
      </Sheet>
      <Dialog stacked open={confirm} title="Delete Charleston trip?" body={`This removes the itinerary, packing list and ${s.expenses.length} expenses for everyone on the trip. Your 1 PTO day returns to your balance.`} confirm="Delete trip" onConfirm={remove} onCancel={() => setConfirm(false)} />
    </Screen>
  );
}
