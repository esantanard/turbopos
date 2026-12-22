import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';

export default function Logo({
  title = 'TurboPOS',
  subtitle = 'Control de mostrador y punto de venta',
  style,
}) {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.badge,
          {
            backgroundColor: isDark ? colors.primaryContainer : colors.primary,
          },
        ]}
      >
        <MaterialIcons
          name="local-drink"
          size={26}
          color={isDark ? colors.onPrimaryContainer : colors.onPrimary}
        />
      </View>
      <View style={styles.textGroup}>
        <Text style={[styles.title, { color: colors.onSurface }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textGroup: {
    alignItems: 'center',
    gap: 2,
  },
  title: {
    fontFamily: FONTS.headlineBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.1,
  },
  subtitle: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
