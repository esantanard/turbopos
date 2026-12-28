import {
  BRAND,
  DARK_COLORS,
  ELEVATION,
  LIGHT_COLORS,
  MOTION,
  RADII,
  SPACING,
  TOUCH_TARGETS,
  TYPOGRAPHY_SCALE,
} from './generatedTokens';

export {
  BRAND,
  DARK_COLORS,
  ELEVATION,
  LIGHT_COLORS,
  MOTION,
  RADII,
  SPACING,
  TOUCH_TARGETS,
  TYPOGRAPHY_SCALE,
};

export const FONTS = {
  headlineSemiBold: 'Manrope_600SemiBold',
  headlineBold: 'Manrope_700Bold',
  headlineExtraBold: 'Manrope_800ExtraBold',
  bodyRegular: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodySemiBold: 'InstrumentSans_600SemiBold',
  bodyBold: 'InstrumentSans_700Bold',
  monoMedium: 'SourceCodePro_500Medium',
  monoSemiBold: 'SourceCodePro_600SemiBold',
  monoBold: 'SourceCodePro_700Bold',
};

function resolveFontFamily(role, fontWeight) {
  if (role === 'headline') {
    if (fontWeight >= 800) return FONTS.headlineExtraBold;
    if (fontWeight >= 700) return FONTS.headlineBold;
    return FONTS.headlineSemiBold;
  }
  if (role === 'mono') {
    if (fontWeight >= 700) return FONTS.monoBold;
    if (fontWeight >= 600) return FONTS.monoSemiBold;
    return FONTS.monoMedium;
  }
  if (fontWeight >= 700) return FONTS.bodyBold;
  if (fontWeight >= 600) return FONTS.bodySemiBold;
  if (fontWeight >= 500) return FONTS.bodyMedium;
  return FONTS.bodyRegular;
}

export const TYPOGRAPHY = Object.fromEntries(
  Object.entries(TYPOGRAPHY_SCALE).map(([key, spec]) => [
    key,
    {
      fontFamily: resolveFontFamily(spec.role, spec.fontWeight),
      fontSize: spec.fontSize,
      lineHeight: spec.lineHeight,
      letterSpacing: spec.letterSpacing,
    },
  ]),
);

export function getElevationStyle(level, isDark = false) {
  const mode = isDark ? ELEVATION.dark : ELEVATION.light;
  const spec = mode[level] || mode.panel;
  return {
    shadowColor: spec.shadowColor,
    shadowOffset: spec.shadowOffset,
    shadowOpacity: spec.shadowOpacity,
    shadowRadius: spec.shadowRadius,
    elevation: spec.elevation,
  };
}
