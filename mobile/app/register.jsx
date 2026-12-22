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
import { registerRequest } from '../services/auth.service';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';
import { formatTaxId, MAX_TAX_ID_LENGTH } from '../utils/taxId';

export default function RegisterScreen() {
  const { colors, isDark } = useTheme();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    setStatus(null);
    setFieldErrors({});

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const localErrors = {};

    if (!trimmedName || trimmedName.length < 3) {
      localErrors.name = 'El nombre debe contener al menos 3 caracteres';
    }
    if (!trimmedEmail) {
      localErrors.email = 'El correo es requerido';
    }
    if (!password) {
      localErrors.password = 'La contraseña es requerida';
    }
    if (password !== confirmPassword) {
      localErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const trimmedCompanyName = companyName.trim();
      const trimmedTaxId = taxId.trim();
      await registerRequest({
        name: trimmedName,
        email: trimmedEmail,
        password,
        confirmPassword,
        ...(trimmedCompanyName ? { companyName: trimmedCompanyName } : {}),
        ...(trimmedTaxId ? { taxId: trimmedTaxId } : {}),
      });
      setRegisteredEmail(trimmedEmail);
    } catch (error) {
      if (error?.errors && typeof error.errors === 'object' && !Array.isArray(error.errors)) {
        setFieldErrors(error.errors);
        const firstNonField = Object.entries(error.errors).find(
          ([key]) =>
            !['name', 'email', 'password', 'confirmPassword', 'companyName', 'taxId'].includes(key),
        );
        if (firstNonField) {
          setStatus({ type: 'error', message: firstNonField[1] });
        }
      } else {
        setStatus({
          type: 'error',
          message: error.message || 'No se pudo completar el registro.',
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
              {registeredEmail ? (
                <View style={styles.successBox}>
                  <View
                    style={[
                      styles.successCircle,
                      { backgroundColor: colors.successContainer },
                    ]}
                  >
                    <MaterialIcons
                      name="mark-email-read"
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
                    Enviamos un enlace de confirmación a{' '}
                    <Text style={{ fontFamily: FONTS.bodySemiBold, color: colors.onSurface }}>
                      {registeredEmail}
                    </Text>
                    . Confirma tu cuenta antes de iniciar sesión.
                  </Text>
                  <Button
                    title="Ir a iniciar sesión"
                    icon="login"
                    onPress={() => router.replace('/login')}
                    fullWidth
                  />
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/verify',
                        params: { email: registeredEmail },
                      })
                    }
                    hitSlop={8}
                  >
                    <Text style={[styles.linkText, { color: colors.primary }]}>
                      ¿No llegó el correo? Reenviar enlace
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <View style={styles.headingGroup}>
                    <Text style={[styles.heading, { color: colors.onSurface }]}>
                      Crear cuenta
                    </Text>
                    <Text
                      style={[styles.lead, { color: colors.onSurfaceVariant }]}
                    >
                      Registra tu usuario para acceder al mostrador TurboPOS.
                    </Text>
                  </View>

                  <View style={styles.form}>
                    <Input
                      label="Nombre completo"
                      value={name}
                      onChangeText={(text) => {
                        setName(text);
                        if (status) setStatus(null);
                        clearFieldError('name');
                      }}
                      placeholder="Ej. Ana Martínez"
                      icon="person"
                      autoCapitalize="words"
                      editable={!isSubmitting}
                      error={fieldErrors.name}
                    />

                    <Input
                      label="Correo electrónico"
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        if (status) setStatus(null);
                        clearFieldError('email');
                      }}
                      placeholder="nombre@turbopos.mx"
                      icon="mail"
                      keyboardType="email-address"
                      autoComplete="email"
                      editable={!isSubmitting}
                      error={fieldErrors.email}
                    />

                    <Input
                      label="Contraseña"
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        if (status) setStatus(null);
                        clearFieldError('password');
                      }}
                      placeholder="Mínimo 8 caracteres"
                      icon="lock"
                      secureTextEntry
                      editable={!isSubmitting}
                      error={fieldErrors.password}
                      helperText="8+ caracteres con mayúscula, minúscula, número y símbolo."
                    />

                    <Input
                      label="Confirmar contraseña"
                      value={confirmPassword}
                      onChangeText={(text) => {
                        setConfirmPassword(text);
                        if (status) setStatus(null);
                        clearFieldError('confirmPassword');
                      }}
                      placeholder="Repite tu contraseña"
                      icon="lock-outline"
                      secureTextEntry
                      editable={!isSubmitting}
                      error={fieldErrors.confirmPassword}
                      returnKeyType="next"
                    />

                    <View
                      style={[
                        styles.optionalSection,
                        { borderTopColor: colors.outlineVariant },
                      ]}
                    >
                      <Input
                        label="Nombre de la empresa"
                        optional
                        value={companyName}
                        onChangeText={(text) => {
                          setCompanyName(text);
                          if (status) setStatus(null);
                          clearFieldError('companyName');
                        }}
                        placeholder="Ej. Colmado La Esquina SRL"
                        icon="business"
                        autoCapitalize="words"
                        maxLength={255}
                        editable={!isSubmitting}
                        error={fieldErrors.companyName}
                        returnKeyType="next"
                      />

                      <Input
                        label="RNC o cédula"
                        optional
                        value={taxId}
                        onChangeText={(text) => {
                          setTaxId(formatTaxId(text));
                          if (status) setStatus(null);
                          clearFieldError('taxId');
                        }}
                        placeholder="Ej. 131-12345-1 o 001-1234567-8"
                        icon="badge"
                        keyboardType="number-pad"
                        maxLength={MAX_TAX_ID_LENGTH}
                        editable={!isSubmitting}
                        error={fieldErrors.taxId}
                        returnKeyType="done"
                        onSubmitEditing={handleSubmit}
                      />
                    </View>

                    {status && (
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
                      title={isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
                      icon="person-add"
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
                      ¿Ya tienes cuenta?
                    </Text>
                    <Link href="/login" asChild>
                      <Pressable hitSlop={8}>
                        <Text style={[styles.linkText, { color: colors.primary }]}>
                          Iniciar sesión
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
  headingGroup: {
    gap: SPACING.xs,
  },
  heading: {
    fontFamily: FONTS.headlineBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.25,
  },
  lead: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  form: {
    gap: SPACING.md,
  },
  optionalSection: {
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    gap: SPACING.md,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerLabel: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
  },
  linkText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
  },
  successBox: {
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  successCircle: {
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
});
