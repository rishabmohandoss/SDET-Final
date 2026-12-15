import { router } from 'expo-router';
import { CalendarClock, Cloud, CloudRain, CloudSun, RefreshCw, Umbrella } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { api } from '../data/api';
import { useCache } from '../data/api/cache';
import { C } from '../theme';
import { Banner, Header, Row, Screen, Skeleton, Txt, useForced, useLoading } from '../ui';

const DAYS = [
  { d: 'Thu 25', icon: CloudSun, hi: '66°', lo: '49° low', rain: '10% rain', note: '' },
  { d: 'Fri 26', icon: CloudSun, hi: '63°', lo: '48° low', rain: '20% rain', note: '' },
  { d: 'Sat 27', icon: CloudRain, hi: '58°', lo: '50° low', rain: '70% rain', note: 'Heavy rain' },
  { d: 'Sun 28', icon: Cloud, hi: '64°', lo: '47° low', rain: '25% rain', note: 'Typical' },
];

export default function Weather() {
  const loading = useLoading(600);
  const live = useCache().weather;
  useEffect(() => { void api.getWeather(); }, []);
  // Any day the server did not send keeps its sample forecast.
  const days = DAYS.map((sample, i) => (live?.[i] ? { ...live[i], icon: live[i].kind === 'rain' ? CloudRain : live[i].kind === 'cloud' ? Cloud : CloudSun } : sample));
  const { error, retry } = useForced();
  return (
    <Screen wiki="Charleston_Harbor|Charleston,_South_Carolina" header={<Header title="Weather" />} onRefresh={retry}>
      <Txt v="large">Charleston</Txt>
      <Row><Txt v="footnote" style={{ flex: 1 }}>Thu Nov 25 – Sun Nov 28</Txt><RefreshCw size={12} color={C.secondary} /><Txt v="caption">Updated 6:00 AM</Txt></Row>
      {error ? <Banner title="Couldn’t update the forecast" body="Showing the last one we saved." action="Retry" onAction={retry} /> : null}
      {loading ? <Skeleton h={200} r={12} /> : (
        <Row gap={8} style={{ alignItems: 'stretch' }}>
          {days.map((x, i) => (
            <Pressable key={x.d} onPress={() => router.push(`/itinerary?day=${i}`)} style={{ flex: 1, gap: 8, padding: 10, borderRadius: 14, borderWidth: 1, borderStyle: i === 3 ? 'dashed' : 'solid', borderColor: i === 3 ? C.secondary : '#fff', backgroundColor: C.glass }}>
              <Txt v="caption" color={C.ink}>{x.d}</Txt>
              <x.icon size={26} color={C.ink} strokeWidth={1.5} />
              <Txt v="title2">{x.hi}</Txt>
              <Txt v="caption">{x.lo}</Txt>
              <Txt v="caption" bold={i === 2} color={i === 2 ? C.ink : C.secondary}>{x.rain}</Txt>
              {x.note ? <Txt v="caption" color={i === 2 ? C.error : C.secondary}>{x.note}</Txt> : null}
            </Pressable>
          ))}
        </Row>
      )}
      <Banner tone="info" icon={CalendarClock} body="Sunday is beyond the 16-day forecast range. It shows Typical conditions, not a forecast, from 30 years of records." />
      <Pressable onPress={() => router.push('/itinerary?day=2')}><Banner tone="info" icon={Umbrella} body="Rain likely Saturday. Your itinerary already has indoor stops that day." /></Pressable>
      <View><Txt v="footnote">Forecast by Open-Meteo. Shown as of Fri Nov 12, 2027.</Txt></View>
    </Screen>
  );
}
