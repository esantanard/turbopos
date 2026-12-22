import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '../components/Button';
import Input from '../components/Input';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import { requestPasswordResetRequest } from '../services/auth.service';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';

export default function ForgotPasswordScreen() {
  const { colors, isDark } = useTheme();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [status, setStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFieldError('El correo es requerido');
      return;
    }

    setFieldError('');
    setStatus(null);
    setIsSubmitting(true);
    try {
      const data = await requestPasswordResetRequest({ email: trimmedEmail });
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
          message: error.message || 'No se pudo enviar el enlace de recuperación.',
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
              {status?.type === 'success' ? (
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
                    Revisa tu correo
                  </Text>
                  <Text
                    style={[styles.leadCenter, { color: colors.onSurfaceVariant }]}
                  >
                    {status.message}
                  </Text>
                  <Button
                    title="Volver a iniciar sesión"
                    icon="login"
                    onPress={() => router.replace('/login')}
                    fullWidth
                  />
                </View>
              ) : (
                <>
                  <View style={styles.headingGroup}>
                    <Text style={[styles.heading, { color: colors.onSurface }]}>
                      Recuperar acceso
                    </Text>
                    <Text
                      style={[styles.lead, { color: colors.onSurfaceVariant }]}
                    >
                      Ingresa tu correo electrónico y te enviaremos un enlace para
                      crear una nueva contraseña.
                    </Text>
                  </View>

                  <View style={styles.form}>
                    <Input
                      label="Correo electrónico"
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        if (fieldError) setFieldError('');
                        if (status) setStatus(null);
                      }}
                      placeholder="nombre@turbopos.mx"
                      icon="mail"
                      keyboardType="email-address"
                      editable={!isSubmitting}
                      error={fieldError}
                      returnKeyType="send"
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
