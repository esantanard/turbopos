import { useMemo, useRef } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import MotionSurface from '../../components/motion/MotionSurface';
import PressableScale from '../../components/motion/PressableScale';
import CatalogPane from '../../components/pos/CatalogPane';
import TicketPanel from '../../components/pos/TicketPanel';
import { formatCurrency, formatFolio } from '../../data/posCatalog';
import { usePosStore } from '../../store/usePosStore';
import { useTheme } from '../../theme/ThemeProvider';
import {
  FONTS,
  MOTION,
  RADII,
  SPACING,
  getElevationStyle,
} from '../../theme/tokens';

export default function CobroScreen() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 840;
  const { colors, isDark } = useTheme();

  const products = usePosStore((s) => s.products);
  const cart = usePosStore((s) => s.cart);
  const nextFolioNum = usePosStore((s) => s.nextFolioNum);

  const summary = useMemo(() => {
    let total = 0;
    let pieces = 0;
    cart.forEach((item) => {
      const product = products.find((p) => p.id === item.id);
      if (product) {
        total += product.price * item.qty;
        pieces += item.qty;
      }
    });
    return { total, pieces };
  }, [cart, products]);

  const lastSummaryRef = useRef(summary);
  if (summary.pieces > 0) {
    lastSummaryRef.current = summary;
  }
  const displayedSummary = summary.pieces > 0 ? summary : lastSummaryRef.current;

  if (isTablet) {
    return (
      <View style={[styles.tabletRoot, { backgroundColor: colors.surface }]}>
        <View style={styles.catalogCol}>
          <CatalogPane columns={width >= 1024 ? 3 : 2} bottomPadding={16} />
        </View>
        <View style={styles.ticketCol}>
          <TicketPanel />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.phoneRoot, { backgroundColor: colors.surface }]}>
      <CatalogPane columns={2} bottomPadding={summary.pieces > 0 ? 84 : 18} />

      <MotionSurface
        visible={summary.pieces > 0}
        variant="fadeSlideIn"
        style={styles.floatingWrap}
      >
        <PressableScale
          scaleTo={MOTION.pressScale.subtle}
          onPress={() => router.push('/(tabs)/ticket')}
          accessibilityRole="button"
          accessibilityLabel={`Ver ticket ${formatFolio(nextFolioNum)}, ${displayedSummary.pieces} piezas, ${formatCurrency(displayedSummary.total)}`}
          style={[
            styles.floatingBar,
            getElevationStyle('toast', isDark),
            { backgroundColor: colors.primary },
          ]}
        >
          <View style={styles.floatingLeft}>
            <View
              style={[
                styles.floatingBadge,
                { backgroundColor: colors.badgeOnPrimaryBg },
              ]}
            >
              <Text
                style={[styles.floatingBadgeText, { color: colors.onPrimary }]}
              >
                {displayedSummary.pieces}
              </Text>
            </View>
            <View>
              <Text style={[styles.floatingTitle, { color: colors.onPrimary }]}>
                Ver ticket {formatFolio(nextFolioNum)}
              </Text>
              <Text
                style={[
                  styles.floatingSubtitle,
                  { color: colors.onPrimaryContainer },
                ]}
              >
                {displayedSummary.pieces}{' '}
                {displayedSummary.pieces === 1 ? 'pieza' : 'piezas'}
              </Text>
            </View>
          </View>

          <View style={styles.floatingRight}>
            <Text style={[styles.floatingTotal, { color: colors.onPrimary }]}>
              {formatCurrency(displayedSummary.total)}
            </Text>
            <MaterialIcons
              name="arrow-forward"
              size={20}
              color={colors.onPrimary}
            />
          </View>
        </PressableScale>
      </MotionSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  tabletRoot: {
    flex: 1,
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
  },
  catalogCol: {
    flex: 1.54,
    minWidth: 0,
  },
  ticketCol: {
    flex: 1,
    minWidth: 340,
  },
  phoneRoot: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    position: 'relative',
  },
  floatingWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
  },
  floatingBar: {
    minHeight: 56,
    borderRadius: RADII.lg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  floatingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  floatingBadge: {
    minWidth: 28,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBadgeText: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  floatingTitle: {
    fontFamily: FONTS.headlineBold,
    fontSize: 14,
    lineHeight: 17,
  },
  floatingSubtitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  floatingRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  floatingTotal: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
});
