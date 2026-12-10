import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { BahinError } from '../../models/BahinError';
import { Expense, ExpenseFactory } from '../../models/Expense';
import { House } from '../../models/House';
import { SplitRule } from '../../models/SplitRule';
import { Avatar, Card, Chip, Divided, Row } from '../components';
import { haptic } from '../haptics';
import { Icon } from '../Icon';
import { colors, radius, serif, space } from '../theme';
import { DateField } from './DateField';
import { Button, ErrorText, Footer, Sheet } from './Sheet';

const RULES = [
  { value: '', label: 'Default' }, { value: 'equal', label: 'Equal' },
  { value: 'days', label: 'By days' }, { value: 'custom', label: 'Custom' },
];
const RULE_HELP: Record<string, string> = {
  '': 'Uses the usual rule for this category.', equal: 'Everyone chosen pays the same.',
  days: 'People who were home longer pay more.', custom: 'You decide each person’s weight.',
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <View style={{ marginTop: space.lg }}><Text style={s.label}>{label}</Text>{children}</View>
);

/** One form for both adding and editing a bill, so the two can never drift apart. */
export function BillForm({ house, bill, onClose, onSaved }: { house: House; bill?: Expense; onClose: () => void; onSaved: () => void }) {
  const saved = bill?.toJSON();
  const latest = house.ledger.expenses.map(e => e.date).sort().pop();
  // Someone who left stays in the list only for the bill they were already part of.
  const people = house.allMembers.filter(m => m.active || bill?.people.some(p => p.id === m.id));
  const payers = house.allMembers.filter(m => m.active || m.id === bill?.payer.id);
  const tag = (m: { active: boolean; name: string }) => m.name + (m.active ? '' : ' (left)');

  const [kind, setKind] = useState<string>(bill?.kind ?? ExpenseFactory.kinds[0]);
  const [description, setDescription] = useState(bill?.description ?? '');
  const [amount, setAmount] = useState(bill ? (bill.cents / 100).toFixed(2) : '');
  const [date, setDate] = useState(bill?.date ?? house.clock ?? latest ?? house.today);
  const [due, setDue] = useState(bill?.due ?? '');
  const [payerId, setPayerId] = useState(bill?.payer.id ?? house.me?.id ?? people[0]?.id ?? '');
  const [rule, setRule] = useState<string>(saved?.rule?.type ?? '');
  const [chosen, setChosen] = useState<Record<string, boolean>>(
    Object.fromEntries(people.map(m => [m.id, !bill || bill.people.some(p => p.id === m.id)])));
  const [weights, setWeights] = useState<Record<string, string>>(
    Object.fromEntries(people.map(m => [m.id, String(saved?.rule?.weights?.[m.id] ?? 1)])));
  const [repeat, setRepeat] = useState(false);
  const [error, setError] = useState('');

  const submit = () => {
    try {
      const peopleIds = people.filter(m => chosen[m.id]).map(m => m.id);
      const form = {
        kind, description, amount, date, due, payerId, peopleIds, repeat,
        rule: rule ? SplitRule.create(rule, Object.fromEntries(peopleIds.map(id => [id, Number(weights[id])]))) : undefined,
      };
      if (bill) house.updateBill(bill.id, form);
      else house.addBill(form);
      haptic.success();
      onSaved();
    } catch (e) {
      if (!(e instanceof BahinError)) console.error(e);
      haptic.warn();
      setError(e instanceof BahinError ? e.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <Sheet title={bill ? 'Edit bill' : 'Add a bill'} onClose={onClose}
      footer={<Footer>
        <Button label="Cancel" onPress={onClose} style={{ flex: 1 }} />
        <Button label={bill ? 'Save changes' : 'Save bill'} kind="primary" onPress={submit} style={{ flex: 2 }} />
      </Footer>}>
      <View style={s.amountBox}>
        <Text style={s.peso}>₱</Text>
        <TextInput style={[s.amount, { width: Math.min(250, Math.max(120, (amount.length || 4) * 26 + 20)) }]} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00"
          placeholderTextColor="#c4c1b3" accessibilityLabel="Amount" />
      </View>

      <Field label="Description">
        <TextInput style={s.input} value={description} onChangeText={setDescription} maxLength={60} placeholder="e.g. VECO electricity" accessibilityLabel="Description" />
      </Field>

      <Field label="Category">
        <View style={s.chips}>
          {ExpenseFactory.kinds.map(k => <Chip key={k} label={ExpenseFactory.label(k)} on={k === kind} onPress={() => setKind(k)} />)}
        </View>
      </Field>

      <View style={[s.two, { marginTop: space.lg }]}>
        <DateField label="Bill date" value={date} onChange={setDate} />
        <DateField label="Due date" value={due} onChange={setDue} optional />
      </View>

      <Field label="Paid by">
        <View style={s.chips}>
          {payers.map(m => <Chip key={m.id} label={tag(m)} on={m.id === payerId} onPress={() => setPayerId(m.id)} />)}
        </View>
      </Field>

      <Field label="How to split">
        <View style={s.segment}>
          {RULES.map(r => (
            <Pressable key={r.value} accessibilityRole="button" accessibilityLabel={r.label} accessibilityState={{ selected: r.value === rule }}
              onPress={() => { haptic.tap(); setRule(r.value); }} style={[s.segItem, r.value === rule && s.segOn]}>
              <Text style={[s.segText, r.value === rule && { color: '#fff' }]}>{r.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.help}>{RULE_HELP[rule]}</Text>
      </Field>

      <Field label="Split among">
        <Card style={{ paddingVertical: 2, marginVertical: 0 }}>
          <Divided>
            {people.map(m => (
              <Row key={m.id} style={{ minHeight: 54 }}>
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: chosen[m.id] }} accessibilityLabel={tag(m)}
                  onPress={() => { haptic.tap(); setChosen({ ...chosen, [m.id]: !chosen[m.id] }); }} style={s.person}>
                  <Avatar initials={m.initials} tone={Math.max(0, house.allMembers.indexOf(m))} size={32} />
                  <Text style={s.personName}>{tag(m)}</Text>
                </Pressable>
                {rule === 'custom' && chosen[m.id] ? (
                  <TextInput style={s.weight} value={weights[m.id]} keyboardType="decimal-pad" accessibilityLabel={`Weight for ${m.name}`}
                    onChangeText={t => setWeights({ ...weights, [m.id]: t })} selectTextOnFocus />
                ) : null}
                <View style={[s.check, chosen[m.id] && s.checkOn]}>{chosen[m.id] ? <Icon name="checkmark" size={15} color="#fff" /> : null}</View>
              </Row>
            ))}
          </Divided>
        </Card>
      </Field>

      {bill ? null : (
        <View style={s.repeat}>
          <View style={{ flex: 1 }}>
            <Text style={s.personName}>Repeat every month</Text>
            <Text style={s.help}>For rent, WiFi and other regular bills.</Text>
          </View>
          <Switch value={repeat} onValueChange={v => { haptic.tap(); setRepeat(v); }} accessibilityLabel="Repeat every month"
            trackColor={{ true: colors.green, false: '#dcd8ca' }} />
        </View>
      )}
      <ErrorText message={error} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.ink, marginBottom: 8 },
  amountBox: { marginTop: space.sm, paddingVertical: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  peso: { fontFamily: serif, fontSize: 30, color: colors.muted },
  amount: { flexGrow: 0, flexShrink: 1, fontFamily: serif, fontSize: 40, color: colors.ink, textAlign: 'center', padding: 0, ...({ outlineStyle: 'none' } as object) },
  input: { minHeight: 48, paddingHorizontal: space.md, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: '#fff', color: colors.ink, fontSize: 15 },
  two: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: radius.sm + 2, backgroundColor: '#ece9dd' },
  segItem: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm - 2 },
  segOn: { backgroundColor: colors.green },
  segText: { fontSize: 13, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  help: { marginTop: 8, fontSize: 12.5, lineHeight: 17, color: colors.muted },
  person: { flex: 1, minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: space.md },
  personName: { fontSize: 15, fontWeight: '500', color: colors.ink },
  weight: { width: 58, minHeight: 36, paddingHorizontal: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 10, backgroundColor: '#fff', color: colors.ink, fontSize: 15, textAlign: 'center' },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#cfcbbb', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.green, borderColor: colors.green },
  repeat: { marginTop: space.xl, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
});
