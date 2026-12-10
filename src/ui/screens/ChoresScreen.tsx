import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { House } from '../../models/House';
import { Button, EmptyState, Row } from '../components';
import { Icon } from '../Icon';
import { Screen, ScreenMeta } from '../Screen';
import { colors, radius, shadow, space } from '../theme';

/** The round check box. It pops when you tick it. */
function Tick({ done, label, onPress }: { done: boolean; label: string; onPress: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    scale.setValue(0.7);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 160, useNativeDriver: false }).start();
  }, [done, scale]);
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={label} onPress={onPress} hitSlop={6}>
      <Animated.View style={[s.tick, done && s.tickOn, { transform: [{ scale }] }]}>
        {done ? <Icon name="checkmark" size={19} color="#fff" /> : null}
      </Animated.View>
    </Pressable>
  );
}

export class ChoresScreen extends Screen {
  static readonly meta: ScreenMeta = { id: 'chores', label: 'Chores', icon: 'list-outline' };

  protected title(): string { return 'Chores'; }
  protected subtitle(house: House): string { return house.chores.weekLabel; }

  protected override aside(house: House): React.ReactNode {
    return <View style={s.badge}><Text style={s.badgeText}>{house.chores.completed}/{house.chores.chores.length} done</Text></View>;
  }

  protected body(house: House): React.ReactNode {
    if (!house.members.length) {
      return <EmptyState icon="people-outline" title="No housemates yet" message="Add a housemate and the chore rotation starts by itself."
        actionLabel="Add housemate" onAction={() => this.actions.openSettings()} />;
    }
    const roster = house.chores;
    return (
      <>
        <View style={s.head}>
          <Text style={s.eyebrow}>THIS WEEK’S ROTATION</Text>
          <Button kind="link" label="Rotate" icon={<Icon name="repeat" size={16} color={colors.muted} />} onPress={() => this.actions.rotateChores()} />
        </View>
        {roster.chores.map((chore, i) => {
          const member = roster.assignee(i, house.members);
          return (
            <View key={chore.title} style={s.chore}>
              <Tick done={chore.done} label={`Done: ${chore.title}`} onPress={() => this.actions.toggleChore(i)} />
              <View style={{ flex: 1 }}>
                <Text style={[s.choreTitle, chore.done && s.done]}>{chore.title}</Text>
                <Row style={{ gap: 6, marginTop: 3 }}>
                  {this.avatar(member, 18)}
                  <Text style={s.who}>{member.name}</Text>
                </Row>
              </View>
              <Button label="Swap" onPress={() => this.actions.swapChore(i)} style={s.swap} />
            </View>
          );
        })}
        <Text style={s.foot}>Assignments rotate by week so the same person doesn’t always get the comfort room.</Text>
      </>
    );
  }
}

const s = StyleSheet.create({
  badge: { paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, backgroundColor: colors.mint },
  badgeText: { color: colors.good, fontSize: 12, fontWeight: '700' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xl, marginBottom: space.md, paddingHorizontal: 4 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: colors.eyebrow },
  chore: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 10, paddingVertical: 14, paddingHorizontal: space.lg, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow.card },
  tick: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: '#e1ddd0', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  tickOn: { borderColor: colors.green, backgroundColor: colors.green },
  choreTitle: { fontSize: 15, fontWeight: '500', color: colors.ink },
  done: { textDecorationLine: 'line-through', opacity: 0.6 },
  who: { fontSize: 12, color: colors.muted },
  swap: { minHeight: 30, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#f7f5ee', borderColor: '#eae6d9' },
  foot: { marginVertical: space.lg, marginHorizontal: space.lg, color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
