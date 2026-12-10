import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components';
import { colors, radius, serif, space } from '../theme';

/**
 * The panel that slides up from the bottom for every dialog.
 * The title is centred, the content scrolls, and the buttons in `footer` stay in view.
 */
export function Sheet({ title, subtitle, onClose, children, footer }:
  { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={s.panel}>
          <View style={s.handle} />
          <View style={s.header}>
            <Text style={s.title}>{title}</Text>
            {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {footer ? <View style={[s.footer, { paddingBottom: Math.max(space.lg, insets.bottom) }]}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Red message shown inside a dialog when something cannot be done. */
export function ErrorText({ message }: { message: string }) {
  return message ? <Text style={s.error} accessibilityRole="alert">{message}</Text> : null;
}

/** Two buttons side by side at the bottom of a dialog. The main one is wider. */
export function Footer({ children }: { children: React.ReactNode }) {
  return <View style={s.buttons}>{children}</View>;
}

export { Button };

const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(20,48,36,.45)' },
  panel: { width: '100%', maxWidth: 480, maxHeight: '92%', borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.bg, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 40, height: 5, marginTop: 10, borderRadius: 3, backgroundColor: '#d9d5c7' },
  header: { alignItems: 'center', paddingTop: space.md, paddingBottom: space.md, paddingHorizontal: space.xl },
  title: { fontFamily: serif, fontSize: 21, lineHeight: 27, color: colors.ink, textAlign: 'center' },
  subtitle: { marginTop: 3, fontSize: 13, color: colors.muted, textAlign: 'center' },
  body: { paddingHorizontal: space.xl, paddingBottom: space.xl },
  footer: { paddingTop: space.md, paddingHorizontal: space.xl, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg },
  buttons: { flexDirection: 'row', gap: space.md },
  error: { marginTop: space.lg, padding: 12, borderRadius: radius.sm, backgroundColor: colors.rose, color: colors.bad, fontSize: 13, lineHeight: 18, textAlign: 'center', overflow: 'hidden' },
});
