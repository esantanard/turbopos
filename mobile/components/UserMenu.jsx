import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuthStore } from '../store/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';
import Button from './Button';

function getInitials(name) {
  if (!name || typeof name !== 'string') return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function UserMenu({ shiftClosed = false, registerLabel = 'Caja 01' }) {
  const { colors, isDark } = useTheme();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);

  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const initials = getInitials(user?.name);
  const roleLabel = user?.role || 'Cajero de mostrador';

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setOpen(false);
      router.replace('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={user?.name ? `Sesión de ${user.name}` : 'Menú de usuario'}
        style={({ pressed }) => [
          styles.avatarBtn,
          {
            backgroundColor: colors.secondaryContainer,
            borderColor: pressed ? colors.primary : colors.outlineVariant,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          },
        ]}
      >
        {initials ? (
          <Text
            style={[
              styles.initials,
              { color: isDark ? colors.onSecondaryContainer : colors.onSurface },
            ]}
          >
            {initials}
          </Text>
        ) : (
          <MaterialIcons
            name="account-circle"
            size={22}
            color={isDark ? colors.onSecondaryContainer : colors.onSurface}
          />
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={[styles.backdrop, { backgroundColor: colors.scrim }]}
          onPress={() => setOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.card,
              {
                backgroundColor: isDark
                  ? colors.surfaceContainerLow
                  : colors.surfaceContainerLowest,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            {/* Header */}
            <View
              style={[styles.header, { borderBottomColor: colors.outlineVariant }]}
            >
              <View
                style={[
                  styles.avatarLg,
                  { backgroundColor: colors.secondaryContainer },
                ]}
              >
                {initials ? (
                  <Text
                    style={[
                      styles.initialsLg,
                      { color: isDark ? colors.onSecondaryContainer : colors.onSurface },
                    ]}
                  >
                    {initials}
                  </Text>
                ) : (
                  <MaterialIcons
                    name="person"
                    size={22}
                    color={isDark ? colors.onSecondaryContainer : colors.onSurface}
                  />
                )}
              </View>
              <View style={styles.identity}>
                <Text
                  numberOfLines={1}
                  style={[styles.name, { color: colors.onSurface }]}
                >
                  {user?.name || 'Cajero activo'}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.email, { color: colors.onSurfaceVariant }]}
                >
                  {user?.email || 'Sin correo registrado'}
                </Text>
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Cerrar menú de usuario"
                style={styles.closeBtn}
              >
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            {/* Session details */}
            <View
              style={[styles.details, { borderBottomColor: colors.outlineVariant }]}
            >
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.onSurfaceVariant }]}>
                  Caja y turno
                </Text>
                <View style={styles.statusInline}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: shiftClosed ? colors.warning : colors.success },
                    ]}
                  />
                  <Text style={[styles.detailValue, { color: colors.onSurface }]}>
                    {registerLabel} · {shiftClosed ? 'Turno cerrado' : 'Turno abierto'}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.onSurfaceVariant }]}>
                  Rol
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    styles.capitalize,
                    { color: colors.onSurface },
                  ]}
                >
                  {roleLabel}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.onSurfaceVariant }]}>
                  Sesión
                </Text>
                <Text style={[styles.detailValue, { color: colors.onSurface }]}>
                  {isAuthenticated ? 'Autenticada' : 'Sin sesión'}
                </Text>
              </View>
            </View>

            {/* Logout */}
            <View style={styles.footer}>
              <Button
                title={loggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
                icon="logout"
                variant="danger"
                loading={loggingOut}
                disabled={!isAuthenticated}
                onPress={handleLogout}
                fullWidth
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 13,
    letterSpacing: -0.2,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: RADII.lg,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0F2638',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  avatarLg: {
    width: 44,
    height: 44,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsLg: {
    fontFamily: FONTS.headlineExtraBold,
    fontSize: 14,
  },
  identity: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: FONTS.headlineBold,
    fontSize: 15,
    lineHeight: 20,
  },
  email: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12.5,
    lineHeight: 16,
    marginTop: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: 1,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailLabel: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12.5,
  },
  detailValue: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  capitalize: {
    textTransform: 'capitalize',
  },
  statusInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: RADII.full,
  },
  footer: {
    padding: SPACING.sm,
  },
});
