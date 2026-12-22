import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import CatalogPane from '../../components/pos/CatalogPane';
import TicketPanel from '../../components/pos/TicketPanel';
import { formatCurrency, formatFolio } from '../../data/posCatalog';
import { usePosStore } from '../../store/usePosStore';
import { useTheme } from '../../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../../theme/tokens';

export default function CobroScreen() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 840;
  const { colors } = useTheme();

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

      {summary.pieces > 0 && (
        <View style={styles.floatingWrap}>
          <Pressable
            onPress={() => router.push('/(tabs)/ticket')}
            accessibilityRole="button"
            accessibilityLabel={`Ver ticket ${formatFolio(nextFolioNum)}, ${summary.pieces} piezas, ${formatCurrency(summary.total)}`}
            style={({ pressed }) => [
              styles.floatingBar,
              {
                backgroundColor: colors.primary,
                transform: [{ scale: pressed ? 0.985 : 1 }],
              },
            ]}
          >
            <View style={styles.floatingLeft}>
              <View style={styles.floatingBadge}>
                <Text
                  style={[styles.floatingBadgeText, { color: colors.onPrimary }]}
                >
                  {summary.pieces}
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
                  {summary.pieces} {summary.pieces === 1 ? 'pieza' : 'piezas'}
                </Text>
              </View>
            </View>

            <View style={styles.floatingRight}>
              <Text style={[styles.floatingTotal, { color: colors.onPrimary }]}>
                {formatCurrency(summary.total)}
              </Text>
              <MaterialIcons
                name="arrow-forward"
                size={20}
                color={colors.onPrimary}
              />
            </View>
          </Pressable>
        </View>
      )}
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
    shadowColor: '#0F2638',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 6,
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
    backgroundColor: 'rgba(255,255,255,0.2)',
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
