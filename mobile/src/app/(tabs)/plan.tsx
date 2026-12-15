import { router } from 'expo-router';
import { Bookmark, Briefcase, CalendarDays, CalendarMinus, Gauge, MapPin, Plane, Plus, Sparkles, Target, Users, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Month } from '../../calendar';
import { api } from '../../data/api';
import { money, ptoLeft, set, showToast, useStore } from '../../data/store';
import { C } from '../../theme';
import { Banner, Button, Card, Chip, Chips, IconButton, Input, Link, ListRow, Row, Screen, Segmented, Sheet, Txt } from '../../ui';

const INTERESTS = ['Food', 'History', 'Scenic views', 'Art', 'Outdoors', 'Beaches'];

export default function Plan() {
  const s = useStore();
  const p = s.profile;
  const [sheet, setSheet] = useState('');
  const [draft, setDraft] = useState(p);
  const [budgetText, setBudgetText] = useState(String(p.budget));
  const open = (name: string) => { setDraft(p); setBudgetText(String(p.budget)); setSheet(name); };
  const done = () => { set({ profile: { ...draft, budget: Number(budgetText) || 0 } }); if (draft.ptoCap !== p.ptoCap) void api.updateSettings({ ptoCap: draft.ptoCap }); setSheet(''); };
  const forced = s.demo.force === 'error';
  const budgetError = p.budget < 200 || forced ? `${money(forced ? 50 : p.budget)} is below the $200 minimum for 2` : '';
  const capError = p.ptoCap > ptoLeft(s) || forced ? `Cap of ${forced ? 12 : p.ptoCap} is more than your ${ptoLeft(s)} days left` : '';
  const errors = [budgetError, capError].filter(Boolean).length;
  const newProfile = () => {
    if (s.profiles.length >= 5) return setSheet('limit');
    const name = ['Ski week', 'Mom’s birthday', 'Fall foliage', 'Long weekend', 'Summer trip'].find((n) => !s.profiles.includes(n))!;
    set({ profiles: [...s.profiles, name], activeProfile: name });
    void api.saveSearchProfile(name);
    showToast(`${name} created`);
  };
  const interests = p.interests.join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase()) || 'None picked';
  const sheetProps = { onClose: () => setSheet(''), right: 'Done', onRight: done };

  return (
    <Screen tabs wiki="Rainbow_Row|Charleston,_South_Carolina"
      header={<Row style={{ justifyContent: 'flex-end', paddingHorizontal: 12 }}><IconButton icon={CalendarDays} label="Holiday calendar" color={C.goldText} onPress={() => router.push('/calendar')} /></Row>}
      footer={<Button title="Find trips" disabled={errors > 0} onPress={() => router.push('/results')} />}>
      <Txt v="large">Search profile</Txt>
      <Chips scroll>
        {s.profiles.map((n) => <Chip key={n} title={n} on={n === s.activeProfile} onPress={() => set({ activeProfile: n })} />)}
        <Chip dashed title="+ New" onPress={newProfile} />
      </Chips>
      {errors ? <Banner title={`${errors} field${errors > 1 ? 's' : ''} need${errors > 1 ? '' : 's'} a fix`} body="Correct them to find trips." /> : (
        <Banner tone="info" icon={Sparkles} body={`Find a place. Dates are ${p.dateMode.toLowerCase()}, the place is ${p.placeMode.toLowerCase()}. We’ll search destinations for Nov 25–28.`} />
      )}
      <Card>
        <ListRow icon={CalendarDays} title="Dates" sub="Thu Nov 25 – Sun Nov 28, 2027" value={p.dateMode} onPress={() => open('dates')} />
        <ListRow icon={MapPin} title="Place" sub={p.placeMode === 'Flexible' ? 'Anywhere · domestic or international' : 'Charleston, South Carolina'} value={p.placeMode} onPress={() => open('place')} />
        <ListRow icon={Plane} title="Airports" sub={s.airports.join(', ') || 'None selected'} value="Pinned" onPress={() => router.push('/airports')} />
        <ListRow icon={Users} title="Travelers" sub={p.travelers === 1 ? 'Solo · 1 adult' : p.travelers === 2 ? 'Couple · 2 adults' : `Group · ${p.travelers} adults`} onPress={() => open('travelers')} />
        <ListRow icon={Sparkles} title="Interests" sub={interests} onPress={() => open('interests')} />
        <ListRow icon={Wallet} title="Budget" sub={budgetError || `${money(p.budget)} · ${p.budgetType === 'Flexible' ? `flexible, up to ${p.flexPct}% over` : 'strict'}`} subColor={budgetError ? C.error : undefined} onPress={() => open('budget')} />
        <ListRow icon={Gauge} title="Pace and comfort" sub={`${p.pace} · midrange stays`} onPress={() => open('pace')} />
        <ListRow icon={CalendarMinus} title="PTO cap" sub={capError || `Use up to ${p.ptoCap} PTO days`} subColor={capError ? C.error : undefined} onPress={() => open('cap')} />
        <ListRow icon={Target} title="Priority" sub={p.priority} onPress={() => open('priority')} last />
      </Card>

      <Sheet open={sheet === 'dates'} title="Dates" {...sheetProps}>
        <Segmented options={['Pinned', 'Flexible']} value={draft.dateMode} onChange={(v) => setDraft({ ...draft, dateMode: v })} />
        <Month year={2027} month={10} bands={[[25, 28]]} holidays={[25]} pto={[26]} />
        <Txt v="footnote">4 days off · 1 PTO · 3 free. Flexible lets us search any window between two dates.</Txt>
      </Sheet>
      <Sheet open={sheet === 'place'} title="Place" {...sheetProps}>
        <Segmented options={['Pinned', 'Flexible']} value={draft.placeMode} onChange={(v) => setDraft({ ...draft, placeMode: v })} />
        <Txt v="footnote">Flexible searches domestic and international places. Pinned keeps Charleston.</Txt>
      </Sheet>
      <Sheet open={sheet === 'travelers'} title="Travelers" {...sheetProps}>
        <Chips>{[1, 2, 3, 4, 5, 6].map((n) => <Chip key={n} title={`${n} adult${n > 1 ? 's' : ''}`} on={draft.travelers === n} onPress={() => setDraft({ ...draft, travelers: n })} />)}</Chips>
      </Sheet>
      <Sheet open={sheet === 'interests'} title="Interests" {...sheetProps}>
        <Chips>{INTERESTS.map((i) => <Chip key={i} title={i} on={draft.interests.includes(i)} onPress={() => setDraft({ ...draft, interests: draft.interests.includes(i) ? draft.interests.filter((x) => x !== i) : [...draft.interests, i] })} />)}</Chips>
      </Sheet>
      <Sheet open={sheet === 'budget'} title="Budget" {...sheetProps}>
        <Input label="Budget for 2" value={budgetText} onChangeText={setBudgetText} keyboard="decimal-pad" big />
        <Segmented options={['Flexible', 'Strict']} value={draft.budgetType} onChange={(v) => setDraft({ ...draft, budgetType: v })} />
      </Sheet>
      <Sheet open={sheet === 'pace'} title="Pace and comfort" {...sheetProps}>
        <Segmented options={['Relaxed', 'Balanced', 'Packed']} value={draft.pace} onChange={(v) => setDraft({ ...draft, pace: v })} />
      </Sheet>
      <Sheet open={sheet === 'cap'} title="PTO cap" {...sheetProps}>
        <Chips>{[1, 2, 3, 4, 5, 12].map((n) => <Chip key={n} title={`${n} day${n > 1 ? 's' : ''}`} on={draft.ptoCap === n} onPress={() => setDraft({ ...draft, ptoCap: n })} />)}</Chips>
      </Sheet>
      <Sheet open={sheet === 'priority'} title="Priority" {...sheetProps}>
        <Card>{['Most days away per PTO day', 'Lowest total cost', 'Most time at destination'].map((o, i) => <ListRow key={o} title={o} selected={draft.priority === o} chevron={false} onPress={() => setDraft({ ...draft, priority: o })} last={i === 2} />)}</Card>
      </Sheet>
      <Sheet open={sheet === 'limit'} title="New profile" onClose={() => setSheet('')}>
        <Banner tone="info" icon={Bookmark} body="You have 5 of 5 saved profiles. Delete one to add another." />
        <Card>{s.profiles.map((n, i) => <ListRow key={n} title={n} sub="Last used Oct 2026" last={i === s.profiles.length - 1}
          right={<Link title="Delete" color={C.error} onPress={() => { set({ profiles: s.profiles.filter((x) => x !== n) }); api.deleteSearchProfile(n); setSheet(''); showToast(`${n} deleted`); }} />} />)}</Card>
        <View />
      </Sheet>
    </Screen>
  );
}
