import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { MOTION, RADII, SPACING, TOUCH_TARGETS, TYPOGRAPHY } from '../theme/tokens';
import PressableScale from './motion/PressableScale';

export default function ThemeToggle({ iconOnly = false, style }) {
  const { width } = useWindowDimensions();
  const { colors, isDark, toggleTheme } = useTheme();
  const showLabel = !iconOnly && width >= 640;
  const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

  return (
    <PressableScale
      onPress={toggleTheme}
      scaleTo={MOTION.pressScale.default}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isDark }}
      style={({ pressed }) => [
        styles.button,
        showLabel ? styles.withLabel : styles.iconOnly,
        {
          backgroundColor: pressed
            ? isDark
              ? colors.surfaceContainerHigh
              : colors.surfaceContainerLow
            : isDark
              ? colors.surfaceContainerLow
              : colors.surfaceContainerLowest,
          borderColor: colors.outlineVariant,
        },
        style,
      ]}
    >
      <MaterialIcons
        name={isDark ? 'light-mode' : 'dark-mode'}
        size={20}
        color={colors.onSurface}
      />
      {showLabel ? (
        <Text style={[styles.label, { color: colors.onSurface }]}>
          {isDark ? 'Modo claro' : 'Modo oscuro'}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH_TARGETS.min,
    borderRadius: RADII.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOnly: {
    width: TOUCH_TARGETS.min,
    height: TOUCH_TARGETS.min,
  },
  withLabel: {
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  label: {
    ...TYPOGRAPHY.labelLg,
  },
});
