import '@/global.css';

import { Platform } from 'react-native';
import { COLORS } from './colors';

import {
  FONT_SIZE,
  FONT_WEIGHT,
  LINE_HEIGHT,
} from './typography';

import { SPACING, RADIUS } from './spacing';

export const Colors = {
  light: {
    text: COLORS.text,
    background: COLORS.background,
    backgroundElement: COLORS.surface,
    backgroundSelected: COLORS.goldLight,
    textSecondary: COLORS.textSecondary,
  },
  dark: {
    text: '#FFFFFF',
    background: '#020617',
    backgroundElement: '#0F172A',
    backgroundSelected: '#334155',
    textSecondary: '#CBD5E1',
  },
} as const;

export type ThemeColor =
  keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset =
  Platform.select({ ios: 50, android: 80 }) ?? 0;

export const MaxContentWidth = 800;

export const THEME = {
  colors: COLORS,

  fontSize: FONT_SIZE,
  fontWeight: FONT_WEIGHT,
  lineHeight: LINE_HEIGHT,

  spacing: SPACING,
  radius: RADIUS,
} as const;
