import { router } from 'expo-router';
import { Ellipsis } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api, cancelDeferred } from '../data/api';
import { set, setDemo, showToast, useStore } from '../data/store';
import { C } from '../theme';
import { Avatar, Button, Card, Dialog, Header, IconButton, Input, Label, Link, ListRow, Pill, Row, Screen, Segmented, Sheet, Txt, useBusy } from '../ui';

const Member = ({ name, sub, role, dark, children }: { name: string; sub: string; role: string; dark?: boolean; children?: React.ReactNode }) => (
  <Row gap={12} style={{ minHeight: 60 }}>
    <Avatar letter={name[0]} />
    <View style={{ flex: 1 }}><Txt v="headline">{name}</Txt><Txt v="footnote">{sub}</Txt></View>
    <Pill title={role} dark={dark} />
    {children}
  </Row>
);

export default function Companions() {
  const s = useStore();
  const role = s.demo.role;
  const owner = role === 'Owner';
  const [email, setEmail] = useState('');
  const [as, setAs] = useState('Viewer');
  const [manage, setManage] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  const [busy, run] = useBusy(900);
  const invite = () => {
    if (!/\S+@\S+\.\S+/.test(email)) return setError('Enter an email like name@example.com');
    run(() => {
      const who = email.split('@')[0].split('.').map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' ');
      set((x) => ({ pending: [...x.pending, { name: who, email, role: as, sent: 'Dec 9', expires: 'Dec 23' }] }));
      void api.inviteMember(email, as);
      setEmail('');
      showToast('Invite sent');
    });
  };
  return (
    <Screen wiki="Rainbow_Row|Charleston,_South_Carolina" header={<Header title="People" />}>
      <Label>Members</Label>
      <Member name={owner ? 'Alex Rivera (you)' : 'Alex Rivera'} sub="alex.rivera@gmail.com" role="Owner" dark />
      {s.jordanRemoved ? null : (
        <Member name={owner ? 'Jordan Lee' : 'Jordan Lee (you)'} sub="jordan.lee@outlook.com" role={s.jordanRole}>
          {owner ? <IconButton icon={Ellipsis} label="Change role or remove" onPress={() => setManage(true)} /> : null}
        </Member>
      )}
      {s.accepted.map((a) => <Member key={a.email} name={a.name} sub={a.email} role={a.role} />)}
      {owner ? (
        <>
          {s.pending.length ? <Label>Pending</Label> : null}
          {s.pending.map((p) => (
            <View key={p.email}>
              <Member name={p.name} sub={`Invited ${p.sent} · expires ${p.expires}`} role={p.role} />
              <Row gap={20}>
                <Link title="Resend" onPress={() => showToast(`Invite resent to ${p.email}`)} />
                <Link title="Cancel invite" color={C.error} onPress={() => { set({ pending: s.pending.filter((x) => x.email !== p.email) }); api.removeMember(p.email); showToast('Invite cancelled'); }} />
              </Row>
            </View>
          ))}
          <Label>Invite</Label>
          <Input label="Email" value={email} onChangeText={(v) => { setEmail(v); setError(''); }} placeholder="name@example.com" keyboard="email-address" error={error || undefined} />
          <Segmented options={['Editor', 'Viewer']} value={as} onChange={setAs} />
          <Txt v="footnote">{as === 'Viewer' ? 'Viewers can read everything but change nothing.' : 'Editors can change the plan, packing and their own expenses.'}</Txt>
          <Button write title="Send invite" loading={busy} onPress={invite} />
        </>
      ) : (
        <>
          <Txt v="footnote">Only the owner can invite people or change roles.</Txt>
          <Button kind="danger" write title="Leave trip" onPress={() => setLeaving(true)} />
        </>
      )}
      <Sheet open={manage} title="Jordan Lee" onClose={() => setManage(false)}>
        <Card>
          <ListRow chevron={false} title="Editor" selected={s.jordanRole === 'Editor'} onPress={() => { set({ jordanRole: 'Editor' }); void api.changeMemberRole('jordan', 'Editor'); setManage(false); showToast('Role changed'); }} />
          <ListRow chevron={false} title="Viewer" selected={s.jordanRole === 'Viewer'} last onPress={() => { set({ jordanRole: 'Viewer' }); void api.changeMemberRole('jordan', 'Viewer'); setManage(false); showToast('Role changed'); }} />
        </Card>
        <Button kind="danger" title="Remove from trip" onPress={() => { set({ jordanRemoved: true }); api.removeMember('jordan'); setManage(false); showToast('Jordan removed', () => { cancelDeferred('member:jordan'); set({ jordanRemoved: false }); }); }} />
      </Sheet>
      <Dialog open={leaving} title="Leave this trip?" body="You will lose access to the itinerary, packing list and expenses." confirm="Leave trip" onCancel={() => setLeaving(false)}
        onConfirm={() => { setLeaving(false); void api.leaveTrip(); setDemo({ role: 'Owner' }); router.dismissAll(); router.replace('/trips'); showToast('You left the trip'); }} />
    </Screen>
  );
}
