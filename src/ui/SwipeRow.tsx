import React, { useRef } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { colors } from './theme';

const WIDTH = 148; // room for the two buttons

/** A row you can drag to the left to reveal Edit and Delete. Tapping the row still opens it. */
export function SwipeRow({ children, onPress, onEdit, onDelete, label }:
  { children: React.ReactNode; onPress: () => void; onEdit: () => void; onDelete: () => void; label: string }) {
  const x = useRef(new Animated.Value(0)).current;
  const open = useRef(false);
  const native = Platform.OS !== 'web';

  const settle = (to: number) => {
    if (to !== 0 && !open.current) haptic.tap();
    open.current = to !== 0;
    Animated.spring(x, { toValue: to, useNativeDriver: native, bounciness: 0, speed: 20 }).start();
  };

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
    onPanResponderMove: (_, g) => x.setValue(Math.max(-WIDTH - 24, Math.min(0, (open.current ? -WIDTH : 0) + g.dx))),
    onPanResponderRelease: (_, g) => settle((open.current ? -WIDTH : 0) + g.dx < -WIDTH / 2 ? -WIDTH : 0),
    onPanResponderTerminate: () => settle(open.current ? -WIDTH : 0),
  })).current;

  const act = (fn: () => void) => () => { settle(0); fn(); };
  return (
    <View style={s.wrap}>
      <View style={s.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${label}`} onPress={act(onEdit)} style={[s.action, { backgroundColor: colors.green }]}>
          <Icon name="create-outline" size={20} color="#fff" /><Text style={s.actionText}>Edit</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${label}`} onPress={act(onDelete)} style={[s.action, { backgroundColor: colors.bad }]}>
          <Icon name="trash-outline" size={20} color="#fff" /><Text style={s.actionText}>Delete</Text>
        </Pressable>
      </View>
      <Animated.View style={[s.front, { transform: [{ translateX: x }] }]} {...pan.panHandlers}>
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => (open.current ? settle(0) : onPress())}>
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  front: { backgroundColor: colors.surface },
  actions: { position: 'absolute', top: 0, bottom: 0, right: 0, width: WIDTH, flexDirection: 'row' },
  action: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
