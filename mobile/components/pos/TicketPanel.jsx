import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  PAYMENT_METHODS,
  computeBillOptions,
  formatCurrency,
  formatCurrencyShort,
  formatFolio,
} from '../../data/posCatalog';
import { usePosStore } from '../../store/usePosStore';
import { useTheme } from '../../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../../theme/tokens';
import Button from '../Button';

export default function TicketPanel({ onCheckoutSuccess }) {
  const { colors, isDark } = useTheme();
  const products = usePosStore((s) => s.products);
  const cart = usePosStore((s) => s.cart);
  const nextFolioNum = usePosStore((s) => s.nextFolioNum);
  const paymentMethod = usePosStore((s) => s.paymentMethod);
  const cashReceived = usePosStore((s) => s.cashReceived);
  const lastSale = usePosStore((s) => s.lastSale);
  const shiftClosed = usePosStore((s) => s.shiftClosed);

  const addToCart = usePosStore((s) => s.addToCart);
  const updateQty = usePosStore((s) => s.updateQty);
  const clearCart = usePosStore((s) => s.clearCart);
  const selectPaymentMethod = usePosStore((s) => s.selectPaymentMethod);
  const setCashReceived = usePosStore((s) => s.setCashReceived);
  const checkout = usePosStore((s) => s.checkout);
  const dismissSale = usePosStore((s) => s.dismissSale);
  const openNumpad = usePosStore((s) => s.openNumpad);
  const showToast = usePosStore((s) => s.showToast);

  const [clearArmed, setClearArmed] = useState(false);
  const clearTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, []);

  const folio = formatFolio(nextFolioNum);

  const totals = useMemo(() => {
    let total = 0;
    let pieces = 0;
    cart.forEach((item) => {
      const product = products.find((p) => p.id === item.id);
      if (product) {
        total += product.price * item.qty;
        pieces += item.qty;
      }
    });
    const subtotal = total / 1.16;
    const tax = total - subtotal;
    return { total, pieces, lines: cart.length, subtotal, tax };
  }, [cart, products]);

  const isCash = paymentMethod === 'Efectivo';
  const billSuggestions = useMemo(
    () => computeBillOptions(totals.total),
    [totals.total],
  );
  const isCashValid = !isCash || (totals.total > 0 && cashReceived >= totals.total);
  const isCustomCash =
    totals.total > 0 &&
    cashReceived !== totals.total &&
    !billSuggestions.includes(cashReceived);

  const quickAddProducts = useMemo(
    () =>
      ['caja-agua-24', 'gatorade-azul', 'cola-600']
        .map((id) => products.find((p) => p.id === id))
        .filter((p) => p && p.stock > 0),
    [products],
  );

  const handleClearClick = () => {
    if (cart.length === 0) return;
    if (!clearArmed) {
      setClearArmed(true);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => setClearArmed(false), 3500);
      return;
    }
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setClearArmed(false);
    clearCart();
  };

  const handleCheckout = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    }
    checkout();
    onCheckoutSuccess?.();
  };

  return (
    <View
      style={[
        styles.panel,
        {
          backgroundColor: isDark
            ? colors.surfaceContainerLow
            : colors.surfaceContainerLowest,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      {/* Zone 1: Header */}
      <View style={[styles.header, { borderBottomColor: colors.outlineVariant }]}>
        <View style={styles.headerLeft}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.onSurface }]}>
              Ticket actual
            </Text>
            <Text style={[styles.folio, { color: colors.onSurfaceVariant }]}>
              {folio}
            </Text>
          </View>
          <Text style={[styles.meta, { color: colors.onSurfaceVariant }]}>
            {totals.lines === 0
              ? 'Sin productos'
              : `${totals.pieces} ${totals.pieces === 1 ? 'pza' : 'pzas'} · ${totals.lines} ${
                  totals.lines === 1 ? 'línea' : 'líneas'
                }`}
          </Text>
        </View>

        <Button
          title={clearArmed ? '¿Vaciar?' : 'Vaciar'}
          icon="delete-sweep"
          variant={clearArmed ? 'dangerArmed' : 'ghost'}
          size="sm"
          disabled={totals.lines === 0}
          onPress={handleClearClick}
        />
      </View>

      {/* Zone 2: Scrollable Line Items */}
      <ScrollView
        style={styles.linesScroll}
        contentContainerStyle={[
          styles.linesContent,
          cart.length === 0 && styles.emptyContainer,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {cart.length === 0 ? (
          <View style={styles.emptyState}>
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: colors.surfaceContainer },
              ]}
            >
              <MaterialIcons
                name="shopping-basket"
                size={24}
                color={colors.onSurfaceVariant}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
              Ticket vacío
            </Text>
            <Text
              style={[styles.emptyDesc, { color: colors.onSurfaceVariant }]}
            >
              Toca un producto del catálogo o agrega un más vendido:
            </Text>
            <View style={styles.quickAddWrap}>
              {quickAddProducts.map((product) => (
                <Pressable
                  key={product.id}
                  onPress={() => addToCart(product.id)}
                  style={[
                    styles.quickAddPill,
                    {
                      backgroundColor: isDark
                        ? colors.surfaceContainer
                        : colors.surfaceContainerLow,
                      borderColor: colors.outlineVariant,
                    },
                  ]}
                >
                  <MaterialIcons name="add" size={16} color={colors.primary} />
                  <Text
                    style={[styles.quickAddText, { color: colors.onSurface }]}
                  >
                    {product.title}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          cart.map((item) => {
            const product = products.find((p) => p.id === item.id);
            if (!product) return null;
            const isMaxed = item.qty >= product.stock;

            return (
              <View
                key={item.id}
                style={[
                  styles.lineItem,
                  {
                    backgroundColor: isDark
                      ? colors.surfaceContainer
                      : colors.surfaceContainerLow,
                  },
                ]}
              >
                <View style={styles.lineInfo}>
                  <Text
                    numberOfLines={1}
                    style={[styles.lineTitle, { color: colors.onSurface }]}
                  >
                    {product.title}
                  </Text>
                  <Text
                    style={[styles.lineUnit, { color: colors.onSurfaceVariant }]}
                  >
                    {product.unit} · {formatCurrency(product.price)}
                  </Text>
                </View>

                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => updateQty(product.id, -1)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      item.qty === 1
                        ? `Quitar ${product.title}`
                        : `Disminuir ${product.title}`
                    }
                    style={[
                      styles.stepBtn,
                      {
                        backgroundColor: colors.surfaceContainerLowest,
                        borderColor: colors.outlineVariant,
                      },
                    ]}
                  >
                    <MaterialIcons
                      name={item.qty === 1 ? 'delete' : 'remove'}
                      size={18}
                      color={item.qty === 1 ? colors.tertiary : colors.onSurface}
                    />
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      openNumpad({
                        type: 'cartQty',
                        id: product.id,
                        title: product.title,
                        hint: `Máx. ${product.stock} disp.`,
                        initialValue: item.qty,
                        isCurrency: false,
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Editar cantidad de ${product.title}`}
                    style={styles.qtyBtn}
                  >
                    <Text style={[styles.qtyValue, { color: colors.primary }]}>
                      {item.qty}
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={isMaxed}
                    onPress={() => updateQty(product.id, 1)}
                    accessibilityRole="button"
                    accessibilityLabel={`Aumentar ${product.title}`}
                    style={[
                      styles.stepBtn,
                      {
                        backgroundColor: colors.surfaceContainerLowest,
                        borderColor: colors.outlineVariant,
                        opacity: isMaxed ? 0.4 : 1,
                      },
                    ]}
                  >
                    <MaterialIcons name="add" size={18} color={colors.onSurface} />
                  </Pressable>
                </View>

                <Text style={[styles.lineTotal, { color: colors.onSurface }]}>
                  {formatCurrency(product.price * item.qty)}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Zone 3: Anchored Checkout Footer */}
      <View
        style={[
          styles.footer,
          {
            borderTopColor: colors.outlineVariant,
            backgroundColor: isDark
              ? colors.surfaceContainerLow
              : colors.surfaceContainerLowest,
          },
        ]}
      >
        {/* Payment Method Selector */}
        <View style={styles.methodRow}>
          {PAYMENT_METHODS.map((method) => {
            const selected = paymentMethod === method.id;
            return (
              <Pressable
                key={method.id}
                onPress={() => selectPaymentMethod(method.id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.methodBtn,
                  {
                    backgroundColor: selected
                      ? colors.secondaryContainer
                      : isDark
                        ? colors.surfaceContainer
                        : colors.surfaceContainerLow,
                    borderColor: selected ? colors.primary : colors.outlineVariant,
                    borderWidth: selected ? 1.5 : 1,
                  },
                ]}
              >
                <MaterialIcons
                  name={method.icon}
                  size={17}
                  color={
                    selected
                      ? isDark
                        ? colors.onSecondaryContainer
                        : colors.onSurface
                      : colors.onSurfaceVariant
                  }
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.methodText,
                    {
                      color: selected
                        ? isDark
                          ? colors.onSecondaryContainer
                          : colors.onSurface
                        : colors.onSurfaceVariant,
                    },
                  ]}
                >
                  {method.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Cash Bill Suggestions & Live Change Band */}
        {isCash && (
          <View style={styles.cashBox}>
            <View style={styles.billRow}>
              <Pressable
                disabled={totals.total === 0}
                onPress={() => setCashReceived(totals.total)}
                style={[
                  styles.billBtn,
                  {
                    backgroundColor:
                      totals.total > 0 && cashReceived === totals.total
                        ? colors.primary
                        : isDark
                          ? colors.surfaceContainer
                          : colors.surfaceContainerLowest,
                    borderColor:
                      totals.total > 0 && cashReceived === totals.total
                        ? colors.primary
                        : colors.outlineVariant,
                    opacity: totals.total === 0 ? 0.4 : 1,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.billText,
                    {
                      color:
                        totals.total > 0 && cashReceived === totals.total
                          ? colors.onPrimary
                          : colors.onSurface,
                    },
                  ]}
                >
                  Exacto
                </Text>
              </Pressable>

              {billSuggestions.map((value) => {
                const active = totals.total > 0 && cashReceived === value;
                return (
                  <Pressable
                    key={value}
                    disabled={totals.total === 0}
                    onPress={() => setCashReceived(value)}
                    style={[
                      styles.billBtn,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : isDark
                            ? colors.surfaceContainer
                            : colors.surfaceContainerLowest,
                        borderColor: active
                          ? colors.primary
                          : colors.outlineVariant,
                        opacity: totals.total === 0 ? 0.4 : 1,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.billMonoText,
                        { color: active ? colors.onPrimary : colors.onSurface },
                      ]}
                    >
                      {formatCurrencyShort(value)}
                    </Text>
                  </Pressable>
                );
              })}

              <Pressable
                disabled={totals.total === 0}
                onPress={() =>
                  openNumpad({
                    type: 'cashReceived',
                    title: 'Efectivo recibido',
                    hint: `Total: ${formatCurrency(totals.total)}`,
                    initialValue: cashReceived || '',
                    isCurrency: true,
                  })
                }
                style={[
                  styles.billBtn,
                  {
                    backgroundColor: isCustomCash
                      ? colors.primary
                      : isDark
                        ? colors.surfaceContainer
                        : colors.surfaceContainerLowest,
                    borderColor: isCustomCash
                      ? colors.primary
                      : colors.outlineVariant,
                    opacity: totals.total === 0 ? 0.4 : 1,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.billText,
                    {
                      color: isCustomCash ? colors.onPrimary : colors.onSurface,
                    },
                  ]}
                >
                  Otro
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.changeBand,
                {
                  backgroundColor:
                    totals.total === 0
                      ? colors.surfaceContainer
                      : cashReceived < totals.total
                        ? colors.errorContainer
                        : colors.successContainer,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.changeLabel,
                  {
                    color:
                      totals.total === 0
                        ? colors.onSurfaceVariant
                        : cashReceived < totals.total
                          ? colors.onErrorContainer
                          : colors.onSuccessContainer,
                  },
                ]}
              >
                {totals.total === 0
                  ? 'Agrega productos para calcular cambio'
                  : cashReceived < totals.total
                    ? `Recibido ${formatCurrency(cashReceived)} · Faltan`
                    : `Recibido ${formatCurrency(cashReceived)} · Cambio`}
              </Text>
              <Text
                style={[
                  styles.changeAmount,
                  {
                    color:
                      totals.total === 0
                        ? colors.onSurfaceVariant
                        : cashReceived < totals.total
                          ? colors.onErrorContainer
                          : colors.onSuccessContainer,
                  },
                ]}
              >
                {totals.total === 0
                  ? '$0.00'
                  : cashReceived < totals.total
                    ? formatCurrency(totals.total - cashReceived)
                    : formatCurrency(cashReceived - totals.total)}
              </Text>
            </View>
          </View>
        )}

        {/* Tax summary */}
        <Text style={[styles.taxLine, { color: colors.onSurfaceVariant }]}>
          Subtotal {formatCurrency(totals.subtotal)} · IVA (16%){' '}
          {formatCurrency(totals.tax)}
        </Text>

        {/* Grand Total */}
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: colors.onSurface }]}>
            Total a pagar
          </Text>
          <Text style={[styles.totalAmount, { color: colors.primary }]}>
            {formatCurrency(totals.total)}
          </Text>
        </View>

        {/* Primary Checkout CTA (54px height) */}
        <Button
          title={
            shiftClosed
              ? 'Turno cerrado'
              : `Cobrar ${formatCurrency(totals.total)}`
          }
          icon="payments"
          size="lg"
          fullWidth
          disabled={totals.total === 0 || !isCashValid || shiftClosed}
          onPress={handleCheckout}
        />
      </View>

      {/* Scoped Post-Checkout Confirmation Overlay */}
      {lastSale && (
        <View
          style={[
            styles.confirmationOverlay,
            {
              backgroundColor: isDark
                ? colors.surfaceContainerLow
                : colors.surfaceContainerLowest,
            },
          ]}
        >
          <View
            style={[
              styles.confirmIconCircle,
              { backgroundColor: colors.successContainer },
            ]}
          >
            <MaterialIcons
              name="check-circle"
              size={38}
              color={colors.onSuccessContainer}
            />
          </View>

          <Text style={[styles.confirmTitle, { color: colors.onSurface }]}>
            Ticket {lastSale.folio} cobrado
          </Text>

          <View
            style={[
              styles.confirmHero,
              { backgroundColor: colors.successContainer },
            ]}
          >
            <Text
              style={[
                styles.confirmHeroLabel,
                { color: colors.onSuccessContainer },
              ]}
            >
              {lastSale.method === 'Efectivo'
                ? 'Cambio a entregar'
                : `Cobrado con ${lastSale.method}`}
            </Text>
            <Text
              style={[
                styles.confirmHeroAmount,
                { color: colors.onSuccessContainer },
              ]}
            >
              {lastSale.method === 'Efectivo'
                ? formatCurrency(lastSale.change)
                : formatCurrency(lastSale.total)}
            </Text>
          </View>

          <View
            style={[
              styles.confirmMeta,
              {
                backgroundColor: isDark
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow,
              },
            ]}
          >
            <Text
              style={[
                styles.confirmMetaText,
                { color: colors.onSurfaceVariant },
              ]}
            >
              Total:{' '}
              <Text style={{ color: colors.onSurface, fontFamily: FONTS.monoBold }}>
                {formatCurrency(lastSale.total)}
              </Text>
            </Text>
            <Text
              style={[
                styles.confirmMetaText,
                { color: colors.onSurfaceVariant },
              ]}
            >
              {lastSale.method} · {lastSale.pieces} pzas
            </Text>
          </View>

          <View style={styles.confirmActions}>
            <Button
              title="Reimprimir"
              icon="print"
              variant="secondary"
              onPress={() => showToast(`Reimprimiendo ticket ${lastSale.folio}...`)}
              style={styles.confirmBtnLeft}
            />
            <Button
              title="Nuevo ticket"
              icon="add-circle"
              variant="primary"
              onPress={dismissSale}
              style={styles.confirmBtnRight}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    borderRadius: RADII.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  title: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  folio: {
    fontFamily: FONTS.monoSemiBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  meta: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  linesScroll: {
    flex: 1,
  },
  linesContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 20,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: FONTS.headlineBold,
    fontSize: 15,
  },
  emptyDesc: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12.5,
    textAlign: 'center',
  },
  quickAddWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  quickAddPill: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: RADII.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  quickAddText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
  },
  lineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: RADII.md,
  },
  lineInfo: {
    flex: 1,
    minWidth: 0,
  },
  lineTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  lineUnit: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtn: {
    minWidth: 34,
    height: 44,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: {
    fontFamily: FONTS.monoBold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  lineTotal: {
    width: 66,
    textAlign: 'right',
    fontFamily: FONTS.monoBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 6,
  },
  methodBtn: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 4,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  methodText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11.5,
  },
  cashBox: {
    gap: 6,
  },
  billRow: {
    flexDirection: 'row',
    gap: 5,
  },
  billBtn: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 2,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  billText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11.5,
  },
  billMonoText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  changeBand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.md,
  },
  changeLabel: {
    flex: 1,
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  changeAmount: {
    fontFamily: FONTS.monoBold,
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  taxLine: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  totalLabel: {
    fontFamily: FONTS.headlineBold,
    fontSize: 16,
  },
  totalAmount: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  confirmationOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 14,
  },
  confirmIconCircle: {
    width: 64,
    height: 64,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTitle: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 22,
    textAlign: 'center',
  },
  confirmHero: {
    width: '100%',
    padding: 16,
    borderRadius: RADII.lg,
    alignItems: 'center',
    gap: 2,
  },
  confirmHeroLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  confirmHeroAmount: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  confirmMeta: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  confirmMetaText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  confirmActions: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  confirmBtnLeft: {
    flex: 1,
    minHeight: 48,
  },
  confirmBtnRight: {
    flex: 1.4,
    minHeight: 48,
  },
});
