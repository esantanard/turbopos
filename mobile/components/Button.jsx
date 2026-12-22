import { ActivityIndicator, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  haptic = false,
  fullWidth = false,
  accessibilityLabel,
  style,
  textStyle,
}) {
  const { colors, isDark } = useTheme();
  const isDisabled = disabled || loading;

  const palette = {
    primary: {
      bg: colors.primary,
      border: colors.primary,
      fg: colors.onPrimary,
      pressedBg: isDark ? colors.onPrimaryContainer : colors.primaryContainer,
    },
    secondary: {
      bg: isDark ? colors.surfaceContainer : colors.surfaceContainerLowest,
      border: colors.outlineVariant,
      fg: colors.onSurface,
      pressedBg: isDark ? colors.surfaceContainerHigh : colors.surfaceContainerLow,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      fg: colors.tertiary,
      pressedBg: colors.errorContainer,
    },
    danger: {
      bg: isDark ? colors.surfaceContainerLow : colors.surfaceContainerLowest,
      border: colors.outlineVariant,
      fg: colors.tertiary,
      pressedBg: colors.errorContainer,
    },
    dangerArmed: {
      bg: colors.errorContainer,
      border: colors.error,
      fg: colors.onErrorContainer,
      pressedBg: colors.errorContainer,
    },
    dangerSolid: {
      bg: colors.tertiary,
      border: colors.tertiary,
      fg: colors.onTertiary,
      pressedBg: colors.tertiaryContainer,
    },
  }[variant];

  const handlePress = () => {
    if (isDisabled) return;
    if (haptic && Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress?.();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.lg : size === 'sm' ? styles.sm : styles.md,
        fullWidth && styles.fullWidth,
        {
          backgroundColor: pressed ? palette.pressedBg : palette.bg,
          borderColor: palette.border,
          borderWidth: variant === 'ghost' ? 0 : 1,
          opacity: isDisabled ? 0.45 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : icon ? (
        <MaterialIcons name={icon} size={size === 'lg' ? 21 : 19} color={palette.fg} />
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          styles.text,
          size === 'lg' && styles.textLg,
          size === 'sm' && styles.textSm,
          { color: palette.fg },
          textStyle,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
  },
  sm: {
    minHeight: 44,
    paddingHorizontal: 12,
  },
  md: {
    minHeight: 46,
    paddingHorizontal: SPACING.md,
  },
  lg: {
    minHeight: 54,
    paddingHorizontal: SPACING.lg,
  },
  fullWidth: {
    width: '100%',
  },
  text: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    lineHeight: 18,
  },
  textSm: {
    fontSize: 13,
  },
  textLg: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 16,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
});
