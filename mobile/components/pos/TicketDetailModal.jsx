import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { formatCurrency } from '../../data/posCatalog';
import { useTheme } from '../../theme/ThemeProvider';
import {
  FONTS,
  MOTION,
  RADII,
  SPACING,
  TOUCH_TARGETS,
  getElevationStyle,
} from '../../theme/tokens';
import Button from '../Button';
import AnimatedBackdropModal from '../motion/AnimatedBackdropModal';
import PressableScale from '../motion/PressableScale';

export default function TicketDetailModal({ ticket, onReprint, onVoid, onClose }) {
  const { width } = useWindowDimensions();
  const isTablet = width >= 840;
  const { colors, isDark } = useTheme();
  const [voidArmed, setVoidArmed] = useState(false);
  const timerRef = useRef(null);
  const lastTicketRef = useRef(null);

  if (ticket) {
    lastTicketRef.current = ticket;
  }
  const activeTicket = ticket || lastTicketRef.current;

  useEffect(() => {
    setVoidArmed(false);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [ticket?.folio]);

  const isVoided = activeTicket?.status === 'Anulado';
  const subtotal = (activeTicket?.total || 0) / 1.16;
  const tax = (activeTicket?.total || 0) - subtotal;

  const handleVoidClick = () => {
    if (!activeTicket || isVoided) return;
    if (!voidArmed) {
      setVoidArmed(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(
        () => setVoidArmed(false),
        MOTION.duration.twoTapArm,
      );
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    setVoidArmed(false);
    onVoid(activeTicket.folio);
  };

  return (
    <AnimatedBackdropModal
      visible={Boolean(ticket)}
      variant={isTablet ? 'slideLeft' : 'slideUp'}
      onRequestClose={onClose}
      containerStyle={isTablet ? styles.backdropDrawer : styles.backdropSheet}
      contentStyle={[
        isTablet ? styles.drawer : styles.sheet,
        getElevationStyle('overlay', isDark),
        {
          backgroundColor: isDark
            ? colors.surfaceContainerLow
            : colors.surfaceContainerLowest,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      {activeTicket && (
        <>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.outlineVariant }]}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.onSurface }]}>
                Ticket {activeTicket.folio}
              </Text>
              <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
                {activeTicket.time} · {activeTicket.method} · {activeTicket.status}
              </Text>
            </View>
            <PressableScale
              scaleTo={MOTION.pressScale.default}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar detalle de ticket"
              style={[
                styles.closeBtn,
                {
                  borderColor: colors.outlineVariant,
                  backgroundColor: isDark
                    ? colors.surfaceContainerLow
                    : colors.surfaceContainerLowest,
                },
              ]}
            >
              <MaterialIcons name="close" size={20} color={colors.onSurface} />
            </PressableScale>
          </View>

          {/* Items & Breakdown */}
          <ScrollView
            style={isTablet ? styles.bodyDrawer : styles.bodySheet}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.itemsList}>
              {activeTicket.items.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.itemRow,
                    {
                      backgroundColor: isDark
                        ? colors.surfaceContainer
                        : colors.surfaceContainerLow,
                    },
                  ]}
                >
                  <View style={styles.itemInfo}>
                    <Text
                      numberOfLines={1}
                      style={[styles.itemTitle, { color: colors.onSurface }]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[styles.itemMeta, { color: colors.onSurfaceVariant }]}
                    >
                      {item.qty} × {formatCurrency(item.price)}
                    </Text>
                  </View>
                  <Text style={[styles.itemTotal, { color: colors.onSurface }]}>
                    {formatCurrency(item.qty * item.price)}
                  </Text>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.breakdown,
                { borderTopColor: colors.outlineVariant },
              ]}
            >
              <View style={styles.summaryRow}>
                <Text
                  style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}
                >
                  Subtotal
                </Text>
                <Text
                  style={[styles.summaryMono, { color: colors.onSurfaceVariant }]}
                >
                  {formatCurrency(subtotal)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text
                  style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}
                >
                  IVA (16%)
                </Text>
                <Text
                  style={[styles.summaryMono, { color: colors.onSurfaceVariant }]}
                >
                  {formatCurrency(tax)}
                </Text>
              </View>
              <View
                style={[
                  styles.totalRow,
                  { borderTopColor: colors.outlineVariant },
                ]}
              >
                <Text style={[styles.totalLabel, { color: colors.onSurface }]}>
                  Total
                </Text>
                <Text style={[styles.totalValue, { color: colors.onSurface }]}>
                  {formatCurrency(activeTicket.total)}
                </Text>
              </View>
              {activeTicket.method === 'Efectivo' && (
                <>
                  <View style={styles.summaryRow}>
                    <Text
                      style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}
                    >
                      Recibido
                    </Text>
                    <Text
                      style={[styles.summaryMono, { color: colors.onSurfaceVariant }]}
                    >
                      {formatCurrency(activeTicket.cashReceived)}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text
                      style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}
                    >
                      Cambio entregado
                    </Text>
                    <Text
                      style={[styles.summaryMono, { color: colors.onSurfaceVariant }]}
                    >
                      {formatCurrency(activeTicket.change)}
                    </Text>
                  </View>
                </>
              )}
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={[styles.footer, { borderTopColor: colors.outlineVariant }]}>
            <Button
              title="Reimprimir"
              icon="print"
              variant="secondary"
              onPress={() => onReprint(activeTicket.folio)}
              style={styles.footerBtn}
            />
            <Button
              title={
                isVoided
                  ? 'Anulado'
                  : voidArmed
                    ? '¿Confirmar?'
                    : 'Anular ticket'
              }
              icon="cancel"
              variant={voidArmed ? 'dangerArmed' : 'danger'}
              disabled={isVoided}
              onPress={handleVoidClick}
              style={styles.footerBtn}
            />
          </View>
        </>
      )}
    </AnimatedBackdropModal>
  );
}

const styles = StyleSheet.create({
  backdropSheet: {
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropDrawer: {
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '85%',
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  drawer: {
    width: 390,
    maxWidth: '90%',
    height: '100%',
    borderLeftWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 16,
  },
  subtitle: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: TOUCH_TARGETS.min,
    height: TOUCH_TARGETS.min,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodySheet: {
    flexGrow: 0,
  },
  bodyDrawer: {
    flex: 1,
  },
  bodyContent: {
    padding: SPACING.md,
    gap: 12,
  },
  itemsList: {
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: RADII.md,
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
  },
  itemTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13.5,
  },
  itemMeta: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  itemTotal: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  breakdown: {
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13.5,
  },
  summaryMono: {
    fontFamily: FONTS.monoSemiBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 16,
  },
  totalValue: {
    fontFamily: FONTS.monoBold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderTopWidth: 1,
  },
  footerBtn: {
    flex: 1,
    minHeight: TOUCH_TARGETS.buttonAction,
  },
});
