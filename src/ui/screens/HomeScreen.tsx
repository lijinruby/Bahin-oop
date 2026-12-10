import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Dates } from '../../models/Dates';
import { House } from '../../models/House';
import { Money } from '../../models/Money';
import { Button, Card, Divided, EmptyState, Hero, Row, Stat } from '../components';
import { Icon } from '../Icon';
import { Screen, ScreenMeta } from '../Screen';
import { colors, radius, serif, shadow, space, text } from '../theme';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export class HomeScreen extends Screen {
  static readonly meta: ScreenMeta = { id: 'home', label: 'Home', icon: 'home-outline' };

  protected override get large(): boolean { return true; }
  protected override eyebrow(house: House): string { return Dates.monthLabel(house.month); }
  protected title(house: House): string { return `Kumusta, ${house.me?.name.split(' ')[0] ?? 'there'}`; }
  protected subtitle(house: House): string { return house.name; }

  protected override aside(house: House): React.ReactNode {
    const me = house.me;
    if (!me) return null;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="House settings" onPress={() => this.actions.openSettings()} style={s.badge}>
        <Text style={s.badgeText}>{me.initials}</Text>
      </Pressable>
    );
  }

  protected body(house: House): React.ReactNode {
    const me = house.me;
    if (!me) return <Button kind="primary" label="Add your first housemate" onPress={() => this.actions.openSettings()} />;
    const month = house.month;
    const balance = house.balances().get(me.id) ?? 0;
    const label = balance > 0 ? 'You’re owed' : balance < 0 ? 'You owe' : 'All settled';
    const mine = house.suggestedPayments().filter(t => t.from === me.id || t.to === me.id).length;
    const bills = house.ledger.inMonth(month).length;
    const subline = balance === 0
      ? `${plural(bills, 'bill')} this month · nothing to pay`
      : `${plural(bills, 'open bill')} · clears in ${plural(mine, 'payment')}`;
    const fair = house.fairness(me.id);
    const fairLabel = fair > 0 ? 'above fair share' : fair < 0 ? 'below fair share' : 'right on fair share';
    const overdue = house.pastDueBills()[0];
    const recent = house.activity.slice(0, 4);

    return (
      <>
        <Hero style={{ marginTop: 4, marginBottom: space.lg }}>
          <Text style={s.heroEyebrow}>{label.toUpperCase()}</Text>
          <Text style={s.heroAmount}>{Money.format(Math.abs(balance))}</Text>
          <Text style={s.heroSub}>{subline}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Settle up" style={s.heroBtn} onPress={() => this.actions.go('settle')}>
            <Text style={s.heroBtnText}>Settle up</Text>
            <Icon name="arrow-forward" size={18} color="#fff" />
          </Pressable>
        </Hero>

        <Row style={{ gap: 10, marginBottom: space.md }}>
          {this.quick('Add bill', 'add', colors.mint, colors.good, () => this.actions.addBill())}
          {this.quick('Settle up', 'swap-horizontal', colors.peach, '#c27a24', () => this.actions.go('settle'))}
          {this.quick('Chores', 'sparkles-outline', colors.rose, colors.bad, () => this.actions.go('chores'))}
        </Row>

        {overdue ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`${overdue.description} is past due`} style={s.alert} onPress={() => this.actions.remindDue()}>
            <View style={s.alertIcon}><Icon name="notifications-outline" size={20} color="#8a5a10" /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.alertTitle}>{overdue.description} is past due</Text>
              <Text style={[text.small, { color: '#7a6a4c' }]}>{Money.format(overdue.cents)} · send a gentle reminder</Text>
            </View>
            <Icon name="chevron-forward" size={18} />
          </Pressable>
        ) : null}

        <Row style={{ gap: 10, marginBottom: 10 }}>
          <Stat name="House bills" value={Money.format(house.ledger.total(month))} note="this month" />
          <Stat name="Your share" value={Money.format(house.ledger.shareOf(me.id, month))} note="after splits" />
        </Row>
        <Row style={{ gap: 10, marginBottom: 12 }}>
          <Stat name="Days present" value={`${me.days}/${Dates.daysInMonth(month)}`} note="at home" />
          <Stat name="Fairness" value={Money.signed(fair)} note={fairLabel} tone={fair > 0 ? 'good' : fair < 0 ? 'bad' : undefined} />
        </Row>

        <View style={s.secHead}>
          <Text style={s.secTitle}>Recent</Text>
          <Button kind="link" label="Full history" onPress={() => this.actions.go('report')} />
        </View>
        <Card style={{ paddingVertical: 2 }}>
          {recent.length ? (
            <Divided>
              {recent.map((a, i) => (
                <Row key={i} style={{ paddingVertical: 12 }}>
                  {this.activityIcon(a)}
                  <View style={{ flex: 1 }}>
                    <Text style={s.actText}>{a.message}</Text>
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

  private quick(label: string, icon: React.ComponentProps<typeof Icon>['name'], bg: string, fg: string, onPress: () => void) {
    return (
      <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.quick}>
        <View style={[s.quickIcon, { backgroundColor: bg }]}><Icon name={icon} size={22} color={fg} /></View>
        <Text style={s.quickText}>{label}</Text>
      </Pressable>
    );
  }
}

const s = StyleSheet.create({
  badge: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontWeight: '700', fontSize: 13, letterSpacing: 0.5 },
  heroEyebrow: { color: 'rgba(255,255,255,.72)', fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  heroAmount: { fontFamily: serif, color: '#fff', fontSize: 44, marginTop: 8, marginBottom: 10 },
  heroSub: { color: 'rgba(255,255,255,.82)', fontSize: 13 },
  heroBtn: { marginTop: 18, minHeight: 48, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 14, backgroundColor: 'rgba(255,255,255,.14)' },
  heroBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  quick: { flex: 1, minHeight: 96, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', gap: 9, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow.card },
  quickIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  quickText: { fontSize: 13, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  alert: { marginBottom: space.md, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#efd4a0', borderRadius: 18, backgroundColor: '#fbeacd' },
  alertIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f6d594', alignItems: 'center', justifyContent: 'center' },
  alertTitle: { fontSize: 14, fontWeight: '500', color: colors.ink },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xxl, marginBottom: space.sm, paddingHorizontal: 4 },
  secTitle: { fontFamily: serif, fontSize: 19, color: colors.ink },
  actText: { fontSize: 14, fontWeight: '500', color: colors.ink },
});
