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
import { Link, router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../components/Button';
import Input from '../components/Input';
import Logo from '../components/Logo';
import PasswordChecklist from '../components/PasswordChecklist';
import ThemeToggle from '../components/ThemeToggle';
import { registerRequest } from '../services/auth.service';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING, TYPOGRAPHY } from '../theme/tokens';
import {
  validateCompanyName,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
  validateRegisterForm,
  validateTaxId,
} from '../utils/authValidation';
import { formatTaxId, MAX_TAX_ID_LENGTH, normalizeTaxId } from '../utils/taxId';

export default function RegisterScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const cardPadding = width >= 480 ? SPACING.xl : SPACING.lg;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [status, setStatus] = useState(null);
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

    setStatus(null);
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
      companyName: true,
      taxId: true,
    });

    const localErrors = validateRegisterForm({
      name,
      email,
      password,
      confirmPassword,
      companyName,
      taxId,
    });
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const trimmedCompanyName = companyName.trim();
      const cleanedTaxId = normalizeTaxId(taxId);
      const data = await registerRequest({
        name: trimmedName,
        email: trimmedEmail,
        password,
        confirmPassword,
        ...(trimmedCompanyName ? { companyName: trimmedCompanyName } : {}),
        ...(cleanedTaxId ? { taxId: cleanedTaxId } : {}),
      });
      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setCompanyName('');
      setTaxId('');
      setTouched({});
      setPasswordFocused(false);
      setFieldErrors({});
      setStatus({
        type: 'success',
        email: trimmedEmail,
        message: data?.message
          ? `${data.message}. Revisa tu correo electrónico para confirmar tu cuenta.`
          : 'Cuenta creada correctamente. Revisa tu correo electrónico para confirmar tu cuenta.',
      });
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
                  Crear cuenta
                </Text>
                <Text style={[styles.lead, { color: colors.onSurfaceVariant }]}>
                  Registra un nuevo usuario para operar cobros y cortes en tienda.
                </Text>
              </View>

              <View style={styles.form}>
                <Input
                  label="Nombre completo"
                  value={name}
                  onChangeText={(text) => {
                    setName(text);
                    if (status) setStatus(null);
                    if (touched.name || fieldErrors.name) {
                      setFieldError('name', validateName(text));
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, name: true }));
                    setFieldError('name', validateName(name));
                  }}
                  placeholder="Ej. Sofía Hernández"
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
                    if (touched.email || fieldErrors.email) {
                      setFieldError('email', validateEmail(text));
                    }
                  }}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, email: true }));
                    setFieldError('email', validateEmail(email));
                  }}
                  placeholder="sofia.h@turbopos.mx"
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
                  visible={passwordFocused || Boolean(password) || Boolean(touched.password)}
                />

                <Input
                  label="Confirmar contraseña"
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    if (status) setStatus(null);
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
                  placeholder="Repite la contraseña"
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
                      if (touched.companyName || fieldErrors.companyName) {
                        setFieldError('companyName', validateCompanyName(text));
                      }
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, companyName: true }));
                      setFieldError('companyName', validateCompanyName(companyName));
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
                      const formatted = formatTaxId(text);
                      setTaxId(formatted);
                      if (status) setStatus(null);
                      if (touched.taxId || fieldErrors.taxId) {
                        setFieldError('taxId', validateTaxId(formatted));
                      }
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, taxId: true }));
                      setFieldError('taxId', validateTaxId(taxId));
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
                    {status.type === 'success' && (
                      <View style={styles.inlineLinkRow}>
                        <Text
                          style={[
                            styles.bannerText,
                            { color: colors.onSuccessContainer },
                          ]}
                        >
                          ¿No te llegó el correo?{' '}
                        </Text>
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: '/verify',
                              params: { email: status.email },
                            })
                          }
                          hitSlop={6}
                        >
                          <Text
                            style={[
                              styles.bannerLink,
                              { color: colors.onSuccessContainer },
                            ]}
                          >
                            Reenviar verificación
                          </Text>
                        </Pressable>
                      </View>
                    )}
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
                style={[styles.footer, { borderTopColor: colors.outlineVariant }]}
              >
                <Text
                  style={[styles.footerLabel, { color: colors.onSurfaceVariant }]}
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
  headingGroup: {
    gap: SPACING.xs,
  },
  heading: {
    ...TYPOGRAPHY.headlineLg,
  },
  lead: {
    ...TYPOGRAPHY.bodyMd,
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
    gap: 4,
  },
  bannerText: {
    ...TYPOGRAPHY.bodyMd,
  },
  inlineLinkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  bannerLink: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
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
    ...TYPOGRAPHY.bodyMd,
  },
  linkText: {
    ...TYPOGRAPHY.labelLg,
  },
});
