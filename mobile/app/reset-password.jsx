import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '../components/Button';
import Input from '../components/Input';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import {
  resetPasswordRequest,
  verifyRecoverTokenRequest,
} from '../services/auth.service';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';

export default function ResetPasswordScreen() {
  const { colors, isDark } = useTheme();
  const params = useLocalSearchParams();
  const token = typeof params.token === 'string' ? params.token.trim() : '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tokenState, setTokenState] = useState(
    token
      ? { status: 'checking', error: '' }
      : {
          status: 'invalid',
          error: 'No se detectó un token de recuperación en el enlace.',
        },
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    setTokenState({ status: 'checking', error: '' });

    verifyRecoverTokenRequest(token)
      .then(() => {
        if (!active) return;
        setTokenState({ status: 'valid', error: '' });
      })
      .catch((error) => {
        if (!active) return;
        setTokenState({
          status: 'invalid',
          error:
            error.message || 'El enlace de recuperación es inválido o ha expirado.',
        });
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setStatus(null);
    setFieldErrors({});

    const localErrors = {};
    if (!password || password.length < 8) {
      localErrors.password = 'La contraseña debe tener al menos 8 caracteres.';
    }
    if (password !== confirmPassword) {
      localErrors.confirmPassword = 'Las contraseñas no coinciden.';
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await resetPasswordRequest({
        token,
        password,
        confirmPassword,
      });
      router.replace({
        pathname: '/login',
        params: {
          reset: 'true',
          message:
            data?.message ||
            'Tu contraseña ha sido restablecida correctamente. Ya puedes iniciar sesión.',
        },
      });
    } catch (error) {
      if (error?.errors && typeof error.errors === 'object') {
        setFieldErrors(error.errors);
      } else {
        setStatus({
          type: 'error',
          message: error.message || 'No se pudo restablecer la contraseña.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.surface }]}>
      <View style={styles.topRight}>
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <Logo />

            <View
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
              {tokenState.status === 'checking' && (
                <View style={styles.centerBox}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.secondaryContainer },
                    ]}
                  >
                    <ActivityIndicator size="small" color={colors.primary} />
                  </View>
                  <Text style={[styles.headingCenter, { color: colors.onSurface }]}>
                    Verificando enlace...
                  </Text>
                  <Text
                    style={[styles.leadCenter, { color: colors.onSurfaceVariant }]}
                  >
                    Estamos validando tu enlace de recuperación, un momento por favor.
                  </Text>
                </View>
              )}

              {tokenState.status === 'invalid' && (
                <View style={styles.centerBox}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.errorContainer },
                    ]}
                  >
                    <MaterialIcons
                      name="error"
                      size={32}
                      color={colors.onErrorContainer}
                    />
                  </View>
                  <Text style={[styles.headingCenter, { color: colors.onSurface }]}>
                    Enlace no válido
                  </Text>
                  <Text
                    style={[styles.leadCenter, { color: colors.onSurfaceVariant }]}
                  >
                    {tokenState.error}
                  </Text>
                  <Button
                    title="Solicitar nuevo enlace"
                    icon="send"
                    onPress={() => router.replace('/forgot-password')}
                    fullWidth
                  />
                  <Link href="/login" asChild>
                    <Pressable hitSlop={8}>
                      <Text style={[styles.linkText, { color: colors.primary }]}>
                        Volver a iniciar sesión
                      </Text>
                    </Pressable>
                  </Link>
                </View>
              )}

              {tokenState.status === 'valid' && (
                <>
                  <View style={styles.headingGroup}>
                    <Text style={[styles.heading, { color: colors.onSurface }]}>
                      Restablecer contraseña
                    </Text>
                    <Text
                      style={[styles.lead, { color: colors.onSurfaceVariant }]}
                    >
                      Crea una nueva contraseña segura para recuperar el acceso a tu
                      cuenta.
                    </Text>
                  </View>

                  <View style={styles.form}>
                    <Input
                      label="Nueva contraseña"
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        setStatus(null);
                        setFieldErrors((prev) => ({ ...prev, password: '' }));
                      }}
                      placeholder="Mínimo 8 caracteres"
                      icon="lock"
                      secureTextEntry
                      editable={!isSubmitting}
                      error={fieldErrors.password}
                      helperText="8+ caracteres con mayúscula, minúscula, número y símbolo."
                    />

                    <Input
                      label="Confirmar nueva contraseña"
                      value={confirmPassword}
                      onChangeText={(text) => {
                        setConfirmPassword(text);
                        setStatus(null);
                        setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                      }}
                      placeholder="Repite la nueva contraseña"
                      icon="lock-outline"
                      secureTextEntry
                      editable={!isSubmitting}
                      error={fieldErrors.confirmPassword}
                      returnKeyType="done"
                      onSubmitEditing={handleSubmit}
                    />

                    {status?.type === 'error' && (
                      <View
                        style={[
                          styles.banner,
                          { backgroundColor: colors.errorContainer },
                        ]}
                      >
                        <Text
                          style={[
                            styles.bannerText,
                            { color: colors.onErrorContainer },
                          ]}
                        >
                          {status.message}
                        </Text>
                      </View>
                    )}

                    <Button
                      title={
                        isSubmitting
                          ? 'Restableciendo...'
                          : 'Restablecer contraseña'
                      }
                      icon="lock-reset"
                      loading={isSubmitting}
                      onPress={handleSubmit}
                      fullWidth
                    />
                  </View>

                  <View
                    style={[
                      styles.footer,
                      { borderTopColor: colors.outlineVariant },
                    ]}
                  >
                    <Link href="/login" asChild>
                      <Pressable hitSlop={8}>
                        <Text style={[styles.linkText, { color: colors.primary }]}>
                          Volver a iniciar sesión
                        </Text>
                      </Pressable>
                    </Link>
                  </View>
                </>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  topRight: {
    position: 'absolute',
    top: 52,
    right: SPACING.pageMargin,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.pageMargin,
    paddingTop: 72,
  },
  container: {
    width: '100%',
    maxWidth: 440,
    gap: SPACING.lg,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    borderWidth: 1,
    gap: SPACING.lg,
  },
  headingGroup: { gap: SPACING.xs },
  heading: {
    fontFamily: FONTS.headlineBold,
    fontSize: 26,
    lineHeight: 32,
  },
  lead: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  form: { gap: SPACING.md },
  centerBox: {
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingCenter: {
    fontFamily: FONTS.headlineBold,
    fontSize: 24,
    textAlign: 'center',
  },
  leadCenter: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  banner: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  bannerText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  linkText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
  },
});
