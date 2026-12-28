import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, TYPOGRAPHY } from '../theme/tokens';
import { getPasswordChecks } from '../utils/authValidation';
import MotionSurface from './motion/MotionSurface';

export default function PasswordChecklist({ password, visible = true }) {
  const { colors, isDark } = useTheme();
  const checks = getPasswordChecks(password);
  const metColor = isDark ? colors.onSuccessContainer : colors.success;

  return (
    <MotionSurface visible={visible} variant="fadeSlideIn">
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.container,
          {
            borderColor: colors.outlineVariant,
            backgroundColor: isDark
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
          },
        ]}
      >
        <View style={styles.grid}>
          {checks.map((item) => (
            <View key={item.id} style={styles.item}>
              <MaterialIcons
                name={item.met ? 'check-circle' : 'radio-button-unchecked'}
                size={16}
                color={item.met ? metColor : colors.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.label,
                  { color: item.met ? metColor : colors.onSurfaceVariant },
                ]}
              >
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </MotionSurface>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
    columnGap: 10,
  },
  item: {
    width: '48%',
    minWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    flex: 1,
    ...TYPOGRAPHY.labelSm,
  },
});
