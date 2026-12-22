import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import PosHeader from '../../components/PosHeader';
import ToastBanner from '../../components/ToastBanner';
import TactileNumpad from '../../components/pos/TactileNumpad';
import TicketDetailModal from '../../components/pos/TicketDetailModal';
import { useAuthStore } from '../../store/useAuthStore';
import { usePosStore } from '../../store/usePosStore';
import { useTheme } from '../../theme/ThemeProvider';
import { FONTS } from '../../theme/tokens';

export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const cart = usePosStore((s) => s.cart);
  const history = usePosStore((s) => s.history);
  const selectedTicketFolio = usePosStore((s) => s.selectedTicketFolio);
  const numpadContext = usePosStore((s) => s.numpadContext);

  const applyNumpad = usePosStore((s) => s.applyNumpad);
  const closeNumpad = usePosStore((s) => s.closeNumpad);
  const selectTicket = usePosStore((s) => s.selectTicket);
  const voidTicket = usePosStore((s) => s.voidTicket);
  const showToast = usePosStore((s) => s.showToast);

  const cartPieces = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart],
  );

  const selectedTicket = useMemo(
    () => history.find((t) => t.folio === selectedTicketFolio) || null,
    [history, selectedTicketFolio],
  );

  if (!isHydrated) {
    return null;
  }

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <PosHeader />

      <View style={styles.content}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.onSurfaceVariant,
            tabBarStyle: {
              backgroundColor: isDark
                ? colors.surfaceContainerLow
                : colors.surfaceContainerLowest,
              borderTopColor: colors.outlineVariant,
              borderTopWidth: 1,
              height: 62,
              paddingBottom: 6,
              paddingTop: 6,
            },
            tabBarLabelStyle: {
              fontFamily: FONTS.bodySemiBold,
              fontSize: 11.5,
            },
            tabBarBadgeStyle: {
              backgroundColor: colors.primary,
              color: colors.onPrimary,
              fontFamily: FONTS.monoBold,
              fontSize: 10.5,
            },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Cobro',
              tabBarIcon: ({ color, size }) => (
                <MaterialIcons name="point-of-sale" size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="ticket"
            options={{
              title: 'Ticket',
              tabBarBadge: cartPieces > 0 ? cartPieces : undefined,
              tabBarIcon: ({ color, size }) => (
                <MaterialIcons name="receipt-long" size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="resumen"
            options={{
              title: 'Resumen',
              tabBarIcon: ({ color, size }) => (
                <MaterialIcons name="bar-chart" size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="cierre"
            options={{
              title: 'Cierre',
              tabBarIcon: ({ color, size }) => (
                <MaterialIcons name="lock-clock" size={size} color={color} />
              ),
            }}
          />
        </Tabs>
      </View>

      <TactileNumpad
        context={numpadContext}
        onApply={applyNumpad}
        onClose={closeNumpad}
      />

      <TicketDetailModal
        ticket={selectedTicket}
        onReprint={(folio) => showToast(`Reimprimiendo ${folio}...`)}
        onVoid={voidTicket}
        onClose={() => selectTicket(null)}
      />

      <ToastBanner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flex: 1,
    minHeight: 0,
  },
});
