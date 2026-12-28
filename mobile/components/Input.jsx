import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, MOTION, RADII, SPACING, TOUCH_TARGETS, TYPOGRAPHY } from '../theme/tokens';
import MotionSurface from './motion/MotionSurface';
import PressableScale from './motion/PressableScale';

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
  onFocus,
  onBlur,
  style,
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const lastErrorRef = useRef('');

  const hasError = Boolean(error);
  if (hasError) {
    lastErrorRef.current = error;
  }
  const displayError = hasError ? error : lastErrorRef.current;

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
          secureTextEntry && styles.fieldWithToggle,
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
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, { color: colors.onSurface }]}
          accessibilityLabel={label || placeholder}
        />

        {secureTextEntry ? (
          <PressableScale
            onPress={() => setPasswordVisible((prev) => !prev)}
            scaleTo={MOTION.pressScale.key}
            accessibilityRole="button"
            accessibilityLabel={
              passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'
            }
            style={styles.toggleBtn}
          >
            <MaterialIcons
              name={passwordVisible ? 'visibility-off' : 'visibility'}
              size={20}
              color={colors.onSurfaceVariant}
            />
          </PressableScale>
        ) : null}
      </View>

      <MotionSurface visible={hasError} variant="fadeSlideIn">
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <MaterialIcons name="error" size={16} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>
            {displayError}
          </Text>
        </View>
      </MotionSurface>

      {!hasError && helperText ? (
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
    ...TYPOGRAPHY.labelLg,
  },
  optionalText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    lineHeight: 16,
  },
  field: {
    minHeight: TOUCH_TARGETS.min,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 12,
    gap: SPACING.sm,
  },
  fieldWithToggle: {
    paddingRight: 0,
  },
  input: {
    flex: 1,
    minHeight: TOUCH_TARGETS.min,
    ...TYPOGRAPHY.bodyMd,
    paddingVertical: 8,
  },
  toggleBtn: {
    width: TOUCH_TARGETS.min,
    height: TOUCH_TARGETS.min,
    borderRadius: RADII.md,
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
    ...TYPOGRAPHY.labelSm,
  },
  helperText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    lineHeight: 16,
  },
});
