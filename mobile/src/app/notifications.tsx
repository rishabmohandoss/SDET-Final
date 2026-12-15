import { router } from 'expo-router';
import { Bell, CloudRain, ListChecks, Settings, UserPlus, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Notice } from '../data/seed';
import { api } from '../data/api';
import { set, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { Button, Empty, Header, IconButton, Label, Link, Row, Screen, tap, Txt, useForced } from '../ui';

const ICONS: Record<string, typeof Bell> = { list: ListChecks, invite: UserPlus, wallet: Wallet, rain: CloudRain, bell: Bell };

export default function Notifications() {
  const s = useStore();
  const { empty } = useForced();
  const [gone, setGone] = useState('');
  const notices = empty ? [] : s.notices;
  const unread = notices.filter((n) => n.unread).length;
  const remove = (id: string) => set((x) => ({ notices: x.notices.filter((n) => n.id !== id) }));
  const read = (id: string) => { void api.markNotificationsRead([id]); set((x) => ({ notices: x.notices.map((n) => (n.id === id ? { ...n, unread: false } : n)) })); };
  const open = (n: Notice) => {
    tap(); read(n.id);
    if (n.gone) return setGone(n.id);
    if (n.go) router.push(n.go as never);
  };
  const item = (n: Notice) => {
    const Icon = ICONS[n.icon] ?? Bell;
    return (
      <Pressable key={n.id} onPress={() => open(n)} style={{ borderBottomWidth: 0.5, borderBottomColor: '#D8D5CE', paddingBottom: 12, gap: 8 }}>
        <Row gap={10} style={{ alignItems: 'flex-start' }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 8, backgroundColor: n.unread ? C.gold : 'transparent' }} />
          <Icon size={22} color={C.ink} strokeWidth={1.5} />
          <View style={{ flex: 1, gap: 2 }}>
            <Row><Txt v="headline" style={{ flex: 1 }}>{n.title}</Txt><Txt v="caption">{n.time}</Txt></Row>
            <Txt v="footnote" color={C.ink}>{n.body}</Txt>
            {n.invite ? (
              <Row style={{ marginTop: 8 }}>
                <Button write title="Accept" style={{ flex: 1, minHeight: 44 }} onPress={() => { set({ joinedLisbon: true }); void api.respondToInvite(true); remove(n.id); showToast('You joined Lisbon'); router.push('/trip/lisbon'); }} />
                <Button kind="secondary" write title="Decline" style={{ flex: 1, minHeight: 44 }} onPress={() => { void api.respondToInvite(false); remove(n.id); showToast('Invitation declined'); }} />
              </Row>
            ) : null}
            {gone === n.id ? (
              <View style={{ marginTop: 8, gap: 2 }}>
                <Txt bold>This trip is no longer available</Txt>
                <Txt v="footnote">Priya Shah deleted Lisbon or removed you. The notification will clear in 7 days.</Txt>
                <Link title="Dismiss" onPress={() => remove(n.id)} />
              </View>
            ) : null}
          </View>
        </Row>
      </Pressable>
    );
  };
  return (
    <Screen wiki="Zion_National_Park" header={<Header title="Notifications" right={<IconButton icon={Settings} label="Settings" color={C.goldText} onPress={() => router.push('/settings')} />} />}>
      {!notices.length ? (
        <Empty icon={Bell} title="You’re all caught up" body="Trip reminders, rain alerts, budget warnings and invitations will show up here.">
          <Button kind="secondary" title="Notification settings" onPress={() => router.push('/settings')} />
        </Empty>
      ) : <>
        {unread ? <View style={{ alignItems: 'flex-end' }}><Link title="Mark all read" onPress={() => { void api.markNotificationsRead(s.notices.filter((n) => n.unread).map((n) => n.id)); set((x) => ({ notices: x.notices.map((n) => ({ ...n, unread: false })) })); }} /></View> : null}
        <Label>{unread ? `Today · ${unread} unread` : 'Today'}</Label>
        {notices.filter((n) => n.today).map(item)}
        <Label>Earlier</Label>
        {notices.filter((n) => !n.today).map(item)}
      </>}
    </Screen>
  );
}
