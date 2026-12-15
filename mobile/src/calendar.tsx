import { Pressable, Text, View } from 'react-native';
import { C } from './theme';
import { Txt } from './ui';

type Props = {
  year: number; month: number; // 0 based
  bands?: [number, number][]; holidays?: number[]; pto?: number[]; onBand?: () => void; onDay?: (d: number) => void;
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const Month = ({ year, month, bands = [], holidays = [], pto = [], onBand, onDay }: Props) => {
  const lead = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(lead).fill(0), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(0);
  return (
    <View style={{ gap: 4 }}>
      <Txt v="headline">{`${MONTHS[month]} ${year}`}</Txt>
      <View style={{ flexDirection: 'row' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: C.secondary }}>{d}</Text>)}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, w) => (
        <View key={w} style={{ flexDirection: 'row', marginVertical: 2 }}>
          {cells.slice(w * 7, w * 7 + 7).map((d, i) => {
            const band = d ? bands.find(([a, b]) => d >= a && d <= b) : undefined;
            const free = d && (i === 0 || i === 6 || holidays.includes(d));
            return (
              <Pressable key={i} disabled={!d} onPress={() => (onDay ? onDay(d) : band && onBand?.())}
                style={[{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
                  band ? { backgroundColor: C.goldTint, borderBottomColor: C.gold, borderTopLeftRadius: d === band[0] ? 10 : 0, borderBottomLeftRadius: d === band[0] ? 4 : 0, borderTopRightRadius: d === band[1] ? 10 : 0 } : null]}>
                {d ? <Text style={{ fontSize: 16, fontVariant: ['tabular-nums'], color: free || band ? C.ink : C.secondary, fontWeight: free ? '700' : '400' }}>{d}</Text> : null}
                {d && pto.includes(d) ? <Text style={{ position: 'absolute', top: 1, right: 6, fontSize: 9, fontWeight: '700', color: C.goldText }}>P</Text> : null}
                {d && holidays.includes(d) ? <View style={{ position: 'absolute', bottom: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: C.ink }} /> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
};
