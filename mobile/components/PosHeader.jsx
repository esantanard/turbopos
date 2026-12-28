import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuthStore } from '../store/useAuthStore';
import { usePosStore } from '../store/usePosStore';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';
import ThemeToggle from './ThemeToggle';
import UserMenu from './UserMenu';

export default function PosHeader() {
  const { colors, isDark } = useTheme();
  const user = useAuthStore((s) => s.user);
  const shiftClosed = usePosStore((s) => s.shiftClosed);

  const cashierName = user?.name || 'Cajero';

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: isDark
            ? colors.surfaceContainerLow
            : colors.surfaceContainerLowest,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.brandGroup}>
        <View
          style={[
            styles.logoBadge,
            {
              backgroundColor: isDark ? colors.primaryContainer : colors.primary,
            },
          ]}
        >
          <MaterialIcons
            name="local-drink"
            size={21}
            color={isDark ? colors.onPrimaryContainer : colors.onPrimary}
          />
        </View>
        <View style={styles.brandText}>
          <Text style={[styles.brandName, { color: colors.onSurface }]}>
            TurboPOS
          </Text>
          <View style={styles.shiftRow}>
            <View
              style={[
                styles.dot,
                { backgroundColor: shiftClosed ? colors.warning : colors.success },
              ]}
            />
            <Text
              numberOfLines={1}
              style={[styles.shiftText, { color: colors.onSurfaceVariant }]}
            >
              Caja 01 · {shiftClosed ? 'Turno cerrado' : 'Turno 08:00'} · {cashierName}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <ThemeToggle iconOnly />
        <UserMenu shiftClosed={shiftClosed} registerLabel="Caja 01" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 62,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    flex: 1,
    minWidth: 0,
  },
  brandName: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 16,
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  shiftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: RADII.full,
  },
  shiftText: {
    flex: 1,
    fontFamily: FONTS.bodyMedium,
    fontSize: 11.5,
    lineHeight: 15,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
