import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Dates } from '../../models/Dates';
import { House } from '../../models/House';
import { Money } from '../../models/Money';
import { Bar, Card, Divided, EmptyState, Eyebrow, Row, SectionLabel } from '../components';
import { Icon } from '../Icon';
import { Screen, ScreenMeta } from '../Screen';
import { colors, serif, text } from '../theme';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** This page remembers which month is on show, so it keeps its own state. */
export class ReportScreen extends Screen<{ month: string | null }> {
  static readonly meta: ScreenMeta = { id: 'report', label: 'Report', icon: 'trending-up' };
  state = { month: null as string | null };

  /** The month on show. Until you move it, it follows the house's current month. */
  private month(house: House): string { return this.state.month ?? house.month; }

  /** The first and last months that have bills (or the current month). You cannot step outside them. */
  private range(house: House): [string, string] {
    const months = [...house.ledger.expenses.map(e => e.date.slice(0, 7)), house.month].sort();
    return [months[0], months[months.length - 1]];
  }

  private shift(delta: number): void {
    const house = this.props.house;
    const [min, max] = this.range(house);
    const next = Dates.shiftMonth(this.month(house), delta);
    if (next >= min && next <= max) this.setState({ month: next });
  }

  protected title(): string { return 'Monthly report'; }
  protected subtitle(): string { return 'Who paid what, and who’s fair'; }

  protected override aside(house: House): React.ReactNode {
    const [min, max] = this.range(house);
    const month = this.month(house);
    const step = (label: string, icon: 'chevron-back' | 'chevron-forward', off: boolean, delta: number) => (
      <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={() => this.shift(delta)}
        style={[s.step, off && { opacity: 0.4 }]}><Icon name={icon} size={18} /></Pressable>
    );
    return <Row style={{ gap: 8 }}>{step('Previous month', 'chevron-back', month <= min, -1)}{step('Next month', 'chevron-forward', month >= max, 1)}</Row>;
  }

  protected body(house: House): React.ReactNode {
    const month = this.month(house);
    const bills = house.ledger.inMonth(month);
    const total = house.ledger.total(month);
    const categories = new Map<string, number>();
    for (const e of bills) categories.set(e.category, (categories.get(e.category) ?? 0) + e.cents);
    const sorted = [...categories].sort((a, b) => b[1] - a[1]);
    const biggest = [...bills].sort((a, b) => b.cents - a.cents)[0];
    const topCategory = sorted[0]?.[1] ?? 1;

    const rows = house.reportMembers(month).map(m => ({
      member: m, paid: house.ledger.paidBy(m.id, month), share: house.ledger.shareOf(m.id, month), delta: house.fairness(m.id, month),
    })).sort((a, b) => b.delta - a.delta);
    const topPaid = Math.max(1, ...rows.map(r => r.paid));

    return (
      <>
        <Card style={{ padding: 18, marginTop: 18 }}>
          <Eyebrow>{Dates.monthLabel(month)}</Eyebrow>
          <Text style={s.big}>{Money.format(total)}</Text>
          <Text style={text.small}>{plural(bills.length, 'bill')} · {categories.size === 1 ? '1 category' : `${categories.size} categories`}</Text>
          {biggest ? (
            <Row style={s.biggest}>
              <Icon name="document-text-outline" size={18} color={colors.muted} />
              <Text style={{ flex: 1, fontSize: 14, color: colors.ink }}>Biggest: {biggest.description}</Text>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{Money.format(biggest.cents)}</Text>
            </Row>
          ) : null}
        </Card>

        <SectionLabel>Where it went</SectionLabel>
        <Card>
          {sorted.length ? sorted.map(([name, cents]) => (
            <View key={name} style={{ paddingTop: 11, paddingBottom: 6 }}>
              <View style={s.line}><Text style={s.lineText}>{name}</Text><Text style={[s.lineText, { color: colors.muted }]}>{Money.format(cents)}</Text></View>
              <Bar ratio={cents / topCategory} />
            </View>
          )) : <EmptyState icon="pie-chart-outline" title="Quiet month" message="No bills were logged in this month." />}
        </Card>

        <SectionLabel>Fairness scoreboard</SectionLabel>
        <Card style={{ paddingVertical: 2 }}>
          <Divided>
            {rows.map(r => (
              <View key={r.member.id} style={{ paddingTop: 13, paddingBottom: 14 }}>
                <Row style={{ gap: 10 }}>
                  {this.avatar(r.member, 34)}
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{r.member.name}{r.member.active ? '' : ' (left)'}</Text>
                    <Text style={[text.small, { fontSize: 11 }]}>paid {Money.format(r.paid)} · fair share {Money.format(r.share)}</Text>
                  </View>
                  <Text style={[s.delta, r.delta >= 0 ? s.deltaGood : s.deltaBad]}>{Money.signed(r.delta)}</Text>
                </Row>
                <Bar ratio={r.paid / topPaid} />
              </View>
            ))}
          </Divided>
        </Card>
        <Text style={s.foot}>Green means they covered more than their fair share this month.</Text>

        <SectionLabel>History</SectionLabel>
        <Card style={{ paddingVertical: 2 }}>
          {house.activity.length ? (
            <Divided>
              {house.activity.map((a, i) => (
                <Row key={i} style={{ paddingVertical: 12 }}>
                  {this.activityIcon(a)}
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{a.message}</Text>
                    <Text style={text.small}>{this.timeAgo(a.at)}</Text>
                  </View>
                </Row>
              ))}
            </Divided>
          ) : <EmptyState icon="time-outline" title="Nothing yet" message="Bills, payments and chores will show up here as they happen." />}
        </Card>
      </>
    );
  }
}

const s = StyleSheet.create({
  step: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  big: { fontFamily: serif, fontSize: 40, color: colors.ink, marginTop: 8, marginBottom: 4 },
  biggest: { marginTop: 14, paddingVertical: 11, paddingHorizontal: 14, gap: 8, borderRadius: 14, backgroundColor: '#f3f1e8' },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  lineText: { fontSize: 14, color: colors.ink },
  name: { fontSize: 14, fontWeight: '500', color: colors.ink },
  delta: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, overflow: 'hidden', fontSize: 12, fontWeight: '700' },
  deltaGood: { backgroundColor: colors.mint, color: colors.good },
  deltaBad: { backgroundColor: colors.rose, color: colors.bad },
  foot: { marginVertical: 14, marginHorizontal: 4, color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
