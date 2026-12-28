/* AUTO-GENERATED from packages/design-tokens/src/tokens.js via "npm run tokens:sync". Do not edit manually. */

export const LIGHT_COLORS = {
  // Semantic Status Colors
  success: '#0F6B4E',
  onSuccess: '#FFFFFF',
  successContainer: '#D1FAE5',
  onSuccessContainer: '#064E3B',
  warning: '#B45309',
  onWarning: '#FFFFFF',
  warningContainer: '#FEF3C7',
  onWarningContainer: '#78350F',

  // Core Palette
  primary: '#00507D',
  onPrimary: '#FFFFFF',
  primaryContainer: '#0369A1',
  onPrimaryContainer: '#CBE4FF',
  primaryTint: 'rgba(0, 80, 125, 0.06)',
  secondary: '#486178',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#C9E2FE',
  onSecondaryContainer: '#4C657C',
  tertiary: '#9D000D',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#C7121A',
  onTertiaryContainer: '#FFD8D4',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  background: '#F7FAFD',
  onBackground: '#181C1E',
  surface: '#F7FAFD',
  surfaceDim: '#D7DADD',
  surfaceBright: '#F7FAFD',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F1F4F7',
  surfaceContainer: '#EBEEF1',
  surfaceContainerHigh: '#E5E8EB',
  surfaceContainerHighest: '#E0E3E6',
  onSurface: '#181C1E',
  surfaceVariant: '#DCE3ED',
  onSurfaceVariant: '#40474F',
  outline: '#707881',
  outlineVariant: '#C0C7D1',
  inverseSurface: '#2D3133',
  inverseOnSurface: '#EEF1F4',
  inversePrimary: '#94CCFF',

  // Shared Utility Overlays
  scrim: 'rgba(16, 24, 32, 0.36)',
  chipTranslucentBg: 'rgba(255, 255, 255, 0.35)',
  badgeOnPrimaryBg: 'rgba(255, 255, 255, 0.22)',
};

export const DARK_COLORS = {
  // Semantic Status Colors
  success: '#0F6B4E',
  onSuccess: '#FFFFFF',
  successContainer: '#0A3B2C',
  onSuccessContainer: '#A7F3D0',
  warning: '#B45309',
  onWarning: '#FFFFFF',
  warningContainer: '#452806',
  onWarningContainer: '#FDE68A',

  // Core Palette
  primary: '#94CCFF',
  onPrimary: '#003352',
  primaryContainer: '#0369A1',
  onPrimaryContainer: '#CBE4FF',
  primaryTint: 'rgba(148, 204, 255, 0.09)',
  secondary: '#B0C9E4',
  onSecondary: '#193348',
  secondaryContainer: '#334B62',
  onSecondaryContainer: '#A2BBD5',
  tertiary: '#FFB4AB',
  onTertiary: '#690005',
  tertiaryContainer: '#C7121A',
  onTertiaryContainer: '#FFD8D4',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#101416',
  onBackground: '#E0E3E6',
  surface: '#101416',
  surfaceDim: '#101416',
  surfaceBright: '#363A3C',
  surfaceContainerLowest: '#0B0F11',
  surfaceContainerLow: '#181C1E',
  surfaceContainer: '#1C2023',
  surfaceContainerHigh: '#262B2D',
  surfaceContainerHighest: '#313538',
  onSurface: '#E0E3E6',
  surfaceVariant: '#40474F',
  onSurfaceVariant: '#C0C7D1',
  outline: '#8A919A',
  outlineVariant: '#40474F',
  inverseSurface: '#E0E3E6',
  inverseOnSurface: '#2D3133',
  inversePrimary: '#006399',

  // Shared Utility Overlays
  scrim: 'rgba(0, 0, 0, 0.55)',
  chipTranslucentBg: 'rgba(0, 0, 0, 0.25)',
  badgeOnPrimaryBg: 'rgba(0, 51, 82, 0.22)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  section: 40,
  pageMargin: 20,
};

export const RADII = {
  sm: 6,
  md: 12,
  lg: 20,
  xl: 24,
  full: 9999,
};

export const TOUCH_TARGETS = {
  min: 44,
  buttonMd: 44,
  buttonAction: 48,
  buttonApply: 50,
  cta: 54,
  numpadKey: 52,
};

export const FONT_FAMILIES_WEB = {
  display: '"Manrope", sans-serif',
  headline: '"Manrope", sans-serif',
  title: '"Instrument Sans", sans-serif',
  body: '"Instrument Sans", sans-serif',
  label: '"Instrument Sans", sans-serif',
  mono: '"Source Code Pro", monospace',
};

export const TYPOGRAPHY_SCALE = {
  displayLg: {
    role: 'headline',
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -0.5,
    fontWeight: 800,
  },
  displayLgMobile: {
    role: 'headline',
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.25,
    fontWeight: 800,
  },
  headlineLg: {
    role: 'headline',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.25,
    fontWeight: 700,
  },
  headlineMd: {
    role: 'headline',
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.1,
    fontWeight: 700,
  },
  titleLg: {
    role: 'headline',
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0,
    fontWeight: 700,
  },
  titleMd: {
    role: 'body',
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
    fontWeight: 600,
  },
  bodyLg: {
    role: 'body',
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
    fontWeight: 400,
  },
  bodyMd: {
    role: 'body',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    fontWeight: 400,
  },
  labelLg: {
    role: 'body',
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
    fontWeight: 600,
  },
  labelSm: {
    role: 'body',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontWeight: 600,
  },
  monoMd: {
    role: 'mono',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    fontWeight: 600,
  },
};

export const ELEVATION = {
  light: {
    panel: {
      css: '0 4px 18px rgba(15, 38, 56, 0.06)',
      shadowColor: '#0F2638',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 18,
      elevation: 3,
    },
    overlay: {
      css: '0 12px 32px rgba(15, 38, 56, 0.16)',
      shadowColor: '#0F2638',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.16,
      shadowRadius: 24,
      elevation: 10,
    },
    toast: {
      css: '0 12px 32px rgba(15, 38, 56, 0.2)',
      shadowColor: '#0F2638',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 20,
      elevation: 8,
    },
    segmentedActive: {
      css: '0 1px 2px rgba(15, 38, 56, 0.08)',
      shadowColor: '#0F2638',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 2,
      elevation: 1,
    },
  },
  dark: {
    panel: {
      css: '0 6px 24px rgba(0, 0, 0, 0.32)',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.32,
      shadowRadius: 24,
      elevation: 4,
    },
    overlay: {
      css: '0 16px 40px rgba(0, 0, 0, 0.55)',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 16 },
      shadowOpacity: 0.55,
      shadowRadius: 28,
      elevation: 12,
    },
    toast: {
      css: '0 14px 36px rgba(0, 0, 0, 0.55)',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 14 },
      shadowOpacity: 0.55,
      shadowRadius: 24,
      elevation: 10,
    },
    segmentedActive: {
      css: '0 1px 2px rgba(0, 0, 0, 0.35)',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.35,
      shadowRadius: 2,
      elevation: 1,
    },
  },
};

export const MOTION = {
  duration: {
    stateChange: 100,
    themeChange: 150,
    surfaceExit: 150,
    surfaceEnter: 220,
    tapHighlight: 220,
    pulseCycle: 1600,
    twoTapArm: 3500,
    toastAutoHide: 2600,
  },
  easing: {
    stateChange: [0, 0, 0.58, 1],
    surfaceEnter: [0.2, 0, 0, 1],
    surfaceExit: [0.3, 0, 1, 1],
  },
  easingCss: {
    stateChange: 'ease-out',
    surfaceEnter: 'cubic-bezier(0.2, 0, 0, 1)',
    surfaceExit: 'cubic-bezier(0.3, 0, 1, 1)',
  },
  enterOffset: {
    fadeSlideY: 6,
    slideLeftX: 36,
    sheetSlideY: 36,
    popInitialScale: 0.95,
  },
  pressScale: {
    subtle: 0.99,
    default: 0.98,
    key: 0.96,
    stepper: 0.95,
  },
};

export const BRAND = {
  name: 'TurboPOS',
  emailPlaceholder: 'nombre@turbopos.mx',
  subtitle: 'Control de mostrador y punto de venta',
  themeStorageKey: 'turbopos-theme',
  legacyThemeStorageKey: 'hidramax-theme',
};
