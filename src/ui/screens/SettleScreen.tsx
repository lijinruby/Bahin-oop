import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { House } from '../../models/House';
import { Money } from '../../models/Money';
import { Bar, Button, Card, Divided, EmptyState, Eyebrow, Hero, Row, SectionLabel } from '../components';
import { Icon } from '../Icon';
import { Screen, ScreenMeta } from '../Screen';
import { colors, radius, serif, shadow, space, text } from '../theme';

export class SettleScreen extends Screen {
  static readonly meta: ScreenMeta = { id: 'settle', label: 'Settle', icon: 'swap-horizontal' };

  protected title(): string { return 'Settle up'; }
  protected subtitle(): string { return 'Fewest payments clears everything'; }

  protected body(house: House): React.ReactNode {
    const transfers = house.suggestedPayments();
    const balances = house.balances();
    const raw = house.rawDebts();
    const debtors = house.members.filter(m => (balances.get(m.id) ?? 0) < 0);

    return (
      <>
        <Hero style={{ marginTop: space.xl, marginBottom: space.lg }}>
          <Eyebrow style={{ color: 'rgba(255,255,255,.72)' }}>Debt simplification</Eyebrow>
          <Row style={{ gap: 22, marginTop: 10, marginBottom: 14 }}>
            <View><Text style={s.flowNumber}>{raw}</Text><Text style={s.flowLabel}>raw debts</Text></View>
            <Icon name="arrow-forward" size={18} color="rgba(255,255,255,.7)" />
            <View><Text style={[s.flowNumber, { color: colors.gold }]}>{transfers.length}</Text><Text style={s.flowLabel}>payments</Text></View>
          </Row>
          <Text style={s.heroSub}>Bahin nets everyone’s balances, then matches the biggest debtor to the biggest creditor until nothing is left.</Text>
        </Hero>

        {transfers.length ? (
          <>
            <SectionLabel>{`Pay these ${transfers.length}`}</SectionLabel>
            {transfers.map((t, i) => {
              const from = house.member(t.from);
              const to = house.member(t.to);
              return (
                <View key={`${t.from}-${t.to}`} style={s.pay}>
                  <Row>
                    {this.avatar(from)}
                    <Icon name="arrow-forward" size={16} color={colors.muted} />
                    {this.avatar(to)}
                    <View style={{ flex: 1 }}>
                      <Text style={s.payTitle}>{from.name.split(' ')[0]} → {to.name.split(' ')[0]}</Text>
                      <Text style={text.small}>GCash transfer (simulated)</Text>
                    </View>
                    <Text style={s.payMoney}>{Money.format(t.cents)}</Text>
                  </Row>
                  <Button kind="mint" label="Mark as paid" onPress={() => this.actions.pay(i)} style={{ marginTop: 12, borderWidth: 0 }}
                    icon={<Icon name="checkmark-circle-outline" size={17} color={colors.good} />} />
                </View>
              );
            })}
          </>
        ) : (
          <Card style={{ marginTop: space.xl }}><EmptyState icon="checkmark-circle-outline" title="All settled" message="Everyone is square. There is nothing to pay right now." /></Card>
        )}

        <SectionLabel>Net balances</SectionLabel>
        <Card style={{ paddingVertical: 2 }}>
          <Divided>
            {house.members.map(m => {
              const cents = balances.get(m.id) ?? 0;
              return (
                <Row key={m.id} style={{ paddingVertical: 12 }}>
                  {this.avatar(m)}
                  <Text style={[s.netName, { flex: 1 }]}>{m.name}</Text>
                  <Text style={[s.netMoney, { color: cents > 0 ? colors.good : cents < 0 ? colors.bad : colors.muted }]}>
                    {cents === 0 ? Money.format(0) : Money.signed(cents)}
                  </Text>
                </Row>
              );
            })}
          </Divided>
        </Card>

        {debtors.length ? (
          <>
            <SectionLabel>Reminder ladder</SectionLabel>
            {debtors.map(m => {
              const sent = house.reminderCount(m.id);
              const fill = Math.min(1, (sent + 1) / house.ladder.length);
              return (
                <View key={m.id} style={s.remind}>
                  <Row>
                    <View style={s.bell}><Icon name="notifications-outline" size={18} color={colors.good} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.netName}>{m.name}</Text>
                      <Text style={text.small}>{Money.format(-(balances.get(m.id) ?? 0))} open · next: {house.nextReminderLabel(m.id)}</Text>
                    </View>
                    <Button label="Send" onPress={() => this.actions.nudge(m.id)} style={{ minHeight: 32, borderRadius: 999, backgroundColor: colors.bg }} />
                  </Row>
                  <Bar ratio={fill} />
                </View>
              );
            })}
          </>
        ) : null}
        <Text style={s.foot}>Payments and reminders are simulated. Bahin doesn’t move real money.</Text>
      </>
    );
  }
}

const s = StyleSheet.create({
  flowNumber: { fontFamily: serif, fontSize: 46, color: '#fff' },
  flowLabel: { color: 'rgba(255,255,255,.75)', fontSize: 12 },
  heroSub: { color: 'rgba(255,255,255,.82)', fontSize: 13 },
  pay: { marginBottom: space.md, padding: space.lg, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow.card },
  payTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  payMoney: { fontSize: 16, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
  empty: { marginVertical: 14, color: colors.muted },
  netName: { fontSize: 15, fontWeight: '500', color: colors.ink },
  netMoney: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  remind: { marginBottom: space.md, paddingTop: space.md, paddingHorizontal: space.lg, paddingBottom: space.lg, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow.card },
  bell: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  foot: { marginVertical: 16, textAlign: 'center', color: colors.muted, fontSize: 11.5 },
});
