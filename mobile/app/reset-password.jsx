import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../components/Button';
import Input from '../components/Input';
import Logo from '../components/Logo';
import PasswordChecklist from '../components/PasswordChecklist';
import PulseCircle from '../components/motion/PulseCircle';
import ThemeToggle from '../components/ThemeToggle';
import {
  resetPasswordRequest,
  verifyRecoverTokenRequest,
} from '../services/auth.service';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING, TYPOGRAPHY } from '../theme/tokens';
import {
  validateConfirmPassword,
  validatePassword,
  validateResetPasswordForm,
} from '../utils/authValidation';

export default function ResetPasswordScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const cardPadding = width >= 480 ? SPACING.xl : SPACING.lg;
  const params = useLocalSearchParams();
  const token = typeof params.token === 'string' ? params.token.trim() : '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setFieldError = (field, message) => {
    setFieldErrors((prev) => {
      if (!message) {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      }
      if (prev[field] === message) return prev;
      return { ...prev, [field]: message };
    });
  };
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
    setTouched({ password: true, confirmPassword: true });

    const localErrors = validateResetPasswordForm({ password, confirmPassword });
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setFieldErrors({});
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
      <View style={[styles.topRight, { top: insets.top + SPACING.sm }]}>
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
                  padding: cardPadding,
                  backgroundColor: isDark
                    ? colors.surfaceContainerLow
                    : colors.surfaceContainerLowest,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              {tokenState.status === 'checking' && (
                <View style={styles.centerBox}>
                  <PulseCircle
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.secondaryContainer },
                    ]}
                  >
                    <MaterialIcons
                      name="lock-reset"
                      size={32}
                      color={colors.onSecondaryContainer}
                    />
                  </PulseCircle>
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
                        if (touched.password || fieldErrors.password) {
                          setFieldError('password', validatePassword(text));
                        }
                        if (
                          touched.confirmPassword ||
                          fieldErrors.confirmPassword ||
                          confirmPassword
                        ) {
                          setFieldError(
                            'confirmPassword',
                            validateConfirmPassword(confirmPassword, text),
                          );
                        }
                      }}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => {
                        setPasswordFocused(false);
                        setTouched((prev) => ({ ...prev, password: true }));
                        setFieldError('password', validatePassword(password));
                      }}
                      placeholder="Mínimo 8 caracteres"
                      icon="lock"
                      secureTextEntry
                      editable={!isSubmitting}
                      error={fieldErrors.password}
                    />

                    <PasswordChecklist
                      password={password}
                      visible={
                        passwordFocused || Boolean(password) || Boolean(touched.password)
                      }
                    />

                    <Input
                      label="Confirmar nueva contraseña"
                      value={confirmPassword}
                      onChangeText={(text) => {
                        setConfirmPassword(text);
                        setStatus(null);
                        if (touched.confirmPassword || fieldErrors.confirmPassword) {
                          setFieldError(
                            'confirmPassword',
                            validateConfirmPassword(text, password),
                          );
                        }
                      }}
                      onBlur={() => {
                        setTouched((prev) => ({ ...prev, confirmPassword: true }));
                        setFieldError(
                          'confirmPassword',
                          validateConfirmPassword(confirmPassword, password),
                        );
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
                    <Text
                      style={[
                        styles.footerLabel,
                        { color: colors.onSurfaceVariant },
                      ]}
                    >
                      ¿Recordaste tu contraseña?
                    </Text>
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
    maxWidth: 448,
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
    ...TYPOGRAPHY.headlineLg,
  },
  lead: {
    ...TYPOGRAPHY.bodyMd,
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
    ...TYPOGRAPHY.headlineLg,
    textAlign: 'center',
  },
  leadCenter: {
    ...TYPOGRAPHY.bodyMd,
    textAlign: 'center',
  },
  banner: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  bannerText: {
    ...TYPOGRAPHY.bodyMd,
  },
  footer: {
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerLabel: {
    ...TYPOGRAPHY.bodyMd,
  },
  linkText: {
    ...TYPOGRAPHY.labelLg,
  },
});
