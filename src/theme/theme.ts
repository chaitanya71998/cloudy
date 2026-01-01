import {colors} from './colors';

export const theme = {
  colors,
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    round: 9999,
  },
  shadows: {
    sm: {
      shadowColor: colors.shadow,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
    md: {
      shadowColor: colors.shadow,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 4,
    },
    lg: {
      shadowColor: colors.shadow,
      shadowOffset: {width: 0, height: 8},
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 8,
    },
    glow: {
      shadowColor: colors.primary,
      shadowOffset: {width: 0, height: 0},
      shadowOpacity: 0.5,
      shadowRadius: 20,
      elevation: 10,
    },
  },
  typography: {
    h1: {
      fontSize: 32,
      fontWeight: '700' as const,
      color: colors.text,
    },
    h2: {
      fontSize: 24,
      fontWeight: '600' as const,
      color: colors.text,
    },
    h3: {
      fontSize: 20,
      fontWeight: '600' as const,
      color: colors.text,
    },
    body: {
      fontSize: 16,
      fontWeight: '400' as const,
      color: colors.text,
    },
    bodySmall: {
      fontSize: 14,
      fontWeight: '400' as const,
      color: colors.textSecondary,
    },
    caption: {
      fontSize: 12,
      fontWeight: '400' as const,
      color: colors.textTertiary,
    },
  },
};

export type Theme = typeof theme;

