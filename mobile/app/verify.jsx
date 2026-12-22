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
  resendVerificationRequest,
  verifyAccountRequest,
} from '../services/auth.service';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';

export default function VerifyScreen() {
  const { colors, isDark } = useTheme();
  const params = useLocalSearchParams();
  const token = typeof params.token === 'string' ? params.token.trim() : '';
  const initialEmail = typeof params.email === 'string' ? params.email.trim() : '';

  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState('');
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
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFieldError('El correo es requerido');
      return;
    }

    setFieldError('');
    setResendStatus(null);
    setIsResending(true);
    try {
      const data = await resendVerificationRequest({ email: trimmedEmail });
      setEmail('');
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
                        if (fieldError) setFieldError('');
                        if (resendStatus) setResendStatus(null);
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
              ) : verifyState.status === 'checking' ? (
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

                  <Link href="/login" asChild>
                    <Pressable hitSlop={8}>
                      <Text style={[styles.linkText, { color: colors.primary }]}>
                        Volver a iniciar sesión
                      </Text>
                    </Pressable>
                  </Link>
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
  fullWidth: { width: '100%' },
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
