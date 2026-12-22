import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { formatCurrency } from '../../data/posCatalog';
import { useTheme } from '../../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../../theme/tokens';
import Button from '../Button';

export default function TicketDetailModal({ ticket, onReprint, onVoid, onClose }) {
  const { colors, isDark } = useTheme();
  const [voidArmed, setVoidArmed] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    setVoidArmed(false);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [ticket?.folio]);

  if (!ticket) return null;

  const isVoided = ticket.status === 'Anulado';
  const subtotal = ticket.total / 1.16;
  const tax = ticket.total - subtotal;

  const handleVoidClick = () => {
    if (isVoided) return;
    if (!voidArmed) {
      setVoidArmed(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setVoidArmed(false), 3500);
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    setVoidArmed(false);
    onVoid(ticket.folio);
  };

  return (
    <Modal
      visible={Boolean(ticket)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.scrim }]}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            {
              backgroundColor: isDark
                ? colors.surfaceContainerLow
                : colors.surfaceContainerLowest,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.outlineVariant }]}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.onSurface }]}>
                Ticket {ticket.folio}
              </Text>
              <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
                {ticket.time} · {ticket.method} · {ticket.status}
              </Text>
            </View>
            <Pressable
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
            </Pressable>
          </View>

          {/* Items & Breakdown */}
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.itemsList}>
              {ticket.items.map((item) => (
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
                  {formatCurrency(ticket.total)}
                </Text>
              </View>
              {ticket.method === 'Efectivo' && (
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
                      {formatCurrency(ticket.cashReceived)}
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
                      {formatCurrency(ticket.change)}
                    </Text>
                  </View>
                </>
              )}
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View
            style={[styles.footer, { borderTopColor: colors.outlineVariant }]}
          >
            <Button
              title="Reimprimir"
              icon="print"
              variant="secondary"
              onPress={() => onReprint(ticket.folio)}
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
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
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
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexGrow: 0,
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
    minHeight: 48,
  },
});
