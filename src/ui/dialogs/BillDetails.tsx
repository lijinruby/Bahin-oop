import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Dates } from '../../models/Dates';
import { House } from '../../models/House';
import { Money } from '../../models/Money';
import { Avatar, Card, Divided, Row } from '../components';
import { colors, serif, space, text } from '../theme';
import { Button, Footer, Sheet } from './Sheet';

export function BillDetails({ house, id, onClose, onEdit, onDelete }:
  { house: House; id: string; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  const bill = house.ledger.expenses.find(e => e.id === id);
  if (!bill) return null;
  const due = bill.due ? ` · due ${Dates.short(bill.due)}` : '';
  return (
    <Sheet title={bill.description} subtitle={`${bill.category} · ${Dates.short(bill.date)}${due}`} onClose={onClose}
      footer={<Footer>
        <Button label="Delete" kind="danger" onPress={onDelete} style={{ flex: 1 }} />
        <Button label="Edit bill" kind="primary" onPress={onEdit} style={{ flex: 2 }} />
      </Footer>}>
      <View style={s.total}>
        <Text style={s.amount}>{Money.format(bill.cents)}</Text>
        <Text style={text.small}>paid by {bill.payer.name} · {bill.rule.label}</Text>
      </View>
      <Card style={{ paddingVertical: 2 }}>
        <Divided>
          {[...bill.shares()].map(([memberId, cents]) => {
            const member = house.member(memberId);
            return (
              <Row key={memberId} style={{ paddingVertical: space.md }}>
                <Avatar initials={member.initials} tone={Math.max(0, house.allMembers.indexOf(member))} size={34} />
                <Text style={s.name}>{member.name}</Text>
                <Text style={s.money}>{Money.format(cents)}</Text>
              </Row>
            );
          })}
        </Divided>
      </Card>
    </Sheet>
  );
}

const s = StyleSheet.create({
  total: { alignItems: 'center', paddingVertical: space.lg },
  amount: { fontFamily: serif, fontSize: 38, color: colors.ink, marginBottom: 2 },
  name: { flex: 1, fontSize: 15, color: colors.ink },
  money: { fontSize: 15, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
});
