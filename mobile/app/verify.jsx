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
import PulseCircle from '../components/motion/PulseCircle';
import ThemeToggle from '../components/ThemeToggle';
import {
  resendVerificationRequest,
  verifyAccountRequest,
} from '../services/auth.service';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING, TYPOGRAPHY } from '../theme/tokens';
import {
  validateEmail,
  validateVerifyEmailForm,
} from '../utils/authValidation';

export default function VerifyScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const cardPadding = width >= 480 ? SPACING.xl : SPACING.lg;
  const params = useLocalSearchParams();
  const token = typeof params.token === 'string' ? params.token.trim() : '';
  const initialEmail = typeof params.email === 'string' ? params.email.trim() : '';

  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState('');
  const [touched, setTouched] = useState(false);
  const [verifyState, setVerifyState] = useState(
    token ? { status: 'checking', message: '' } : { status: 'idle', message: '' },
  );
  const [resendStatus, setResendStatus] = useState(null);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setVerifyState({ status: 'checking', message: '' });

    verifyAccountRequest(token)
      .then((data) => {
        if (!active) return;
        router.replace({
          pathname: '/login',
          params: {
            verified: 'true',
            message:
              data?.message ||
              '¡Cuenta confirmada! Tu correo electrónico ha sido verificado. Ya puedes iniciar sesión.',
          },
        });
      })
      .catch((error) => {
        if (!active) return;
        setVerifyState({
          status: 'error',
          message:
            error.message || 'El enlace de verificación es inválido o ha expirado.',
        });
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleResendByToken = async () => {
    if (!token || isResending) return;
    setResendStatus(null);
    setIsResending(true);
    try {
      const data = await resendVerificationRequest({ token });
      setResendStatus({
        type: 'success',
        message: data?.message
          ? `${data.message}. Revisa tu correo electrónico para confirmar tu cuenta.`
          : 'Si el correo existe en el sistema, recibirás un enlace para verificar tu cuenta.',
      });
    } catch (error) {
      setResendStatus({
        type: 'error',
        message: error.message || 'No se pudo reenviar el correo de verificación.',
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleResendByEmail = async () => {
    if (isResending) return;
    setTouched(true);
    setResendStatus(null);

    const validationErrors = validateVerifyEmailForm({ email });
    if (validationErrors.email) {
      setFieldError(validationErrors.email);
      return;
    }

    const trimmedEmail = email.trim();
    setFieldError('');
    setIsResending(true);
    try {
      const data = await resendVerificationRequest({ email: trimmedEmail });
      setEmail('');
      setTouched(false);
      setResendStatus({
        type: 'success',
        message: data?.message
          ? `${data.message}. Revisa tu correo electrónico para confirmar tu cuenta.`
          : 'Si el correo existe en el sistema, recibirás un enlace para verificar tu cuenta.',
      });
    } catch (error) {
      if (error?.errors?.email) {
        setFieldError(error.errors.email);
      } else {
        setResendStatus({
          type: 'error',
          message: error.message || 'No se pudo reenviar el correo de verificación.',
        });
      }
    } finally {
      setIsResending(false);
    }
  };

  const showEmailForm = !token && resendStatus?.type !== 'success';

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
              {resendStatus?.type === 'success' ? (
                <View style={styles.centerBox}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.successContainer },
                    ]}
                  >
                    <MaterialIcons
                      name="mark-email-unread"
                      size={32}
                      color={colors.onSuccessContainer}
                    />
                  </View>
                  <Text style={[styles.headingCenter, { color: colors.onSurface }]}>
                    Correo reenviado
                  </Text>
                  <Text
                    style={[styles.leadCenter, { color: colors.onSurfaceVariant }]}
                  >
                    {resendStatus.message}
                  </Text>
                  <Button
                    title="Ir a iniciar sesión"
                    icon="login"
                    onPress={() => router.replace('/login')}
                    fullWidth
                  />
                </View>
              ) : showEmailForm ? (
                <>
                  <View style={styles.headingGroup}>
                    <Text style={[styles.heading, { color: colors.onSurface }]}>
                      Reenviar verificación
                    </Text>
                    <Text
                      style={[styles.lead, { color: colors.onSurfaceVariant }]}
                    >
                      Ingresa tu correo electrónico y te enviaremos un nuevo enlace
                      para verificar tu cuenta.
                    </Text>
                  </View>

                  <View style={styles.form}>
                    <Input
                      label="Correo electrónico"
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        if (resendStatus) setResendStatus(null);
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
                      editable={!isResending}
                      error={fieldError}
                      returnKeyType="send"
                      onSubmitEditing={handleResendByEmail}
                    />

                    {resendStatus?.type === 'error' && (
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
                          {resendStatus.message}
                        </Text>
                      </View>
                    )}

                    <Button
                      title={
                        isResending
                          ? 'Enviando enlace...'
                          : 'Reenviar enlace de verificación'
                      }
                      icon="send"
                      loading={isResending}
                      onPress={handleResendByEmail}
                      fullWidth
                    />
                  </View>

                  <View
                    style={[
                      styles.footer,
                      styles.fullWidth,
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
                    <Text
                      style={[
                        styles.footerDot,
                        { color: colors.outlineVariant },
                      ]}
                    >
                      ·
                    </Text>
                    <Link href="/register" asChild>
                      <Pressable hitSlop={8}>
                        <Text style={[styles.linkText, { color: colors.primary }]}>
                          Crear una cuenta nueva
                        </Text>
                      </Pressable>
                    </Link>
                  </View>
                </>
              ) : verifyState.status === 'checking' ? (
                <View style={styles.centerBox}>
                  <PulseCircle
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.secondaryContainer },
                    ]}
                  >
                    <MaterialIcons
                      name="mark-email-read"
                      size={32}
                      color={colors.onSecondaryContainer}
                    />
                  </PulseCircle>
                  <Text style={[styles.headingCenter, { color: colors.onSurface }]}>
                    Verificando tu cuenta...
                  </Text>
                  <Text
                    style={[styles.leadCenter, { color: colors.onSurfaceVariant }]}
                  >
                    Estamos confirmando tu correo electrónico, un momento por favor.
                  </Text>
                </View>
              ) : (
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
                    {verifyState.message}
                  </Text>

                  {resendStatus?.type === 'error' && (
                    <View
                      style={[
                        styles.banner,
                        styles.fullWidth,
                        { backgroundColor: colors.errorContainer },
                      ]}
                    >
                      <Text
                        style={[
                          styles.bannerText,
                          { color: colors.onErrorContainer },
                        ]}
                      >
                        {resendStatus.message}
                      </Text>
                    </View>
                  )}

                  <Button
                    title={
                      isResending
                        ? 'Reenviando...'
                        : 'Reenviar enlace de verificación'
                    }
                    icon="send"
                    loading={isResending}
                    onPress={handleResendByToken}
                    fullWidth
                  />

                  <Pressable
                    onPress={() => router.replace('/verify')}
                    hitSlop={8}
                  >
                    <Text style={[styles.linkText, { color: colors.primary }]}>
                      Reenviar con tu correo
                    </Text>
                  </Pressable>

                  <View
                    style={[
                      styles.footer,
                      styles.fullWidth,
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
                    <Text
                      style={[
                        styles.footerDot,
                        { color: colors.outlineVariant },
                      ]}
                    >
                      ·
                    </Text>
                    <Link href="/register" asChild>
                      <Pressable hitSlop={8}>
                        <Text style={[styles.linkText, { color: colors.primary }]}>
                          Crear una cuenta nueva
                        </Text>
                      </Pressable>
                    </Link>
                  </View>
                </View>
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
  fullWidth: { width: '100%' },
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
    gap: 8,
  },
  footerDot: {
    fontSize: 16,
    lineHeight: 18,
  },
  linkText: {
    ...TYPOGRAPHY.labelLg,
  },
});
