import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BahinError } from '../../models/BahinError';
import { House } from '../../models/House';
import { Member } from '../../models/Member';
import { Avatar, Card, Divided, Eyebrow, IconCircle, Row } from '../components';
import { confirm } from '../confirm';
import { haptic } from '../haptics';
import { Icon } from '../Icon';
import { colors, radius, space, text } from '../theme';
import { Button, ErrorText, Footer, Sheet } from './Sheet';

interface Props {
  house: House;
  onChanged: () => void;
  onFastForward: () => void;
  onReset: () => void;
  onClose: () => void;
}

/** Runs something that may throw a BahinError and reports its message, instead of crashing. */
function useGuard(): [string, (work: () => void) => void] {
  const [error, setError] = useState('');
  return [error, (work: () => void) => {
    try {
      work();
      setError('');
    } catch (e) {
      if (!(e instanceof BahinError)) console.error(e);
      haptic.warn();
      setError(e instanceof BahinError ? e.message : 'Something went wrong. Please try again.');
    }
  }];
}

/** Days present with a − and + button, so nobody has to type a number. */
function DaysStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const step = (delta: number) => { haptic.tap(); onChange(Math.max(0, Math.min(31, value + delta))); };
  return (
    <View style={s.stepper}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fewer days" onPress={() => step(-1)} style={s.stepBtn}><Icon name="remove" size={20} /></Pressable>
      <Text style={s.stepValue} accessibilityLabel={`${value} days present`}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="More days" onPress={() => step(1)} style={s.stepBtn}><Icon name="add" size={20} /></Pressable>
    </View>
  );
}

/** The editor that opens under a housemate (or under "Add housemate"). */
function MemberEditor({ house, member, guard, onChanged, onDone }:
  { house: House; member?: Member; guard: (work: () => void) => void; onChanged: () => void; onDone: () => void }) {
  const [name, setName] = useState(member?.name ?? '');
  const [days, setDays] = useState(member?.days ?? 30);
  const isMe = !!member && member.id === house.me?.id;

  const save = () => guard(() => {
    if (member) house.updateMember(member.id, name, days);
    else house.addMember(name, days);
    haptic.success();
    onChanged();
    onDone();
  });
  const remove = async () => {
    if (!member) return;
    if (!(await confirm(`Remove ${member.name}?`, 'Their past bills stay in the history.', 'Remove'))) return;
    guard(() => { house.removeMember(member.id); onChanged(); onDone(); });
  };

  return (
    <View style={s.editor}>
      <TextInput style={s.input} value={name} onChangeText={setName} maxLength={40} placeholder="Name" accessibilityLabel="Name" autoFocus={!member} />
      <Row style={{ justifyContent: 'space-between', marginTop: space.md }}>
        <View>
          <Text style={s.fieldLabel}>Days present</Text>
          <Text style={text.small}>this month</Text>
        </View>
        <DaysStepper value={days} onChange={setDays} />
      </Row>
      <Row style={{ marginTop: space.lg, gap: space.sm }}>
        {member && !isMe ? <Button label="Make me" onPress={() => guard(() => { house.setMe(member.id); onChanged(); onDone(); })} style={{ flex: 1 }} /> : null}
        {member && !isMe ? <Button label="Remove" kind="danger" onPress={remove} style={{ flex: 1 }} /> : null}
        <Button label={member ? 'Save' : 'Add housemate'} kind="primary" onPress={save} style={{ flex: member && !isMe ? 1 : 2 }} />
      </Row>
    </View>
  );
}

export function Settings({ house, onChanged, onFastForward, onReset, onClose }: Props) {
  const [error, guard] = useGuard();
  const [open, setOpen] = useState<string | null>(null); // a member id, "new", or nothing
  const toggle = (id: string) => { haptic.tap(); setOpen(open === id ? null : id); };

  return (
    <Sheet title={house.name} subtitle={`${house.members.length} housemate${house.members.length === 1 ? '' : 's'}`} onClose={onClose}
      footer={<Footer><Button label="Done" kind="primary" onPress={onClose} style={{ flex: 1 }} /></Footer>}>
      <Eyebrow style={{ marginBottom: space.sm, marginLeft: 4 }}>Housemates</Eyebrow>
      <Card style={{ paddingVertical: 0, marginTop: 0 }}>
        <Divided>
          {house.members.map(m => {
            const me = m.id === house.me?.id;
            return (
              <View key={m.id}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${m.name}, ${m.days} days. Tap to edit`} accessibilityState={{ expanded: open === m.id }}
                  onPress={() => toggle(m.id)} style={s.member}>
                  <Avatar initials={m.initials} tone={Math.max(0, house.allMembers.indexOf(m))} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{m.name}</Text>
                    <Text style={text.small}>{m.days} days this month</Text>
                  </View>
                  {me ? <View style={s.you}><Text style={s.youText}>You</Text></View> : null}
                  <Icon name={open === m.id ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
                </Pressable>
                {open === m.id ? <MemberEditor house={house} member={m} guard={guard} onChanged={onChanged} onDone={() => setOpen(null)} /> : null}
              </View>
            );
          })}
          <View>
            <Pressable accessibilityRole="button" accessibilityLabel="Add housemate" onPress={() => toggle('new')} style={s.member}>
              <IconCircle name="person-add-outline" size={40} bg={colors.mint} color={colors.good} />
              <Text style={[s.name, { flex: 1, color: colors.good }]}>Add housemate</Text>
            </Pressable>
            {open === 'new' ? <MemberEditor house={house} guard={guard} onChanged={onChanged} onDone={() => setOpen(null)} /> : null}
          </View>
        </Divided>
      </Card>
      <ErrorText message={error} />

      <Eyebrow style={{ marginTop: space.xxl, marginBottom: space.sm, marginLeft: 4 }}>Demo tools</Eyebrow>
      <View style={s.demo}>
        <Text style={s.demoText}>Jump the clock to the end of the month so due dates pass and repeating bills appear. Handy for showing the app.</Text>
        <Button label="Fast-forward to month end" onPress={onFastForward} style={{ marginTop: space.md }} />
        <Button label="Erase everything and start over" kind="danger" onPress={onReset} style={{ marginTop: space.sm }} />
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  member: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  name: { fontSize: 15, fontWeight: '500', color: colors.ink },
  you: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: radius.pill, backgroundColor: colors.mint },
  youText: { fontSize: 11.5, fontWeight: '700', color: colors.good },
  editor: { paddingBottom: space.lg, paddingTop: 2 },
  input: { minHeight: 48, paddingHorizontal: space.md, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: colors.bg, color: colors.ink, fontSize: 16 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4, borderRadius: radius.pill, backgroundColor: '#ece9dd' },
  stepBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 40, fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'center', fontVariant: ['tabular-nums'] },
  demo: { padding: space.lg, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: '#d9d5c7', backgroundColor: 'rgba(255,255,255,.5)' },
  demoText: { fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: 'center' },
});
