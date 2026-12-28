import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { POS_CATEGORIES, formatCurrency } from '../../data/posCatalog';
import { usePosStore } from '../../store/usePosStore';
import { useTheme } from '../../theme/ThemeProvider';
import { FONTS, MOTION, RADII, TOUCH_TARGETS } from '../../theme/tokens';
import Button from '../Button';
import MotionSurface from '../motion/MotionSurface';
import PressableScale from '../motion/PressableScale';
import BeverageArtwork from './BeverageArtwork';

export default function CatalogPane({ columns = 2, bottomPadding = 16 }) {
  const { colors, isDark } = useTheme();
  const products = usePosStore((s) => s.products);
  const cart = usePosStore((s) => s.cart);
  const addToCart = usePosStore((s) => s.addToCart);

  const [activeCategory, setActiveCategory] = useState('todos');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tappedId, setTappedId] = useState(null);
  const tapTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (tapTimer.current) clearTimeout(tapTimer.current);
    };
  }, []);

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    cart.forEach((item) => map.set(item.id, item.qty));
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (activeCategory !== 'todos' && product.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        product.title.toLowerCase().includes(q) ||
        product.name.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        product.unit.toLowerCase().includes(q)
      );
    });
  }, [products, activeCategory, searchQuery]);

  const handleTapProduct = (productId) => {
    setTappedId(productId);
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(
      () => setTappedId(null),
      MOTION.duration.tapHighlight,
    );
    addToCart(productId);
  };

  const secondaryContainerTextColor = isDark
    ? colors.onPrimaryContainer
    : colors.onSurface;

  const cardWidth = columns >= 3 ? '31.9%' : '48.4%';

  return (
    <View style={styles.container}>
      {/* Category bar + Search trigger */}
      <View style={styles.toolbar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
          style={styles.categoryScroll}
        >
          {POS_CATEGORIES.map((category) => {
            const active = activeCategory === category.id;
            const count =
              category.id === 'todos'
                ? products.length
                : products.filter((p) => p.category === category.id).length;

            return (
              <PressableScale
                key={category.id}
                scaleTo={MOTION.pressScale.default}
                onPress={() => setActiveCategory(category.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: active
                      ? colors.primary
                      : isDark
                        ? colors.surfaceContainerLow
                        : colors.surfaceContainerLowest,
                    borderColor: active ? colors.primary : colors.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryLabel,
                    { color: active ? colors.onPrimary : colors.onSurfaceVariant },
                  ]}
                >
                  {category.label}
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: active
                        ? colors.badgeOnPrimaryBg
                        : colors.surfaceContainer,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      {
                        color: active ? colors.onPrimary : colors.onSurfaceVariant,
                      },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </PressableScale>
            );
          })}
        </ScrollView>

        <PressableScale
          scaleTo={MOTION.pressScale.default}
          onPress={() => setSearchOpen((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel="Buscar bebida o SKU"
          accessibilityState={{ expanded: searchOpen }}
          style={[
            styles.searchBtn,
            {
              backgroundColor: searchOpen
                ? colors.secondaryContainer
                : isDark
                  ? colors.surfaceContainerLow
                  : colors.surfaceContainerLowest,
              borderColor: searchOpen ? colors.primary : colors.outlineVariant,
            },
          ]}
        >
          <MaterialIcons
            name="qr-code-scanner"
            size={19}
            color={searchOpen ? secondaryContainerTextColor : colors.onSurface}
          />
          <Text
            style={[
              styles.searchBtnText,
              {
                color: searchOpen ? secondaryContainerTextColor : colors.onSurface,
              },
            ]}
          >
            Buscar
          </Text>
        </PressableScale>
      </View>

      {/* Collapsible SKU / Name Search Drawer */}
      <MotionSurface visible={searchOpen} variant="fadeSlideIn">
        <View
          style={[
            styles.searchDrawer,
            {
              backgroundColor: isDark
                ? colors.surfaceContainerLow
                : colors.surfaceContainerLowest,
              borderColor: colors.primary,
            },
          ]}
        >
          <MaterialIcons name="search" size={20} color={colors.primary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Buscar bebida o código SKU..."
            placeholderTextColor={colors.outline}
            autoFocus={searchOpen}
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.onSurface }]}
          />
          <PressableScale
            scaleTo={MOTION.pressScale.default}
            onPress={() => {
              setSearchQuery('');
              setSearchOpen(false);
            }}
            accessibilityRole="button"
            accessibilityLabel="Limpiar y cerrar búsqueda"
            style={styles.searchClose}
          >
            <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
          </PressableScale>
        </View>
      </MotionSurface>

      {/* Product Grid */}
      <ScrollView
        style={styles.gridScroll}
        contentContainerStyle={[
          styles.gridContent,
          { paddingBottom: bottomPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {filteredProducts.length > 0 ? (
          <View style={styles.grid}>
            {filteredProducts.map((product) => {
              const inCart = cartQtyMap.get(product.id) || 0;
              const remaining = Math.max(0, product.stock - inCart);
              const isOut = product.stock === 0;
              const isMaxed = !isOut && remaining === 0;
              const isSelected = inCart > 0;
              const isTapped = tappedId === product.id;

              const borderColor = isTapped ? colors.primary : 'transparent';

              const cardBg = isOut || isMaxed
                ? isDark
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow
                : isSelected
                  ? colors.primaryTint
                  : isDark
                    ? colors.surfaceContainerLow
                    : colors.surfaceContainerLowest;

              return (
                <PressableScale
                  key={product.id}
                  disabled={isOut || isMaxed}
                  haptic="selection"
                  scaleTo={MOTION.pressScale.default}
                  onPress={() => handleTapProduct(product.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${product.title}, ${formatCurrency(product.price)}, ${isOut ? 'Agotado' : `${remaining} disponibles`}`}
                  accessibilityState={{ disabled: isOut || isMaxed, selected: isSelected }}
                  style={({ pressed }) => [
                    styles.card,
                    {
                      width: cardWidth,
                      backgroundColor: cardBg,
                      borderColor: pressed && !isOut && !isMaxed ? colors.primary : borderColor,
                      opacity: isOut || isMaxed ? 0.6 : 1,
                    },
                  ]}
                >
                  {/* Top row: unit pill + live ×N badge */}
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.unitPill,
                        { backgroundColor: colors.secondaryContainer },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.unitText,
                          { color: secondaryContainerTextColor },
                        ]}
                      >
                        {product.unit}
                      </Text>
                    </View>
                    {inCart > 0 && (
                      <View
                        style={[styles.qtyBadge, { backgroundColor: colors.primary }]}
                      >
                        <Text
                          style={[styles.qtyBadgeText, { color: colors.onPrimary }]}
                        >
                          ×{inCart}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Artwork bay */}
                  <View
                    style={[
                      styles.artworkBay,
                      {
                        backgroundColor: isSelected
                          ? colors.surfaceContainerLowest
                          : isDark
                            ? colors.surfaceContainerLowest
                            : colors.surfaceContainerLow,
                      },
                    ]}
                  >
                    <BeverageArtwork product={product} height={74} />
                  </View>

                  {/* Title + Price + Stock */}
                  <View style={styles.cardBottom}>
                    <Text
                      numberOfLines={2}
                      style={[styles.productTitle, { color: colors.onSurface }]}
                    >
                      {product.title}
                    </Text>

                    <View style={styles.priceRow}>
                      <Text style={[styles.price, { color: colors.primary }]}>
                        {formatCurrency(product.price)}
                      </Text>
                      {isOut ? (
                        <View
                          style={[
                            styles.stockPill,
                            { backgroundColor: colors.errorContainer },
                          ]}
                        >
                          <Text
                            style={[
                              styles.stockPillText,
                              { color: colors.onErrorContainer },
                            ]}
                          >
                            Agotado
                          </Text>
                        </View>
                      ) : isMaxed ? (
                        <View
                          style={[
                            styles.stockPill,
                            { backgroundColor: colors.errorContainer },
                          ]}
                        >
                          <Text
                            style={[
                              styles.stockPillText,
                              { color: colors.onErrorContainer },
                            ]}
                          >
                            Tope en ticket
                          </Text>
                        </View>
                      ) : remaining <= 10 ? (
                        <View
                          style={[
                            styles.stockPill,
                            { backgroundColor: colors.warningContainer },
                          ]}
                        >
                          <Text
                            style={[
                              styles.stockPillText,
                              { color: colors.onWarningContainer },
                            ]}
                          >
                            Quedan {remaining}
                          </Text>
                        </View>
                      ) : (
                        <Text
                          style={[
                            styles.stockNormal,
                            { color: colors.onSurfaceVariant },
                          ]}
                        >
                          {remaining} disp.
                        </Text>
                      )}
                    </View>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        ) : (
          <View
            style={[
              styles.emptyState,
              {
                backgroundColor: isDark
                  ? colors.surfaceContainerLow
                  : colors.surfaceContainerLowest,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <MaterialIcons
              name="search-off"
              size={32}
              color={colors.onSurfaceVariant}
            />
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
              No hay bebidas que coincidan con “{searchQuery}”.
            </Text>
            <Button
              title="Mostrar todo el catálogo"
              variant="secondary"
              size="sm"
              onPress={() => {
                setSearchQuery('');
                setActiveCategory('todos');
              }}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 10,
    minWidth: 0,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryScroll: {
    flex: 1,
  },
  categoryList: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 4,
  },
  categoryPill: {
    minHeight: TOUCH_TARGETS.min,
    paddingHorizontal: 11,
    borderRadius: RADII.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  categoryLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  countBadge: {
    minWidth: 19,
    height: 19,
    paddingHorizontal: 5,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontFamily: FONTS.monoSemiBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  searchBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  searchBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  searchDrawer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: RADII.md,
    paddingLeft: 12,
    paddingRight: 4,
    minHeight: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    minHeight: 42,
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
  },
  searchClose: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridScroll: {
    flex: 1,
  },
  gridContent: {
    paddingTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    minHeight: 190,
    padding: 10,
    borderRadius: RADII.lg,
    borderWidth: 2,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    minHeight: 24,
  },
  unitPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.full,
  },
  unitText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
  },
  qtyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.full,
  },
  qtyBadgeText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  artworkBay: {
    width: '100%',
    height: 82,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardBottom: {
    marginTop: 'auto',
    gap: 4,
  },
  productTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    lineHeight: 18,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 4,
  },
  price: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 19,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  stockPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADII.full,
  },
  stockPillText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  stockNormal: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  emptyState: {
    padding: 32,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    textAlign: 'center',
  },
});
