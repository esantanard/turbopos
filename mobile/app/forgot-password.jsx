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
import { Link } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../components/Button';
import Input from '../components/Input';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import { requestPasswordResetRequest } from '../services/auth.service';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING, TYPOGRAPHY } from '../theme/tokens';
import {
  validateEmail,
  validateForgotPasswordForm,
} from '../utils/authValidation';

export default function ForgotPasswordScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const cardPadding = width >= 480 ? SPACING.xl : SPACING.lg;

  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setTouched(true);
    setStatus(null);

    const validationErrors = validateForgotPasswordForm({ email });
    if (validationErrors.email) {
      setFieldError(validationErrors.email);
      return;
    }

    const trimmedEmail = email.trim();
    setFieldError('');
    setIsSubmitting(true);
    try {
      const data = await requestPasswordResetRequest({ email: trimmedEmail });
      setEmail('');
      setTouched(false);
      setStatus({
        type: 'success',
        message:
          data?.message ||
          'Si el correo existe en el sistema, recibirás un enlace para restablecer tu contraseña.',
      });
    } catch (error) {
      if (error?.errors?.email) {
        setFieldError(error.errors.email);
      } else {
        setStatus({
          type: 'error',
          message: error.message || 'Ocurrió un error al enviar el enlace de recuperación.',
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
                  Recuperar contraseña
                </Text>
                <Text style={[styles.lead, { color: colors.onSurfaceVariant }]}>
                  Ingresa tu correo electrónico y te enviaremos un enlace para
                  restablecer tu contraseña.
                </Text>
              </View>

              <View style={styles.form}>
                <Input
                  label="Correo electrónico"
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (status) setStatus(null);
                    if (touched || fieldError) {
                      setFieldError(validateEmail(text));
                    }
                  }}
                  onBlur={() => {
                    setTouched(true);
                    setFieldError(validateEmail(email));
                  }}
                  placeholder="nombre@turbopos.mx"
                  icon="mail"
                  keyboardType="email-address"
                  autoComplete="email"
                  editable={!isSubmitting}
                  error={fieldError}
                  returnKeyType="send"
                  onSubmitEditing={handleSubmit}
                />

                {status && (
                  <View
                    accessibilityLiveRegion="polite"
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
                  </View>
                )}

                <Button
                  title={
                    isSubmitting
                      ? 'Enviando enlace...'
                      : 'Enviar enlace de recuperación'
                  }
                  icon="send"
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
