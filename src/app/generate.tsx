import { router } from 'expo-router';
import { Check, CircleDot, CloudSun, ListChecks, Wallet } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { api } from '../data/api';
import { ITINERARY } from '../data/seed';
import { set, setDemo, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { Banner, Button, Card, Chip, Chips, Header, Label, ListRow, Row, Screen, Segmented, success, Txt } from '../ui';

const STEPS = [['Finding places', '42 places near Charleston'], ['Ranking', 'Matched to food, history, scenic views'], ['Planning days', 'Day 3 of 4'], ['Saving', 'Writing your plan']];

export default function Generate() {
  const s = useStore();
  const [pace, setPace] = useState(s.profile.pace);
  const [interests, setInterests] = useState(s.profile.interests);
  const [mode, setMode] = useState(s.budgetType);
  const [step, setStep] = useState(-1);
  const gen = useRef<Promise<boolean>>(Promise.resolve(false));
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const failed = s.demo.force === 'error';
  const [wait, setWait] = useState(24 * 60);
  useEffect(() => {
    if (!s.demo.rateLimit) return setWait(24 * 60);
    const t = setInterval(() => setWait((w) => Math.max(0, w - 1)), 1000);
    return () => clearInterval(t);
  }, [s.demo.rateLimit]);
  useEffect(() => { if (s.demo.rateLimit && wait === 0) setDemo({ rateLimit: false }); }, [wait, s.demo.rateLimit]);
  useEffect(() => {
    if (step < 0) return;
    const t = setTimeout(async () => {
      if (step < 3) return setStep(step + 1);
      const live = await gen.current; // a live plan has already replaced the itinerary
      if (!alive.current) return;
      success();
      set((x) => live ? { hasItinerary: true, budgetType: mode, profile: { ...x.profile, pace, interests } } : { hasItinerary: true, itinerary: x.itinerary.map((day, i) => [...day.filter((stop) => stop.locked), ...ITINERARY[i].filter((stop) => !day.some((d) => d.locked && d.id === stop.id))].sort((a, b) => ITINERARY[i].findIndex((o) => o.id === a.id) - ITINERARY[i].findIndex((o) => o.id === b.id))), budgetType: mode, profile: { ...x.profile, pace, interests } });
      router.replace('/itinerary');
    }, 1500);
    return () => clearTimeout(t);
  }, [step]);

  if (step >= 0) {
    return (
      <Screen wiki="Rainbow_Row|Charleston,_South_Carolina" header={<Header title="Generate itinerary" />}
        footer={<Button kind="secondary" title="Run in background" onPress={() => { showToast('We’ll notify you when it’s ready'); router.back(); }} />}>
        <Txt v="large">Planning your days</Txt>
        <Txt color={C.secondary}>This usually takes under a minute. You can leave; we’ll notify you.</Txt>
        {STEPS.map(([title, sub], i) => (
          <Row key={title} gap={14} style={{ borderBottomWidth: 0.5, borderBottomColor: '#D8D5CE', paddingBottom: 14, opacity: i > step ? 0.45 : 1 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: i < step ? C.ink : 'transparent', borderWidth: i < step ? 0 : 1.5, borderColor: i === step ? C.gold : C.hairline }}>
              {i < step ? <Check size={16} color="#fff" /> : i === step ? <CircleDot size={14} color={C.gold} /> : null}
            </View>
            <View style={{ flex: 1 }}><Txt v="headline">{title}</Txt>{i <= step ? <Txt v="footnote">{sub}</Txt> : null}</View>
          </Row>
        ))}
      </Screen>
    );
  }
  const clock = `${Math.ceil(wait / 60)} min`;
  return (
    <Screen wiki="Rainbow_Row|Charleston,_South_Carolina" header={<Header title="Generate itinerary" />}
      footer={<Button write title={s.demo.rateLimit ? `Try again in ${clock}` : 'Generate'} disabled={s.demo.rateLimit} onPress={() => { gen.current = api.generateItinerary(pace, interests); setStep(0); }} />}>
      <Txt v="large">Plan your days</Txt>
      <Txt color={C.secondary}>We build a day-by-day plan from places that fit your interests and budget.</Txt>
      {failed ? <Banner title="Couldn’t finish the plan" body="Ranking places timed out at step 2 of 4. Nothing was saved. Your preferences are kept." action="Retry" onAction={() => { setDemo({ force: 'none' }); setStep(0); }} /> : null}
      {s.demo.rateLimit ? <Banner title="You have reached the hourly limit." body={`Try again in ${clock}. Your current itinerary is unchanged.`} /> : null}
      <Label>Pace</Label>
      <Segmented options={['Relaxed', 'Balanced', 'Packed']} value={pace} onChange={setPace} />
      <Label>Interests</Label>
      <Chips>{['Food', 'History', 'Scenic views', 'Art', 'Outdoors'].map((i) => <Chip key={i} title={i} on={interests.includes(i)} onPress={() => setInterests(interests.includes(i) ? interests.filter((x) => x !== i) : [...interests, i])} />)}</Chips>
      <Label>Budget mode</Label>
      <Segmented options={['Flexible', 'Strict']} value={mode} onChange={setMode} />
      <Label>The plan will consider</Label>
      <Card>
        <ListRow icon={CloudSun} title="Weather" sub="Typical conditions until 16 days out" />
        <ListRow icon={ListChecks} title={`Up to ${pace === 'Relaxed' ? 3 : pace === 'Balanced' ? 4 : 5} activities a day`} sub={`${pace} pace`} />
        <ListRow icon={Wallet} title="Activities budget" sub="$400 for 2 · Estimate" last />
      </Card>
    </Screen>
  );
}
