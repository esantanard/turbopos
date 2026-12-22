import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';

export default function Input({
  label,
  optional = false,
  value,
  onChangeText,
  placeholder,
  icon,
  error,
  helperText,
  secureTextEntry = false,
  autoCapitalize = 'none',
  autoComplete,
  keyboardType = 'default',
  maxLength,
  editable = true,
  returnKeyType,
  onSubmitEditing,
  style,
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const hasError = Boolean(error);
  const borderColor = hasError
    ? colors.error
    : focused
      ? colors.primary
      : colors.outlineVariant;

  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        optional ? (
          <View style={styles.labelRow}>
            <Text style={[styles.label, { color: colors.onSurface }]}>{label}</Text>
            <Text style={[styles.optionalText, { color: colors.onSurfaceVariant }]}>
              Opcional
            </Text>
          </View>
        ) : (
          <Text style={[styles.label, { color: colors.onSurface }]}>{label}</Text>
        )
      ) : null}

      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surfaceContainerLowest,
            borderColor,
            borderWidth: focused || hasError ? 1.5 : 1,
            opacity: editable ? 1 : 0.65,
          },
        ]}
      >
        {icon ? (
          <MaterialIcons
            name={icon}
            size={20}
            color={hasError ? colors.error : focused ? colors.primary : colors.outline}
          />
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.outline}
          secureTextEntry={secureTextEntry && !passwordVisible}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          keyboardType={keyboardType}
          maxLength={maxLength}
          editable={editable}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, { color: colors.onSurface }]}
          accessibilityLabel={label || placeholder}
        />

        {secureTextEntry ? (
          <Pressable
            onPress={() => setPasswordVisible((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={
              passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'
            }
            hitSlop={6}
            style={styles.toggleBtn}
          >
            <MaterialIcons
              name={passwordVisible ? 'visibility-off' : 'visibility'}
              size={20}
              color={colors.onSurfaceVariant}
            />
          </Pressable>
        ) : null}
      </View>

      {hasError ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <MaterialIcons name="error" size={16} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        </View>
      ) : helperText ? (
        <Text style={[styles.helperText, { color: colors.onSurfaceVariant }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: SPACING.xs,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  label: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  optionalText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    lineHeight: 16,
  },
  field: {
    minHeight: 46,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 8,
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    minHeight: 44,
    fontFamily: FONTS.bodyRegular,
    fontSize: 15,
    paddingVertical: 8,
  },
  toggleBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.xs,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    lineHeight: 16,
  },
  helperText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    lineHeight: 16,
  },
});
