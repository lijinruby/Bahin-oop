import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { haptic } from './haptics';
import { Icon, IconName } from './Icon';
import { colors, radius, shadow, space, text, tones } from './theme';

type Children = { children?: React.ReactNode; style?: StyleProp<ViewStyle> };

/** Small label in capitals above a title or section. */
export function Eyebrow({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.eyebrow, style]}>{String(children).toUpperCase()}</Text>;
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <Eyebrow style={{ marginTop: space.xxl, marginBottom: space.md, marginLeft: 4 }}>{children}</Eyebrow>;
}

export function Card({ children, style }: Children) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Row({ children, style }: Children) {
  return <View style={[s.row, style]}>{children}</View>;
}

export function Divided({ children }: { children: React.ReactNode }) {
  const items = React.Children.toArray(children);
  return (
    <>
      {items.map((child, i) => (
        <View key={i} style={i < items.length - 1 ? s.divider : undefined}>{child}</View>
      ))}
    </>
  );
}

export function Avatar({ initials, tone, size = 38 }: { initials: string; tone: number; size?: number }) {
  const color = tones[tone % tones.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: color.fg, fontSize: Math.max(7, size * 0.32), fontWeight: '700', letterSpacing: 0.3 }}>{initials}</Text>
    </View>
  );
}

export function Bar({ ratio }: { ratio: number }) {
  return <View style={s.bar}><View style={[s.barFill, { width: `${Math.max(0, Math.min(1, ratio)) * 100}%` }]} /></View>;
}

export function Stat({ name, value, note, tone }: { name: string; value: string; note: string; tone?: 'good' | 'bad' }) {
  return (
    <View style={s.stat}>
      <Eyebrow>{name}</Eyebrow>
      <Text style={[s.statValue, tone === 'good' && { color: colors.good }, tone === 'bad' && { color: colors.bad }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={[text.small, { marginTop: 0 }]}>{note}</Text>
    </View>
  );
}

/** A round icon on a soft colour. */
export function IconCircle({ name, size = 36, bg = '#efede4', color = '#8a8f87' }: { name: IconName; size?: number; bg?: string; color?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={Math.round(size * 0.5)} color={color} />
    </View>
  );
}

/** The big green card at the top of Home and Settle. */
export function Hero({ children, style }: Children) {
  return (
    <LinearGradient colors={['#23694f', '#16493a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.hero, shadow.hero, style]}>
      {children}
    </LinearGradient>
  );
}

/** Shown instead of an empty list: a picture, a sentence and one thing to do. Everything is centred. */
export function EmptyState({ icon, title, message, actionLabel, onAction }:
  { icon: IconName; title: string; message: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}><Icon name={icon} size={30} color={colors.good} /></View>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyText}>{message}</Text>
      {actionLabel && onAction ? <Button kind="primary" label={actionLabel} onPress={onAction} style={{ marginTop: space.lg, paddingHorizontal: 22 }} /> : null}
    </View>
  );
}

/** A tappable pill, used for filters and choices. */
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label}
      onPress={() => { haptic.tap(); onPress(); }} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

type ButtonProps = {
  label: string; onPress: () => void; kind?: 'primary' | 'plain' | 'mint' | 'danger' | 'link';
  disabled?: boolean; style?: StyleProp<ViewStyle>; icon?: React.ReactNode;
};

export function Button({ label, onPress, kind = 'plain', disabled, style, icon }: ButtonProps) {
  const palette = {
    primary: { bg: colors.green, fg: '#fff', border: colors.green },
    plain: { bg: colors.surface, fg: colors.ink, border: colors.line },
    mint: { bg: colors.mint, fg: colors.good, border: colors.mint },
    danger: { bg: colors.surface, fg: colors.bad, border: colors.line },
    link: { bg: 'transparent', fg: colors.muted, border: 'transparent' },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor: palette.bg, borderColor: palette.border },
        kind === 'link' && { minHeight: 32, paddingHorizontal: 0 }, disabled && { opacity: 0.4 }, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }, style]}>
      {icon}
      <Text style={{ color: palette.fg, fontWeight: kind === 'link' ? '500' : '600', fontSize: 14, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 1.5, color: colors.eyebrow },
  card: { marginVertical: space.sm, paddingVertical: 4, paddingHorizontal: space.lg, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  bar: { height: 6, marginTop: space.md, overflow: 'hidden', borderRadius: 999, backgroundColor: '#efede4' },
  barFill: { height: '100%', borderRadius: 999, backgroundColor: '#6d9a80' },
  stat: { flex: 1, padding: space.lg, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, ...shadow.card },
  statValue: { fontFamily: text.h2.fontFamily, fontSize: 22, color: colors.ink, marginTop: 8, marginBottom: 3 },
  hero: { borderRadius: radius.xl, paddingTop: 22, paddingHorizontal: space.xl, paddingBottom: space.xl },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 36, paddingHorizontal: space.xl },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg },
  emptyTitle: { fontFamily: text.h2.fontFamily, fontSize: 19, color: colors.ink, textAlign: 'center' },
  emptyText: { marginTop: 6, maxWidth: 270, fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center' },
  chip: { minHeight: 36, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 13, fontWeight: '500', color: colors.ink, textAlign: 'center' },
  button: { minHeight: 44, paddingHorizontal: space.lg, borderWidth: 1, borderRadius: radius.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
