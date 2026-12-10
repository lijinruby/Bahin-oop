import { Platform, TextStyle, ViewStyle } from 'react-native';

/** The colours, sizes and fonts of the app, kept in one place so every screen matches. */
export const colors = {
  bg: '#faf8f3', surface: '#ffffff', ink: '#1c2b24', muted: '#7a847d', line: '#ece8dc',
  green: '#1d5c47', greenDeep: '#17503c', mint: '#e2f1e8', peach: '#fbe7cd', rose: '#fbe2dd',
  good: '#1f7a4f', bad: '#c0412c', gold: '#f0b43c', eyebrow: '#66736b', sand: '#f3f1e8',
};

/** Spacing steps. Using only these keeps the gaps between things even. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const radius = { sm: 12, md: 16, lg: 20, xl: 24, pill: 999 };

/** Soft shadows that look the same on iPhone, Android and the web preview. */
export const shadow = {
  card: { boxShadow: '0 1px 2px rgba(28,43,36,0.04), 0 6px 18px rgba(28,43,36,0.05)' } as ViewStyle,
  lift: { boxShadow: '0 2px 4px rgba(28,43,36,0.06), 0 10px 24px rgba(28,43,36,0.10)' } as ViewStyle,
  hero: { boxShadow: '0 14px 30px rgba(23,80,60,0.24)' } as ViewStyle,
};

/** Background and text colour for each housemate's avatar. */
export const tones = [
  { bg: '#dff0e6', fg: '#1f6b4a' }, { bg: '#fbe6cc', fg: '#a8642a' }, { bg: '#fbe1dc', fg: '#c0412c' },
  { bg: '#ebe4f5', fg: '#6b4fa3' }, { bg: '#e0ebf2', fg: '#2b5a78' },
];

export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }) as string;

export const text = {
  h1: { fontFamily: serif, fontSize: 28, lineHeight: 34, color: colors.ink, letterSpacing: -0.3 } as TextStyle,
  h2: { fontFamily: serif, fontSize: 20, lineHeight: 26, color: colors.ink } as TextStyle,
  body: { fontSize: 15, lineHeight: 21, color: colors.ink } as TextStyle,
  small: { fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: 1 } as TextStyle,
  money: { fontVariant: ['tabular-nums'] } as TextStyle,
};
