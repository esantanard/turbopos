import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import PressableScale from '../../components/motion/PressableScale';
import { formatCurrency, formatCurrencyShort } from '../../data/posCatalog';
import { computeShiftTotals, usePosStore } from '../../store/usePosStore';
import { useTheme } from '../../theme/ThemeProvider';
import { FONTS, MOTION, RADII, SPACING, TOUCH_TARGETS } from '../../theme/tokens';

const HISTORY_FILTERS = ['Todos', 'Efectivo', 'Tarjeta', 'Transferencia', 'Anulados'];

export default function ResumenScreen() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 840;
  const { colors, isDark } = useTheme();

  const products = usePosStore((s) => s.products);
  const history = usePosStore((s) => s.history);
  const selectTicket = usePosStore((s) => s.selectTicket);
  const restock = usePosStore((s) => s.restock);

  const [filter, setFilter] = useState('Todos');

  const shiftTotals = useMemo(() => computeShiftTotals(history), [history]);

  const lowStockItems = useMemo(
    () => products.filter((p) => p.stock <= 10).sort((a, b) => a.stock - b.stock),
    [products],
  );

  const filteredHistory = useMemo(
    () =>
      history.filter((ticket) => {
        if (filter === 'Todos') return true;
        if (filter === 'Anulados') return ticket.status === 'Anulado';
        return ticket.status === 'Cobrado' && ticket.method === filter;
      }),
    [history, filter],
  );

  const topSellers = useMemo(() => {
    const map = new Map();
    history
      .filter((t) => t.status === 'Cobrado')
      .forEach((ticket) => {
        ticket.items.forEach((item) => {
          const prev = map.get(item.id) || {
            id: item.id,
            title: item.title,
            qty: 0,
            revenue: 0,
          };
          prev.qty += item.qty;
          prev.revenue += item.qty * item.price;
          map.set(item.id, prev);
        });
      });
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 4);
  }, [history]);

  const cashPct = shiftTotals.totalSales
    ? (shiftTotals.cashSales / shiftTotals.totalSales) * 100
    : 0;
  const cardPct = shiftTotals.totalSales
    ? (shiftTotals.cardSales / shiftTotals.totalSales) * 100
    : 0;
  const transferPct = shiftTotals.totalSales
    ? (shiftTotals.transferSales / shiftTotals.totalSales) * 100
    : 0;

  const surfaceBg = isDark
    ? colors.surfaceContainerLow
    : colors.surfaceContainerLowest;
  const secondaryContainerFg = isDark ? colors.onPrimaryContainer : colors.onSurface;

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.surface }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 4-Segment KPI Strip (hairline dividers) */}
      <View
        style={[
          styles.kpiStrip,
          { backgroundColor: surfaceBg, borderColor: colors.outlineVariant },
        ]}
      >
        <View
          style={[
            styles.kpiCell,
            isTablet ? styles.kpiTablet : styles.kpiPhone,
            styles.borderRight,
            !isTablet && styles.borderBottom,
            { borderColor: colors.outlineVariant },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.onSurfaceVariant }]}>
            Ventas del turno
          </Text>
          <Text style={[styles.kpiValue, { color: colors.primary }]}>
            {formatCurrency(shiftTotals.totalSales)}
          </Text>
          <Text style={[styles.kpiMeta, { color: colors.onSurfaceVariant }]}>
            {shiftTotals.count} tickets · {shiftTotals.pieces} pzas
          </Text>
        </View>

        <View
          style={[
            styles.kpiCell,
            isTablet ? styles.kpiTablet : styles.kpiPhone,
            isTablet && styles.borderRight,
            !isTablet && styles.borderBottom,
            { borderColor: colors.outlineVariant },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.onSurfaceVariant }]}>
            Ticket promedio
          </Text>
          <Text style={[styles.kpiValue, { color: colors.onSurface }]}>
            {formatCurrency(shiftTotals.avg)}
          </Text>
          <Text style={[styles.kpiMeta, { color: colors.onSurfaceVariant }]}>
            {shiftTotals.count
              ? (shiftTotals.pieces / shiftTotals.count).toFixed(1)
              : '0.0'}{' '}
            pzas/ticket
          </Text>
        </View>

        <View
          style={[
            styles.kpiCell,
            isTablet ? styles.kpiTablet : styles.kpiPhone,
            styles.borderRight,
            { borderColor: colors.outlineVariant },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.onSurfaceVariant }]}>
            Cobros por método
          </Text>
          <View
            style={[
              styles.methodBar,
              { backgroundColor: colors.surfaceContainer },
            ]}
          >
            <View
              style={[
                styles.barSeg,
                { width: `${cashPct}%`, backgroundColor: colors.primary },
              ]}
            />
            <View
              style={[
                styles.barSeg,
                { width: `${cardPct}%`, backgroundColor: colors.success },
              ]}
            />
            <View
              style={[
                styles.barSeg,
                { width: `${transferPct}%`, backgroundColor: colors.warning },
              ]}
            />
          </View>
          <View style={styles.legendWrap}>
            <Text style={[styles.legendItem, { color: colors.onSurfaceVariant }]}>
              <Text style={{ color: colors.primary }}>● </Text>
              Efec. {formatCurrencyShort(shiftTotals.cashSales)}
            </Text>
            <Text style={[styles.legendItem, { color: colors.onSurfaceVariant }]}>
              <Text style={{ color: colors.success }}>● </Text>
              Tarj. {formatCurrencyShort(shiftTotals.cardSales)}
            </Text>
            <Text style={[styles.legendItem, { color: colors.onSurfaceVariant }]}>
              <Text style={{ color: colors.warning }}>● </Text>
              Transf. {formatCurrencyShort(shiftTotals.transferSales)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.kpiCell,
            isTablet ? styles.kpiTablet : styles.kpiPhone,
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.onSurfaceVariant }]}>
            Alertas de stock
          </Text>
          <Text
            style={[
              styles.kpiValue,
              {
                color:
                  lowStockItems.length > 0 ? colors.warning : colors.onSurface,
              },
            ]}
          >
            {lowStockItems.length}
          </Text>
          <Text style={[styles.kpiMeta, { color: colors.onSurfaceVariant }]}>
            {lowStockItems.length > 0
              ? 'Requieren reposición'
              : 'Cámara fría al día'}
          </Text>
        </View>
      </View>

      {/* Body */}
      <View style={[styles.body, isTablet && styles.bodyTablet]}>
        {/* History panel */}
        <View
          style={[
            styles.panel,
            isTablet && styles.historyCol,
            { backgroundColor: surfaceBg, borderColor: colors.outlineVariant },
          ]}
        >
          <View
            style={[
              styles.panelHeader,
              { borderBottomColor: colors.outlineVariant },
            ]}
          >
            <Text style={[styles.panelTitle, { color: colors.onSurface }]}>
              Historial de tickets
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {HISTORY_FILTERS.map((item) => {
                const active = filter === item;
                return (
                  <PressableScale
                    key={item}
                    scaleTo={MOTION.pressScale.default}
                    onPress={() => setFilter(item)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : isDark
                            ? colors.surfaceContainer
                            : colors.surfaceContainerLow,
                        borderColor: active
                          ? colors.primary
                          : colors.outlineVariant,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        {
                          color: active
                            ? colors.onPrimary
                            : colors.onSurfaceVariant,
                        },
                      ]}
                    >
                      {item}
                    </Text>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>

          {filteredHistory.length > 0 ? (
            filteredHistory.map((ticket) => {
              const qty = ticket.items.reduce((s, i) => s + i.qty, 0);
              const isVoided = ticket.status === 'Anulado';
              const badgeBg = isVoided
                ? colors.errorContainer
                : ticket.method === 'Efectivo'
                  ? colors.secondaryContainer
                  : ticket.method === 'Tarjeta'
                    ? colors.successContainer
                    : colors.warningContainer;
              const badgeFg = isVoided
                ? colors.onErrorContainer
                : ticket.method === 'Efectivo'
                  ? secondaryContainerFg
                  : ticket.method === 'Tarjeta'
                    ? colors.onSuccessContainer
                    : colors.onWarningContainer;

              return (
                <Pressable
                  key={ticket.folio}
                  onPress={() => selectTicket(ticket.folio)}
                  style={({ pressed }) => [
                    styles.ticketRow,
                    {
                      borderBottomColor: colors.outlineVariant,
                      backgroundColor: pressed
                        ? isDark
                          ? colors.surfaceContainer
                          : colors.surfaceContainerLow
                        : 'transparent',
                      opacity: isVoided ? 0.6 : 1,
                    },
                  ]}
                >
                  <View style={styles.ticketLeft}>
                    <Text style={[styles.folio, { color: colors.onSurface }]}>
                      {ticket.folio}
                    </Text>
                    <Text
                      style={[
                        styles.ticketMeta,
                        { color: colors.onSurfaceVariant },
                      ]}
                    >
                      {ticket.time} · {qty} {qty === 1 ? 'pza' : 'pzas'}
                    </Text>
                  </View>

                  <View style={[styles.methodPill, { backgroundColor: badgeBg }]}>
                    <Text style={[styles.methodPillText, { color: badgeFg }]}>
                      {isVoided ? 'Anulado' : ticket.method}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.ticketTotal,
                      { color: colors.onSurface },
                      isVoided && styles.strike,
                    ]}
                  >
                    {formatCurrency(ticket.total)}
                  </Text>
                </Pressable>
              );
            })
          ) : (
            <Text
              style={[styles.emptyText, { color: colors.onSurfaceVariant }]}
            >
              No hay tickets en esta categoría.
            </Text>
          )}
        </View>

        {/* Right column: Top sellers & Restock */}
        <View style={[styles.sideCol, isTablet && styles.sideColTablet]}>
          <View
            style={[
              styles.panel,
              { backgroundColor: surfaceBg, borderColor: colors.outlineVariant },
            ]}
          >
            <View
              style={[
                styles.panelHeader,
                { borderBottomColor: colors.outlineVariant },
              ]}
            >
              <Text style={[styles.panelTitle, { color: colors.onSurface }]}>
                Más vendidos del turno
              </Text>
            </View>
            <View style={styles.listPad}>
              {topSellers.length > 0 ? (
                topSellers.map((item, idx) => (
                  <View
                    key={item.id}
                    style={[
                      styles.rankRow,
                      {
                        backgroundColor: isDark
                          ? colors.surfaceContainer
                          : colors.surfaceContainerLow,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.rankBadge,
                        { backgroundColor: colors.secondaryContainer },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rankBadgeText,
                          { color: secondaryContainerFg },
                        ]}
                      >
                        {idx + 1}
                      </Text>
                    </View>
                    <View style={styles.rankInfo}>
                      <Text
                        numberOfLines={1}
                        style={[styles.rankTitle, { color: colors.onSurface }]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.rankMeta,
                          { color: colors.onSurfaceVariant },
                        ]}
                      >
                        {item.qty} pzas vendidas
                      </Text>
                    </View>
                    <Text style={[styles.rankRevenue, { color: colors.onSurface }]}>
                      {formatCurrency(item.revenue)}
                    </Text>
                  </View>
                ))
              ) : (
                <Text
                  style={[styles.emptyText, { color: colors.onSurfaceVariant }]}
                >
                  Sin ventas registradas en este turno.
                </Text>
              )}
            </View>
          </View>

          <View
            style={[
              styles.panel,
              { backgroundColor: surfaceBg, borderColor: colors.outlineVariant },
            ]}
          >
            <View
              style={[
                styles.panelHeader,
                { borderBottomColor: colors.outlineVariant },
              ]}
            >
              <Text style={[styles.panelTitle, { color: colors.onSurface }]}>
                Reposición recomendada
              </Text>
            </View>
            <View style={styles.listPad}>
              {lowStockItems.length > 0 ? (
                lowStockItems.map((product) => (
                  <View
                    key={product.id}
                    style={[
                      styles.rankRow,
                      {
                        backgroundColor: isDark
                          ? colors.surfaceContainer
                          : colors.surfaceContainerLow,
                      },
                    ]}
                  >
                    <View style={styles.rankInfo}>
                      <Text
                        numberOfLines={1}
                        style={[styles.rankTitle, { color: colors.onSurface }]}
                      >
                        {product.title}
                      </Text>
                      <Text
                        style={[
                          styles.rankMeta,
                          { color: colors.onSurfaceVariant },
                        ]}
                      >
                        {product.stock === 0
                          ? 'Sin existencias (0)'
                          : `Solo ${product.stock} disponibles`}
                      </Text>
                    </View>
                    <PressableScale
                      scaleTo={MOTION.pressScale.default}
                      onPress={() => restock(product.id, 24)}
                      style={({ pressed }) => [
                        styles.restockBtn,
                        {
                          borderColor: colors.primary,
                          backgroundColor: pressed
                            ? colors.primary
                            : colors.surfaceContainerLowest,
                        },
                      ]}
                    >
                      {({ pressed }) => (
                        <Text
                          style={[
                            styles.restockText,
                            {
                              color: pressed ? colors.onPrimary : colors.primary,
                            },
                          ]}
                        >
                          + Reponer 24
                        </Text>
                      )}
                    </PressableScale>
                  </View>
                ))
              ) : (
                <View style={styles.allGoodRow}>
                  <MaterialIcons
                    name="verified"
                    size={20}
                    color={colors.success}
                  />
                  <Text style={[styles.allGoodText, { color: colors.success }]}>
                    Todo el catálogo tiene stock suficiente.
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: 14,
    paddingBottom: 24,
  },
  kpiStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: RADII.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  kpiCell: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 3,
  },
  kpiPhone: {
    width: '50%',
  },
  kpiTablet: {
    width: '25%',
  },
  borderRight: {
    borderRightWidth: 1,
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
  kpiLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
  },
  kpiValue: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 24,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  kpiMeta: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  methodBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: RADII.full,
    overflow: 'hidden',
    marginTop: 4,
    marginBottom: 4,
  },
  barSeg: {
    height: '100%',
  },
  legendWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 8,
    rowGap: 2,
  },
  legendItem: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  body: {
    gap: 14,
  },
  bodyTablet: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  historyCol: {
    flex: 1.38,
  },
  sideCol: {
    gap: 14,
  },
  sideColTablet: {
    flex: 1,
    minWidth: 300,
  },
  panel: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  panelHeader: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  panelTitle: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 16,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    minHeight: TOUCH_TARGETS.min,
    paddingHorizontal: 12,
    borderRadius: RADII.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
  },
  ticketRow: {
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  ticketLeft: {
    flex: 1,
    minWidth: 0,
  },
  folio: {
    fontFamily: FONTS.monoBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  ticketMeta: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  methodPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADII.full,
  },
  methodPillText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11.5,
  },
  ticketTotal: {
    fontFamily: FONTS.monoBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
    minWidth: 74,
    textAlign: 'right',
  },
  strike: {
    textDecorationLine: 'line-through',
  },
  listPad: {
    padding: 12,
    gap: 8,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: RADII.md,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
  },
  rankInfo: {
    flex: 1,
    minWidth: 0,
  },
  rankTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  rankMeta: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  rankRevenue: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  restockBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restockText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
  },
  emptyText: {
    padding: 20,
    textAlign: 'center',
    fontFamily: FONTS.bodyRegular,
    fontSize: 13.5,
  },
  allGoodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
  },
  allGoodText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
});
