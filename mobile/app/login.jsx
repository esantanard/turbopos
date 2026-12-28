import { useState } from 'react';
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
import ThemeToggle from '../components/ThemeToggle';
import { useAuthStore } from '../store/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING, TYPOGRAPHY } from '../theme/tokens';
import {
  validateEmail,
  validateLoginForm,
  validatePassword,
} from '../utils/authValidation';

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const params = useLocalSearchParams();
  const login = useAuthStore((s) => s.login);
  const cardPadding = width >= 480 ? SPACING.xl : SPACING.lg;

  const isAccountVerified = params.verified === 'true';
  const isPasswordReset = params.reset === 'true';
  const noticeConfig = isAccountVerified
    ? {
        icon: 'verified',
        message:
          typeof params.message === 'string' && params.message
            ? params.message
            : '¡Cuenta confirmada! Tu correo electrónico ha sido verificado. Ya puedes iniciar sesión.',
      }
    : isPasswordReset
      ? {
          icon: 'check-circle',
          message:
            typeof params.message === 'string' && params.message
              ? params.message
              : '¡Contraseña restablecida! Ya puedes iniciar sesión con tu nueva contraseña.',
        }
      : null;

  const [showNotice, setShowNotice] = useState(Boolean(noticeConfig));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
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

  const handleSubmit = async () => {
    if (isSubmitting) return;

    setShowNotice(false);
    setStatus(null);
    setTouched({ email: true, password: true });

    const localErrors = validateLoginForm({ email, password });
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    const trimmedEmail = email.trim();
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      router.replace('/(tabs)');
    } catch (error) {
      if (error?.errors && typeof error.errors === 'object' && !Array.isArray(error.errors)) {
        const nextFieldErrors = {};
        if (typeof error.errors.email === 'string' && error.errors.email) {
          nextFieldErrors.email = error.errors.email;
        }
        if (typeof error.errors.password === 'string' && error.errors.password) {
          nextFieldErrors.password = error.errors.password;
        }
        setFieldErrors(nextFieldErrors);

        const otherMessages = Object.entries(error.errors)
          .filter(
            ([key, value]) =>
              key !== 'email' && key !== 'password' && typeof value === 'string' && value,
          )
          .map(([, value]) => value);

        if (otherMessages.length > 0 || Object.keys(nextFieldErrors).length === 0) {
          setStatus({
            type: 'error',
            message: otherMessages[0] || error.message || 'Ocurrió un error al iniciar sesión.',
            code: error?.code ?? null,
            ...(error?.code === 'EMAIL_NOT_VERIFIED' ? { email: trimmedEmail } : {}),
          });
        }
      } else {
        setStatus({
          type: 'error',
          message: error.message || 'Ocurrió un error al iniciar sesión.',
          code: error?.code ?? null,
          ...(error?.code === 'EMAIL_NOT_VERIFIED' ? { email: trimmedEmail } : {}),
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
              <View style={styles.headingGroup}>
                <Text style={[styles.heading, { color: colors.onSurface }]}>
                  Iniciar sesión
                </Text>
                <Text style={[styles.lead, { color: colors.onSurfaceVariant }]}>
                  Ingresa con tu cuenta de cajero o encargado para abrir turno en caja.
                </Text>
              </View>

              {showNotice && noticeConfig && (
                <View
                  style={[
                    styles.banner,
                    { backgroundColor: colors.successContainer },
                  ]}
                >
                  <MaterialIcons
                    name={noticeConfig.icon}
                    size={20}
                    color={colors.onSuccessContainer}
                  />
                  <Text
                    style={[
                      styles.bannerText,
                      { color: colors.onSuccessContainer },
                    ]}
                  >
                    {noticeConfig.message}
                  </Text>
                </View>
              )}

              <View style={styles.form}>
                <Input
                  label="Correo electrónico"
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (status) setStatus(null);
                    if (touched.email || fieldErrors.email) {
                      setFieldError('email', validateEmail(text));
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, email: true }));
                    setFieldError('email', validateEmail(email));
                  }}
                  placeholder="nombre@turbopos.mx"
                  icon="mail"
                  keyboardType="email-address"
                  autoComplete="email"
                  editable={!isSubmitting}
                  error={fieldErrors.email}
                  returnKeyType="next"
                />

                <Input
                  label="Contraseña"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (status) setStatus(null);
                    if (touched.password || fieldErrors.password) {
                      setFieldError('password', validatePassword(text));
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, password: true }));
                    setFieldError('password', validatePassword(password));
                  }}
                  placeholder="Ingresa tu contraseña"
                  icon="lock"
                  secureTextEntry
                  autoComplete="password"
                  editable={!isSubmitting}
                  error={fieldErrors.password}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                />

                <View style={styles.forgotRow}>
                  <Link href="/forgot-password" asChild>
                    <Pressable hitSlop={8}>
                      <Text style={[styles.linkText, { color: colors.primary }]}>
                        ¿Olvidaste tu contraseña?
                      </Text>
                    </Pressable>
                  </Link>
                </View>

                {status && (
                  <View
                    style={[
                      styles.banner,
                      {
                        backgroundColor:
                          status.type === 'error'
                            ? colors.errorContainer
                            : colors.successContainer,
                      },
                    ]}
                  >
                    <View style={styles.bannerCol}>
                      <Text
                        style={[
                          styles.bannerText,
                          {
                            color:
                              status.type === 'error'
                                ? colors.onErrorContainer
                                : colors.onSuccessContainer,
                          },
                        ]}
                      >
                        {status.message}
                      </Text>
                      {status.code === 'EMAIL_NOT_VERIFIED' && (
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: '/verify',
                              params: { email: status.email || email.trim() },
                            })
                          }
                          style={styles.inlineAction}
                        >
                          <Text
                            style={[
                              styles.inlineActionText,
                              { color: colors.onErrorContainer },
                            ]}
                          >
                            ¿No recibiste el correo? Reenviar verificación
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                )}

                <Button
                  title={isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
                  icon="login"
                  loading={isSubmitting}
                  onPress={handleSubmit}
                  fullWidth
                />
              </View>

              <View
                style={[styles.footer, { borderTopColor: colors.outlineVariant }]}
              >
                <Text
                  style={[styles.footerLabel, { color: colors.onSurfaceVariant }]}
                >
                  ¿Aún no tienes cuenta?
                </Text>
                <Link href="/register" asChild>
                  <Pressable hitSlop={8}>
                    <Text style={[styles.linkText, { color: colors.primary }]}>
                      Crear cuenta
                    </Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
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
  headingGroup: {
    gap: SPACING.xs,
  },
  heading: {
    ...TYPOGRAPHY.headlineLg,
  },
  lead: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  form: {
    gap: SPACING.md,
  },
  forgotRow: {
    alignItems: 'flex-end',
  },
  linkText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  bannerCol: {
    flex: 1,
    gap: 6,
  },
  bannerText: {
    flex: 1,
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  inlineAction: {
    paddingVertical: 2,
  },
  inlineActionText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13.5,
    textDecorationLine: 'underline',
  },
  footer: {
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerLabel: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
  },
});
