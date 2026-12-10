import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Dates } from '../../models/Dates';
import { House } from '../../models/House';
import { Money } from '../../models/Money';
import { Button, Card, Chip, EmptyState, Row, SectionLabel, Stat } from '../components';
import { Icon } from '../Icon';
import { Screen, ScreenMeta } from '../Screen';
import { colors, space, text } from '../theme';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const ordinal = (n: number) => {
  const teens = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teens ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
};

/** Bills grouped by month, with chips to show only one category. */
export class BillsScreen extends Screen<{ filter: string }> {
  static readonly meta: ScreenMeta = { id: 'bills', label: 'Bills', icon: 'receipt-outline' };
  state = { filter: 'All' };

  protected title(): string { return 'Bills'; }
  protected subtitle(): string { return 'Every shared expense in one place'; }

  protected override aside(): React.ReactNode {
    return <Button kind="primary" label="Add" icon={<Icon name="add" size={18} color="#fff" />} onPress={() => this.actions.addBill()}
      style={{ borderRadius: 999, minHeight: 42, paddingHorizontal: 16 }} />;
  }

  protected body(house: House): React.ReactNode {
    if (!house.ledger.expenses.length) {
      return <EmptyState icon="receipt-outline" title="No bills yet" message="Add the first bill and Bahin will work out who owes what."
        actionLabel="Add a bill" onAction={() => this.actions.addBill()} />;
    }
    const month = house.month;
    const categories = ['All', ...new Set(house.ledger.expenses.map(e => e.category))];
    const filter = categories.includes(this.state.filter) ? this.state.filter : 'All';
    const shown = house.ledger.expenses.filter(e => filter === 'All' || e.category === filter);
    const months = [...new Set(shown.map(e => e.date.slice(0, 7)))].sort().reverse();

    return (
      <>
        <Row style={{ gap: 10, marginTop: space.lg, marginBottom: space.sm }}>
          <Stat name="This month" value={Money.format(house.ledger.total(month))} note={plural(house.ledger.inMonth(month).length, 'bill')} />
          <Stat name="All time" value={Money.format(house.ledger.total())} note={plural(house.ledger.expenses.length, 'bill')} />
        </Row>
        {this.repeating(house)}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chips} contentContainerStyle={{ gap: 8, paddingHorizontal: space.xl }}>
          {categories.map(c => <Chip key={c} label={c} on={c === filter} onPress={() => this.setState({ filter: c })} />)}
        </ScrollView>

        {months.map(m => {
          const bills = shown.filter(e => e.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date));
          const total = bills.reduce((sum, e) => sum + e.cents, 0);
          return (
            <View key={m}>
              <View style={s.monthHead}>
                <Text style={s.monthName}>{Dates.monthLabel(m).toUpperCase()}</Text>
                <Text style={s.monthTotal}>{Money.format(total)}</Text>
              </View>
              <Card style={{ paddingVertical: 0, paddingHorizontal: 0, overflow: 'hidden', marginVertical: 0 }}>
                {this.billRows(bills, house.today)}
              </Card>
            </View>
          );
        })}
        <Text style={s.hint}>Tip: drag a bill to the left to edit or delete it.</Text>
      </>
    );
  }

  /** The bills that come back every month, each with a way to stop it. */
  private repeating(house: House): React.ReactNode {
    if (!house.recurring.length) return null;
    return (
      <>
        <SectionLabel>Repeats every month</SectionLabel>
        <Card style={{ paddingVertical: 2, marginVertical: 0 }}>
          {house.recurring.map((r, i) => (
            <View key={r.id} style={[s.repeatRow, i < house.recurring.length - 1 && s.divider]}>
              <View style={s.repeatIcon}><Icon name="repeat" size={20} color={colors.good} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.repeatTitle} numberOfLines={1}>{r.description}</Text>
                <Text style={text.small}>{Money.format(r.cents)} · every month on the {ordinal(r.day)}</Text>
              </View>
              <Button kind="link" label="Stop" onPress={() => this.actions.stopRepeat(r.id)} />
            </View>
          ))}
        </Card>
      </>
    );
  }
}

const s = StyleSheet.create({
  chips: { marginHorizontal: -space.xl, marginTop: space.xl, marginBottom: space.xs, flexGrow: 0 },
  monthHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space.xl, marginBottom: space.sm, paddingHorizontal: 4 },
  monthName: { fontSize: 11, fontWeight: '700', letterSpacing: 1.4, color: colors.eyebrow },
  monthTotal: { fontSize: 13, fontWeight: '600', color: colors.muted, fontVariant: ['tabular-nums'] },
  repeatRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 66, paddingVertical: 10 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  repeatIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  repeatTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  hint: { marginTop: space.xl, marginBottom: space.sm, textAlign: 'center', fontSize: 12, color: colors.muted },
});
