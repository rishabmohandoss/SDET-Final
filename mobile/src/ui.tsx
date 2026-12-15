import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Check, ChevronLeft, ChevronRight, CircleAlert, Heart, type LucideIcon } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openDemo, setDemo, showToast, useStore } from './data/store';
import { C, T } from './theme';

export const tap = () => { Haptics.selectionAsync().catch(() => {}); };
export const success = () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
export const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
export const go = (path: string) => router.push(path as never);

export const Txt = ({ v = 'body', style, children, color, bold, num }: { v?: keyof typeof T; style?: StyleProp<TextStyle>; children: React.ReactNode; color?: string; bold?: boolean; num?: number }) => (
  <Text numberOfLines={num} style={[T[v], { fontVariant: ['tabular-nums'] }, color ? { color } : null, bold ? { fontWeight: '600' } : null, style]}>{children}</Text>
);
export const Label = ({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[s.label, style]}>{children}</Text>;
export const Row = ({ children, style, gap = 8 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
);

/* ---------- photos ---------- */
const photoCache = new Map<string, Promise<string | null>>();
const UA = { 'User-Agent': 'TripSmart/1.0 (student project)' };
const lookup = (wiki: string) => {
  if (!photoCache.has(wiki)) {
    photoCache.set(wiki, (async () => {
      for (const title of wiki.split('|')) {
        try {
          const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers: UA });
          const j = await res.json();
          const thumb: string | undefined = j?.thumbnail?.source;
          if (thumb) return (j.originalimage?.width ?? 0) > 960 ? thumb.replace(/\/\d+px-/, '/960px-') : thumb;
        } catch { /* try the next title */ }
      }
      photoCache.delete(wiki);
      return null;
    })());
  }
  return photoCache.get(wiki)!;
};
export const usePhoto = (wiki: string) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    setUrl(null);
    lookup(wiki).then((u) => { if (on) setUrl(u); });
    return () => { on = false; };
  }, [wiki]);
  return url;
};
export const Photo = ({ wiki, style, scrim, blur, children, radius = 0 }: { wiki: string; style?: StyleProp<ViewStyle>; scrim?: boolean; blur?: number; children?: React.ReactNode; radius?: number }) => {
  const url = usePhoto(wiki);
  return (
    <View style={[{ backgroundColor: scrim ? '#4A4741' : C.photo, overflow: 'hidden', borderRadius: radius }, style]}>
      {url ? <Image source={{ uri: url, headers: UA }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} blurRadius={blur} /> : null}
      {scrim ? <LinearGradient colors={['rgba(18,16,14,0.35)', 'rgba(18,16,14,0)', 'rgba(18,16,14,0.45)', 'rgba(18,16,14,0.85)']} locations={[0, 0.3, 0.65, 1]} style={StyleSheet.absoluteFill} /> : null}
      {children}
    </View>
  );
};

/* ---------- screen shell ---------- */
export const Backdrop = ({ wiki }: { wiki?: string }) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none">
    <LinearGradient colors={['#C6DAF2', '#E9EEF4', '#F4F1EC', '#F1EFEB']} locations={[0, 0.3, 0.65, 1]} style={StyleSheet.absoluteFill} />
    {wiki ? <Photo wiki={wiki} blur={40} style={[StyleSheet.absoluteFill, { backgroundColor: 'transparent' }]} /> : null}
    {wiki ? <LinearGradient colors={['rgba(255,255,255,0.66)', 'rgba(255,255,255,0.78)', 'rgba(255,255,255,0.9)']} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} /> : null}
  </View>
);

export const Header = ({ title, left, right, onTitleLong }: { title?: string; left?: React.ReactNode; right?: React.ReactNode; onTitleLong?: () => void }) => (
  <View style={s.header}>
    <View style={s.headerSide}>
      {left ?? <Pressable accessibilityLabel="Back" onPress={back} style={s.iconBtn}><ChevronLeft color={C.goldText} size={24} strokeWidth={1.5} /></Pressable>}
    </View>
    <Pressable style={{ flex: 1, alignItems: 'center' }} onLongPress={onTitleLong ?? (() => openDemo())}>
      {title ? <Txt v="headline" num={1}>{title}</Txt> : null}
    </Pressable>
    <View style={[s.headerSide, { alignItems: 'flex-end' }]}>{right}</View>
  </View>
);

export const Screen = ({ children, header, footer, wiki, scroll = true, pad = true, tabs, onRefresh }: {
  children: React.ReactNode; header?: React.ReactNode; footer?: React.ReactNode; wiki?: string; scroll?: boolean; pad?: boolean; tabs?: boolean; onRefresh?: () => void;
}) => {
  const insets = useSafeAreaInsets();
  const state = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const body = [pad ? { paddingHorizontal: 24, paddingBottom: 32 } : { paddingBottom: 32 }, { gap: 16 }];
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#F4F1EC' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Backdrop wiki={wiki} />
      <View style={{ height: insets.top }} />
      {state.demo.offline ? <View style={s.offline}><Txt v="footnote" color="#fff">Offline. Showing saved data from 8:40 AM. Changes are paused.</Txt></View> : null}
      {header}
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); setTimeout(() => { setRefreshing(false); onRefresh(); }, 800); }} /> : undefined}>
          {children}
        </ScrollView>
      ) : <View style={[{ flex: 1 }, body]}>{children}</View>}
      {footer ? <View style={[s.footer, { paddingBottom: tabs ? 12 : Math.max(insets.bottom, 16) }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
};

/* ---------- controls ---------- */
type Kind = 'primary' | 'secondary' | 'text' | 'light' | 'outline' | 'danger';
export const Button = ({ title, onPress, kind = 'primary', loading, disabled, icon: Icon, style, write }: {
  title: string; onPress: () => void; kind?: Kind; loading?: boolean; disabled?: boolean; icon?: LucideIcon; style?: StyleProp<ViewStyle>; write?: boolean;
}) => {
  const offline = useStore().demo.offline;
  const off = disabled || (write && offline);
  const color = off ? '#8E8C87' : kind === 'primary' ? '#fff' : kind === 'text' ? C.goldText : kind === 'outline' ? '#fff' : kind === 'danger' ? C.error : C.ink;
  return (
    <Pressable accessibilityRole="button" disabled={off || loading} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.button, s[kind], off && kind === 'primary' ? { backgroundColor: '#E6E4DF' } : null, pressed ? { opacity: 0.75 } : null, style]}>
      {loading ? <ActivityIndicator color={color} /> : <Row>{Icon ? <Icon size={20} color={color} strokeWidth={1.5} /> : null}<Text style={{ fontSize: 16, fontWeight: '600', color }}>{title}</Text></Row>}
    </Pressable>
  );
};

/** A button that shows a spinner briefly, then runs the action: stands in for a server call. */
export const useBusy = (ms = 700) => {
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  return [busy, (action: () => void) => { setBusy(true); setTimeout(() => { if (alive.current) { setBusy(false); action(); } }, ms); }] as const;
};

export const Link = ({ title, onPress, color = C.goldText, icon: Icon }: { title: string; onPress: () => void; color?: string; icon?: LucideIcon }) => (
  <Pressable onPress={() => { tap(); onPress(); }} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
    <Row gap={6}>{Icon ? <Icon size={18} color={color} strokeWidth={1.5} /> : null}<Text style={{ fontSize: 16, fontWeight: '600', color }}>{title}</Text></Row>
  </Pressable>
);

export const IconButton = ({ icon: Icon, onPress, label, color = C.ink, filled, size = 24 }: { icon: LucideIcon; onPress: () => void; label: string; color?: string; filled?: boolean; size?: number }) => (
  <Pressable accessibilityLabel={label} onPress={() => { tap(); onPress(); }} style={[s.iconBtn, filled ? { backgroundColor: '#fff', borderRadius: 22 } : null]}>
    <Icon size={size} color={color} strokeWidth={1.5} />
  </Pressable>
);

export const HeartButton = ({ on, onPress, plain }: { on: boolean; onPress: () => void; plain?: boolean }) => (
  <Pressable accessibilityLabel="Favorites" onPress={() => { tap(); onPress(); }} style={[s.iconBtn, plain ? null : { backgroundColor: '#fff', borderRadius: 22 }]}>
    <Heart size={22} strokeWidth={1.5} color={on ? C.gold : C.ink} fill={on ? C.gold : 'transparent'} />
  </Pressable>
);

export const Chip = ({ title, on, onPress, small, dashed }: { title: string; on?: boolean; onPress?: () => void; small?: boolean; dashed?: boolean }) => (
  <Pressable disabled={!onPress} onPress={() => { tap(); onPress?.(); }}
    style={[s.chip, small ? { minHeight: 28, paddingHorizontal: 12 } : null, on ? { borderColor: C.gold, backgroundColor: C.goldTint } : null, dashed ? { borderStyle: 'dashed', borderColor: C.secondary, backgroundColor: 'transparent' } : null]}>
    {on ? <Check size={14} color={C.ink} /> : null}
    <Text style={{ fontSize: small ? 12 : 13, fontWeight: '500', color: C.ink }}>{title}</Text>
  </Pressable>
);
export const Chips = ({ children, scroll }: { children: React.ReactNode; scroll?: boolean }) => (scroll
  ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8 }}>{children}</ScrollView>
  : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>);

export const Segmented = ({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) => (
  <View style={s.segmented}>
    {options.map((o) => (
      <Pressable key={o} onPress={() => { tap(); onChange(o); }} style={[s.segment, o === value ? s.segmentOn : null]}>
        <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: o === value ? '600' : '400', color: o === value ? C.ink : C.secondary }}>{o}</Text>
      </Pressable>
    ))}
  </View>
);

export const Toggle = ({ on, onPress, disabled }: { on: boolean; onPress: () => void; disabled?: boolean }) => (
  <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} disabled={disabled} onPress={() => { tap(); onPress(); }}
    style={{ width: 51, height: 31, borderRadius: 16, padding: 2, backgroundColor: on ? C.ink : '#E6E4DF', alignItems: on ? 'flex-end' : 'flex-start', opacity: disabled ? 0.5 : 1 }}>
    <View style={{ width: 27, height: 27, borderRadius: 14, backgroundColor: '#fff' }} />
  </Pressable>
);

export const Checkbox = ({ on }: { on: boolean }) => (
  <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: on ? 0 : 1.5, borderColor: '#B9B6AE', backgroundColor: on ? C.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
    {on ? <Check size={16} color="#fff" strokeWidth={2.5} /> : null}
  </View>
);

export const Input = ({ label, value, onChangeText, placeholder, secure, error, right, big, keyboard }: {
  label?: string; value: string; onChangeText: (v: string) => void; placeholder?: string; secure?: boolean; error?: string; right?: React.ReactNode; big?: boolean; keyboard?: 'email-address' | 'decimal-pad';
}) => {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? <Txt v="footnote" color={error ? C.error : C.secondary}>{label}</Txt> : null}
      <View style={[s.input, focus ? { borderColor: C.ink } : null, error ? { borderColor: C.error } : null, big ? { height: 64 } : null]}>
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#8E8C87" secureTextEntry={secure}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} autoCapitalize={keyboard === 'email-address' || secure ? 'none' : 'sentences'} autoCorrect={false}
          keyboardType={keyboard} style={{ flex: 1, minWidth: 0, fontSize: big ? 32 : 16, fontWeight: big ? '300' : '400', color: C.ink, paddingVertical: 0 }} />
        {right}
      </View>
      {error ? <Row gap={4}><CircleAlert size={14} color={C.error} /><Txt v="footnote" color={C.error}>{error}</Txt></Row> : null}
    </View>
  );
};

/* ---------- containers ---------- */
export const Card = ({ children, style, gold, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gold?: boolean; onPress?: () => void }) => (
  <Pressable disabled={!onPress} onPress={() => { tap(); onPress?.(); }} style={[s.card, gold ? { backgroundColor: C.goldTint, borderColor: C.gold } : null, style]}>{children}</Pressable>
);

export const ListRow = ({ title, sub, value, icon: Icon, onPress, right, last, chevron, subColor, selected }: {
  title: string; sub?: string; value?: string; icon?: LucideIcon; onPress?: () => void; right?: React.ReactNode; last?: boolean; chevron?: boolean; subColor?: string; selected?: boolean;
}) => (
  <Pressable disabled={!onPress} onPress={() => { tap(); onPress?.(); }} style={({ pressed }) => [{ paddingHorizontal: 16 }, selected ? { backgroundColor: C.goldTint } : null, pressed ? { opacity: 0.6 } : null]}>
    <View style={[s.listRow, last ? null : { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#D8D5CE' }]}>
      {Icon ? <Icon size={22} color={C.ink} strokeWidth={1.5} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt>{title}</Txt>
        {sub ? <Txt v="footnote" color={subColor}>{sub}</Txt> : null}
      </View>
      {value ? <Txt v="footnote">{value}</Txt> : null}
      {right}
      {(chevron ?? (!!onPress && !right)) ? <ChevronRight size={18} color={C.secondary} /> : null}
    </View>
  </Pressable>
);

export const Banner = ({ title, body, tone = 'error', action, onAction, icon: Icon = CircleAlert }: {
  title?: string; body?: string; tone?: 'error' | 'info' | 'gold'; action?: string; onAction?: () => void; icon?: LucideIcon;
}) => (
  <View style={[s.banner, tone === 'error' ? { borderColor: C.error, backgroundColor: '#fff' } : tone === 'gold' ? { borderColor: C.gold, backgroundColor: C.goldTint } : null]}>
    <Icon size={20} color={tone === 'error' ? C.error : C.ink} strokeWidth={1.5} />
    <View style={{ flex: 1, gap: 4 }}>
      {title ? <Txt bold color={tone === 'error' ? C.error : C.ink}>{title}</Txt> : null}
      {body ? <Txt v="footnote" color={C.ink}>{body}</Txt> : null}
    </View>
    {action ? <Link title={action} onPress={() => onAction?.()} /> : null}
  </View>
);

export const Empty = ({ icon: Icon, title, body, children }: { icon: LucideIcon; title: string; body: string; children?: React.ReactNode }) => (
  <Card style={{ padding: 24, gap: 12 }}>
    <Icon size={30} color={C.ink} strokeWidth={1.5} />
    <Txt v="headline">{title}</Txt>
    <Txt color={C.secondary}>{body}</Txt>
    {children}
  </Card>
);

export const Skeleton = ({ h = 16, w = '100%', r = 8 }: { h?: number; w?: number | `${number}%`; r?: number }) => {
  const o = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(o, { toValue: 0.45, duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View style={{ height: h, width: w, borderRadius: r, backgroundColor: C.surface, opacity: o }} />;
};

export const CardsSkeleton = () => (
  <View style={{ gap: 12 }}>
    <Skeleton h={150} r={16} /><Skeleton w="60%" /><Skeleton w="40%" h={12} />
    <Skeleton h={150} r={16} /><Skeleton w="60%" /><Skeleton w="40%" h={12} />
  </View>
);

/** Loading on first show, or forced by Demo controls. */
export const useLoading = (ms = 450) => {
  const force = useStore().demo.force;
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), ms); return () => clearTimeout(t); }, [ms]);
  return loading || force === 'loading';
};
export const useForced = () => {
  const force = useStore().demo.force;
  return { empty: force === 'empty', error: force === 'error', retry: () => { setDemo({ force: 'none' }); showToast('Updated'); } };
};

export const Progress = ({ value, mark, color = C.gold }: { value: number; mark?: number; color?: string }) => (
  <View style={{ height: mark ? 12 : 4, justifyContent: 'center' }}>
    <View style={{ height: 4, borderRadius: 2, backgroundColor: '#E6E4DF' }}>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: color, width: `${Math.min(100, value)}%` }} />
    </View>
    {mark ? <View style={{ position: 'absolute', left: `${mark}%`, width: 2, height: 12, backgroundColor: C.ink }} /> : null}
  </View>
);

export const Stats = ({ items, gold }: { items: [string, string][]; gold?: boolean }) => (
  <Card gold={gold} style={{ flexDirection: 'row' }}>
    {items.map(([v, l], i) => (
      <View key={l} style={{ flex: 1, padding: 16, gap: 4, borderLeftWidth: i && !gold ? StyleSheet.hairlineWidth : 0, borderLeftColor: '#D8D5CE' }}>
        <Text style={T.large} numberOfLines={1} adjustsFontSizeToFit>{v}</Text>
        <Txt v="footnote">{l}</Txt>
      </View>
    ))}
  </Card>
);

export const Estimate = () => <View style={s.estimate}><Txt v="caption">Estimate</Txt></View>;
export const Pill = ({ title, dark, icon: Icon }: { title: string; dark?: boolean; icon?: LucideIcon }) => (
  <View style={[s.pill, dark ? { backgroundColor: C.ink } : null]}>
    {Icon ? <Icon size={12} color={dark ? '#fff' : C.ink} /> : null}
    <Text style={{ fontSize: 12, fontWeight: '500', color: dark ? '#fff' : C.ink }}>{title}</Text>
  </View>
);
export const Avatar = ({ letter, size = 44, onPress }: { letter: string; size?: number; onPress?: () => void }) => (
  <Pressable disabled={!onPress} onPress={onPress} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.surface, borderWidth: 1, borderColor: C.hairline, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ fontSize: size > 50 ? 24 : 17, fontWeight: '600', color: C.ink }}>{letter}</Text>
  </Pressable>
);

/* ---------- overlays ---------- */
export const Sheet = ({ open, onClose, title, left = 'Cancel', right, onRight, children }: {
  open: boolean; onClose: () => void; title: string; left?: string; right?: string; onRight?: () => void; children: React.ReactNode;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(28,28,30,0.35)' }]} onPress={onClose} />
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: '#E6E4DF', alignSelf: 'center', marginTop: 8 }} />
          <Row style={{ paddingHorizontal: 24, minHeight: 52 }}>
            <View style={{ minWidth: 70 }}><Pressable onPress={onClose} hitSlop={10}><Txt color={C.goldText}>{left}</Txt></Pressable></View>
            <Txt v="headline" style={{ flex: 1, textAlign: 'center' }}>{title}</Txt>
            <View style={{ minWidth: 70, alignItems: 'flex-end' }}>{right ? <Pressable hitSlop={10} onPress={() => { tap(); onRight?.(); }}><Txt bold color={C.goldText}>{right}</Txt></Pressable> : null}</View>
          </Row>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16, gap: 12 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export const Dialog = ({ open, title, body, confirm, onConfirm, onCancel, stacked }: {
  open: boolean; title: string; body: string; confirm: string; onConfirm: () => void; onCancel: () => void; stacked?: boolean;
}) => (
  <Modal visible={open} transparent animationType="fade" onRequestClose={onCancel}>
    <View style={{ flex: 1, backgroundColor: 'rgba(28,28,30,0.35)', justifyContent: stacked ? 'flex-end' : 'center', padding: stacked ? 8 : 48, paddingBottom: stacked ? 32 : 48 }}>
      <View style={{ backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden' }}>
        <View style={{ padding: 20, gap: 8, alignItems: 'center' }}>
          <Txt v="headline" style={{ textAlign: 'center' }}>{title}</Txt>
          <Txt v="footnote" style={{ textAlign: 'center' }}>{body}</Txt>
        </View>
        <View style={{ flexDirection: stacked ? 'column' : 'row-reverse', borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#D8D5CE' }}>
          <Pressable onPress={onConfirm} style={s.dialogBtn}><Txt bold color={C.error}>{confirm}</Txt></Pressable>
          {stacked ? null : <Pressable onPress={onCancel} style={s.dialogBtn}><Txt>Cancel</Txt></Pressable>}
        </View>
      </View>
      {stacked ? <Pressable onPress={onCancel} style={{ backgroundColor: '#fff', borderRadius: 14, marginTop: 8, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}><Txt bold>Cancel</Txt></Pressable> : null}
    </View>
  </Modal>
);

const s = StyleSheet.create({
  label: { fontSize: 12, lineHeight: 16, fontWeight: '500', color: C.secondary, textTransform: 'uppercase', letterSpacing: 0.4 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 12, marginBottom: 4 },
  headerSide: { minWidth: 76, justifyContent: 'center' },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  offline: { backgroundColor: C.ink, paddingHorizontal: 24, paddingVertical: 8 },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 8, backgroundColor: 'rgba(255,255,255,0.8)' },
  button: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primary: { backgroundColor: C.ink },
  secondary: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.glassLine },
  text: { backgroundColor: 'transparent' },
  light: { backgroundColor: '#fff' },
  outline: { borderWidth: 1, borderColor: '#fff' },
  danger: { backgroundColor: 'transparent' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: C.hairline, backgroundColor: '#fff' },
  segmented: { flexDirection: 'row', backgroundColor: 'rgba(247,246,244,0.8)', borderRadius: 12, borderWidth: 1, borderColor: C.hairline, padding: 2 },
  segment: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: 'transparent' },
  segmentOn: { backgroundColor: '#fff', borderColor: C.gold },
  input: { height: 52, borderRadius: 12, borderWidth: 1, borderColor: C.glassLine, backgroundColor: C.glass, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 },
  card: { backgroundColor: C.glass, borderRadius: 16, borderWidth: 1, borderColor: C.glassLine, overflow: 'hidden' },
  listRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  banner: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: C.hairline, backgroundColor: C.surface, alignItems: 'flex-start' },
  estimate: { borderWidth: 1, borderColor: C.hairline, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1, backgroundColor: C.surface },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%' },
  dialogBtn: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
});
