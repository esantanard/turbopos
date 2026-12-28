import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Button from '../../components/Button';
import PressableScale from '../../components/motion/PressableScale';
import {
  OPENING_FUND,
  WITHDRAWALS,
  formatCurrency,
} from '../../data/posCatalog';
import { computeShiftTotals, usePosStore } from '../../store/usePosStore';
import { useTheme } from '../../theme/ThemeProvider';
import {
  FONTS,
  MOTION,
  RADII,
  SPACING,
  TOUCH_TARGETS,
  getElevationStyle,
} from '../../theme/tokens';

const DIFFERENCE_REASONS = ['Cambio pendiente', 'Gasto menor', 'Error de conteo'];

export default function CierreScreen() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 840;
  const { colors, isDark } = useTheme();

  const history = usePosStore((s) => s.history);
  const countMode = usePosStore((s) => s.countMode);
  const denoms = usePosStore((s) => s.denoms);
  const directCash = usePosStore((s) => s.directCash);
  const cardVerified = usePosStore((s) => s.cardVerified);
  const transferVerified = usePosStore((s) => s.transferVerified);
  const selectedReason = usePosStore((s) => s.selectedReason);
  const shiftClosed = usePosStore((s) => s.shiftClosed);

  const setCountMode = usePosStore((s) => s.setCountMode);
  const updateDenom = usePosStore((s) => s.updateDenom);
  const toggleCardVerified = usePosStore((s) => s.toggleCardVerified);
  const toggleTransferVerified = usePosStore((s) => s.toggleTransferVerified);
  const setSelectedReason = usePosStore((s) => s.setSelectedReason);
  const closeShift = usePosStore((s) => s.closeShift);
  const reopenDemo = usePosStore((s) => s.reopenDemo);
  const openNumpad = usePosStore((s) => s.openNumpad);
  const showToast = usePosStore((s) => s.showToast);

  const [closeArmed, setCloseArmed] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const shiftTotals = useMemo(() => computeShiftTotals(history), [history]);
  const expectedCash = OPENING_FUND + shiftTotals.cashSales - WITHDRAWALS;
  const countedCash =
    countMode === 'direct'
      ? directCash
      : denoms.reduce((sum, d) => sum + d.value * d.count, 0);
  const diff = countedCash - expectedCash;
  const hasDiff = Math.abs(diff) > 0.009;

  const handleCloseClick = () => {
    if (shiftClosed) return;
    if (!closeArmed) {
      setCloseArmed(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(
        () => setCloseArmed(false),
        MOTION.duration.twoTapArm,
      );
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    setCloseArmed(false);
    closeShift();
  };

  const surfaceBg = isDark
    ? colors.surfaceContainerLow
    : colors.surfaceContainerLowest;

  const bannerBg = !hasDiff
    ? colors.successContainer
    : diff > 0
      ? colors.warningContainer
      : colors.errorContainer;

  const bannerFg = !hasDiff
    ? colors.onSuccessContainer
    : diff > 0
      ? colors.onWarningContainer
      : colors.onErrorContainer;

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.surface }]}
      contentContainerStyle={[
        styles.content,
        isTablet && styles.contentTablet,
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Left: Cash Count */}
      <View
        style={[
          styles.panel,
          isTablet && styles.leftCol,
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
            Conteo de efectivo en caja
          </Text>
          <View
            style={[
              styles.segmented,
              { backgroundColor: colors.surfaceContainer },
            ]}
          >
            {[
              { id: 'denom', label: 'Por denominación' },
              { id: 'direct', label: 'Monto directo' },
            ].map((mode) => {
              const active = countMode === mode.id;
              return (
                <PressableScale
                  key={mode.id}
                  scaleTo={MOTION.pressScale.default}
                  onPress={() => setCountMode(mode.id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.segBtn,
                    active && [
                      getElevationStyle('segmentedActive', isDark),
                      {
                        backgroundColor: isDark
                          ? colors.surfaceContainerLow
                          : colors.surfaceContainerLowest,
                      },
                    ],
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      {
                        color: active
                          ? colors.primary
                          : colors.onSurfaceVariant,
                      },
                    ]}
                  >
                    {mode.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View style={styles.countBody}>
          {countMode === 'denom' ? (
            <View style={styles.denomGrid}>
              {denoms.map((denom) => {
                const isCoins = denom.id === 'm1';
                return (
                  <View
                    key={denom.id}
                    style={[
                      styles.denomCard,
                      isTablet && !isCoins && styles.denomHalf,
                      {
                        backgroundColor: isDark
                          ? colors.surfaceContainer
                          : colors.surfaceContainerLow,
                        borderColor: colors.outlineVariant,
                      },
                    ]}
                  >
                    <View style={styles.denomInfo}>
                      <Text
                        style={[styles.denomLabel, { color: colors.onSurface }]}
                      >
                        {denom.label}
                      </Text>
                      <Text
                        style={[
                          styles.denomSub,
                          { color: colors.onSurfaceVariant },
                        ]}
                      >
                        {formatCurrency(denom.value * denom.count)}
                      </Text>
                    </View>

                    <View style={styles.stepper}>
                      <PressableScale
                        scaleTo={MOTION.pressScale.stepper}
                        disabled={denom.count === 0 || shiftClosed}
                        onPress={() =>
                          updateDenom(denom.id, Math.max(0, denom.count - 1))
                        }
                        style={[
                          styles.stepBtn,
                          {
                            backgroundColor: colors.surfaceContainerLowest,
                            borderColor: colors.outlineVariant,
                            opacity: denom.count === 0 || shiftClosed ? 0.4 : 1,
                          },
                        ]}
                      >
                        <MaterialIcons
                          name="remove"
                          size={18}
                          color={colors.onSurface}
                        />
                      </PressableScale>

                      <PressableScale
                        scaleTo={MOTION.pressScale.default}
                        disabled={shiftClosed}
                        onPress={() =>
                          openNumpad({
                            type: 'denom',
                            id: denom.id,
                            title: `Cantidad: ${denom.label}`,
                            hint: 'Piezas contadas',
                            initialValue: denom.count,
                            isCurrency: false,
                          })
                        }
                        style={styles.countTap}
                      >
                        <Text
                          style={[styles.countVal, { color: colors.primary }]}
                        >
                          {denom.count}
                        </Text>
                      </PressableScale>

                      <PressableScale
                        scaleTo={MOTION.pressScale.stepper}
                        disabled={shiftClosed}
                        onPress={() => updateDenom(denom.id, denom.count + 1)}
                        style={[
                          styles.stepBtn,
                          {
                            backgroundColor: colors.surfaceContainerLowest,
                            borderColor: colors.outlineVariant,
                            opacity: shiftClosed ? 0.4 : 1,
                          },
                        ]}
                      >
                        <MaterialIcons
                          name="add"
                          size={18}
                          color={colors.onSurface}
                        />
                      </PressableScale>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.directWrap}>
              <Text
                style={[styles.directHint, { color: colors.onSurfaceVariant }]}
              >
                Toca el monto para ingresar el efectivo total contado en el
                cajón usando el teclado numérico:
              </Text>
              <PressableScale
                scaleTo={MOTION.pressScale.subtle}
                disabled={shiftClosed}
                onPress={() =>
                  openNumpad({
                    type: 'directCash',
                    title: 'Total efectivo en caja',
                    hint: `Esperado: ${formatCurrency(expectedCash)}`,
                    initialValue: directCash,
                    isCurrency: true,
                  })
                }
                style={[
                  styles.directCard,
                  {
                    borderColor: colors.primary,
                    backgroundColor: colors.primaryTint,
                    opacity: shiftClosed ? 0.5 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.directLabel,
                    { color: colors.onSurfaceVariant },
                  ]}
                >
                  Efectivo contado
                </Text>
                <Text style={[styles.directAmount, { color: colors.primary }]}>
                  {formatCurrency(directCash)}
                </Text>
              </PressableScale>
            </View>
          )}
        </View>

        <View
          style={[
            styles.totalBar,
            {
              borderTopColor: colors.outlineVariant,
              backgroundColor: isDark
                ? colors.surfaceContainer
                : colors.surfaceContainerLow,
            },
          ]}
        >
          <Text style={[styles.totalBarLabel, { color: colors.onSurface }]}>
            Total contado en caja
          </Text>
          <Text style={[styles.totalBarAmount, { color: colors.primary }]}>
            {formatCurrency(countedCash)}
          </Text>
        </View>
      </View>

      {/* Right: Expected & Reconciliation */}
      <View
        style={[
          styles.panel,
          isTablet && styles.rightCol,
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
            Cuadre y cierre de turno
          </Text>
        </View>

        <View style={styles.reconcileBody}>
          {shiftClosed && (
            <View
              style={[
                styles.closedBanner,
                { backgroundColor: colors.successContainer },
              ]}
            >
              <View style={styles.closedInfo}>
                <MaterialIcons
                  name="verified"
                  size={24}
                  color={colors.onSuccessContainer}
                />
                <View style={styles.closedTextWrap}>
                  <Text
                    style={[
                      styles.closedTitle,
                      { color: colors.onSuccessContainer },
                    ]}
                  >
                    Turno cerrado y registrado
                  </Text>
                  <Text
                    style={[
                      styles.closedSub,
                      { color: colors.onSuccessContainer },
                    ]}
                  >
                    Corte listo para revisión o exportación.
                  </Text>
                </View>
              </View>
              <Button
                title="Reabrir demo"
                variant="secondary"
                size="sm"
                onPress={reopenDemo}
              />
            </View>
          )}

          {/* Expected breakdown */}
          <View
            style={[
              styles.breakdown,
              { borderBottomColor: colors.outlineVariant },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.lineText, { color: colors.onSurfaceVariant }]}>
                Fondo inicial
              </Text>
              <Text style={[styles.lineMono, { color: colors.onSurfaceVariant }]}>
                {formatCurrency(OPENING_FUND)}
              </Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.lineText, { color: colors.onSurfaceVariant }]}>
                + Ventas en efectivo
              </Text>
              <Text style={[styles.lineMono, { color: colors.onSurfaceVariant }]}>
                {formatCurrency(shiftTotals.cashSales)}
              </Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.lineText, { color: colors.onSurfaceVariant }]}>
                − Retiros de caja
              </Text>
              <Text style={[styles.lineMono, { color: colors.onSurfaceVariant }]}>
                {formatCurrency(WITHDRAWALS)}
              </Text>
            </View>
            <View
              style={[
                styles.expectedRow,
                { borderTopColor: colors.outlineVariant },
              ]}
            >
              <Text style={[styles.expectedLabel, { color: colors.onSurface }]}>
                Efectivo esperado
              </Text>
              <Text style={[styles.expectedMono, { color: colors.onSurface }]}>
                {formatCurrency(expectedCash)}
              </Text>
            </View>
          </View>

          {/* Digital Batch Validation */}
          <View style={styles.batchList}>
            {[
              {
                label: 'Tarjeta (terminal)',
                amount: shiftTotals.cardSales,
                verified: cardVerified,
                onToggle: toggleCardVerified,
              },
              {
                label: 'Transferencia',
                amount: shiftTotals.transferSales,
                verified: transferVerified,
                onToggle: toggleTransferVerified,
              },
            ].map((batch) => (
              <View
                key={batch.label}
                style={[
                  styles.batchRow,
                  {
                    backgroundColor: isDark
                      ? colors.surfaceContainer
                      : colors.surfaceContainerLow,
                  },
                ]}
              >
                <View>
                  <Text style={[styles.batchLabel, { color: colors.onSurface }]}>
                    {batch.label}
                  </Text>
                  <Text
                    style={[
                      styles.batchAmount,
                      { color: colors.onSurfaceVariant },
                    ]}
                  >
                    {formatCurrency(batch.amount)}
                  </Text>
                </View>

                <PressableScale
                  scaleTo={MOTION.pressScale.default}
                  disabled={shiftClosed}
                  onPress={batch.onToggle}
                  style={[
                    styles.batchToggle,
                    {
                      backgroundColor: batch.verified
                        ? colors.successContainer
                        : colors.surfaceContainerLowest,
                      borderColor: batch.verified
                        ? colors.success
                        : colors.outlineVariant,
                      opacity: shiftClosed ? 0.5 : 1,
                    },
                  ]}
                >
                  <MaterialIcons
                    name={
                      batch.verified ? 'check-circle' : 'radio-button-unchecked'
                    }
                    size={17}
                    color={
                      batch.verified
                        ? colors.onSuccessContainer
                        : colors.onSurfaceVariant
                    }
                  />
                  <Text
                    style={[
                      styles.batchToggleText,
                      {
                        color: batch.verified
                          ? colors.onSuccessContainer
                          : colors.onSurfaceVariant,
                      },
                    ]}
                  >
                    {batch.verified ? 'Lote validado' : 'Validar lote'}
                  </Text>
                </PressableScale>
              </View>
            ))}
          </View>

          {/* Cuadre Banner */}
          <View style={[styles.cuadreBanner, { backgroundColor: bannerBg }]}>
            <View style={styles.rowBetween}>
              <View style={styles.cuadreTitleWrap}>
                <MaterialIcons
                  name={
                    !hasDiff
                      ? 'check-circle'
                      : diff > 0
                        ? 'trending-up'
                        : 'warning'
                  }
                  size={20}
                  color={bannerFg}
                />
                <Text style={[styles.cuadreTitle, { color: bannerFg }]}>
                  {!hasDiff
                    ? 'Caja cuadrada'
                    : diff > 0
                      ? 'Sobrante detectado'
                      : 'Faltante detectado'}
                </Text>
              </View>
              <Text style={[styles.cuadreAmount, { color: bannerFg }]}>
                {!hasDiff
                  ? '$0.00'
                  : diff > 0
                    ? `+${formatCurrency(diff)}`
                    : `−${formatCurrency(Math.abs(diff))}`}
              </Text>
            </View>

            {hasDiff ? (
              <View style={styles.reasonsWrap}>
                {DIFFERENCE_REASONS.map((reason) => {
                  const active = selectedReason === reason;
                  return (
                    <PressableScale
                      key={reason}
                      scaleTo={MOTION.pressScale.default}
                      disabled={shiftClosed}
                      onPress={() => setSelectedReason(active ? '' : reason)}
                      style={[
                        styles.reasonChip,
                        {
                          backgroundColor: active
                            ? colors.onSurface
                            : colors.chipTranslucentBg,
                          borderColor: active ? colors.onSurface : bannerFg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.reasonText,
                          { color: active ? colors.surface : bannerFg },
                        ]}
                      >
                        {reason}
                      </Text>
                    </PressableScale>
                  );
                })}
              </View>
            ) : (
              <Text style={[styles.cuadreSub, { color: bannerFg }]}>
                El efectivo contado coincide exactamente con el esperado.
              </Text>
            )}
          </View>
        </View>

        <View
          style={[styles.footer, { borderTopColor: colors.outlineVariant }]}
        >
          <Button
            title="Exportar corte"
            icon="download"
            variant="secondary"
            onPress={() => showToast('Corte de caja exportado (vista demo).')}
            style={styles.exportBtn}
          />
          <Button
            title={
              shiftClosed
                ? 'Turno cerrado'
                : closeArmed
                  ? '¿Confirmar cierre?'
                  : 'Confirmar cierre'
            }
            icon={shiftClosed ? 'lock' : 'task-alt'}
            variant={closeArmed ? 'dangerSolid' : 'primary'}
            disabled={shiftClosed}
            onPress={handleCloseClick}
            style={styles.closeShiftBtn}
          />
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
  contentTablet: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  leftCol: {
    flex: 1.18,
  },
  rightCol: {
    flex: 1,
    minWidth: 330,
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
  segmented: {
    flexDirection: 'row',
    padding: 3,
    gap: 3,
    borderRadius: RADII.md,
  },
  segBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  countBody: {
    padding: 12,
  },
  denomGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  denomCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  denomHalf: {
    width: '48.8%',
  },
  denomInfo: {
    minWidth: 74,
  },
  denomLabel: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  denomSub: {
    fontFamily: FONTS.monoSemiBold,
    fontSize: 11,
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
  countTap: {
    minWidth: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countVal: {
    fontFamily: FONTS.monoBold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  directWrap: {
    gap: 12,
    paddingVertical: 8,
  },
  directHint: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  directCard: {
    minHeight: 68,
    borderRadius: RADII.lg,
    borderWidth: 2,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  directLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
  },
  directAmount: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 32,
    fontVariant: ['tabular-nums'],
  },
  totalBar: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  totalBarLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
  },
  totalBarAmount: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 26,
    fontVariant: ['tabular-nums'],
  },
  reconcileBody: {
    padding: 14,
    gap: 12,
  },
  closedBanner: {
    padding: 12,
    borderRadius: RADII.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  closedInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  closedTextWrap: {
    flex: 1,
  },
  closedTitle: {
    fontFamily: FONTS.headlineBold,
    fontSize: 14,
  },
  closedSub: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
  },
  breakdown: {
    gap: 6,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  lineText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13.5,
  },
  lineMono: {
    fontFamily: FONTS.monoSemiBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  expectedRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  expectedLabel: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 16,
  },
  expectedMono: {
    fontFamily: FONTS.monoBold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  batchList: {
    gap: 8,
  },
  batchRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  batchLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
  },
  batchAmount: {
    fontFamily: FONTS.monoSemiBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  batchToggle: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: RADII.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  batchToggleText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
  },
  cuadreBanner: {
    padding: 14,
    borderRadius: RADII.lg,
    gap: 8,
  },
  cuadreTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  cuadreTitle: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 15.5,
  },
  cuadreAmount: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  cuadreSub: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12.5,
  },
  reasonsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reasonChip: {
    minHeight: TOUCH_TARGETS.min,
    paddingHorizontal: 12,
    borderRadius: RADII.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderTopWidth: 1,
  },
  exportBtn: {
    flex: 1,
    minHeight: 48,
  },
  closeShiftBtn: {
    flex: 1.5,
    minHeight: 48,
  },
});
