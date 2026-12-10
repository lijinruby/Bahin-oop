import * as Haptics from 'expo-haptics';

/** A tiny buzz on the phone. It does nothing where the device cannot do it, and never crashes the app. */
export const haptic = {
  tap: () => { Haptics.selectionAsync().catch(() => {}); },
  success: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); },
  warn: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}); },
};
