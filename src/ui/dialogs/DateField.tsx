import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Dates } from '../../models/Dates';
import { Icon } from '../Icon';
import { colors, radius, space } from '../theme';

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) : new Date());
const pretty = (iso: string) => `${Dates.short(iso)}, ${iso.slice(0, 4)}`;

/**
 * A date you pick from the phone's own calendar. On the web preview, where there is no calendar,
 * it falls back to typing YYYY-MM-DD. `optional` adds a Clear button.
 */
export function DateField({ label, value, onChange, optional }:
  { label: string; value: string; onChange: (iso: string) => void; optional?: boolean }) {
  const [showing, setShowing] = useState(false); // iPhone shows the calendar under the field

  if (Platform.OS === 'web') {
    return (
      <View style={s.box}>
        <Text style={s.label}>{label}</Text>
        <TextInput style={s.field} value={value} onChangeText={onChange} placeholder="YYYY-MM-DD" autoCapitalize="none" accessibilityLabel={label} />
      </View>
    );
  }

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: fromIso(value), mode: 'date', onChange: (_, date) => date && onChange(toIso(date)) });
    } else {
      setShowing(!showing);
    }
  };

  return (
    <View style={s.box}>
      <Text style={s.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? pretty(value) : 'none'}`} onPress={open} style={s.field}>
        <Icon name="calendar-outline" size={18} color={colors.muted} />
        <Text style={[s.value, !value && { color: colors.muted }]} numberOfLines={1}>{value ? pretty(value) : 'No date'}</Text>
        {optional && value ? (
          <Pressable accessibilityLabel={`Clear ${label}`} hitSlop={10} onPress={() => { onChange(''); setShowing(false); }}>
            <Icon name="close-circle" size={18} color="#b9b6a8" />
          </Pressable>
        ) : null}
      </Pressable>
      {Platform.OS === 'ios' && showing ? (
        <DateTimePicker value={fromIso(value)} mode="date" display="inline" accentColor={colors.green}
          onChange={(_, date) => date && onChange(toIso(date))} />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { flex: 1 },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink, marginBottom: 6 },
  field: { minHeight: 48, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: '#fff', color: colors.ink, fontSize: 15 },
  value: { flex: 1, fontSize: 15, color: colors.ink },
});
