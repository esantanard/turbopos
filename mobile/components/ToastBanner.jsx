import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePosStore } from '../store/usePosStore';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';

export default function ToastBanner() {
  const toastMessage = usePosStore((s) => s.toastMessage);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  if (!toastMessage) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrapper,
        {
          bottom: Math.max(insets.bottom, 12) + 64,
        },
      ]}
    >
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.pill,
          { backgroundColor: colors.inverseSurface },
        ]}
      >
        <MaterialIcons name="info" size={18} color={colors.inverseOnSurface} />
        <Text
          numberOfLines={2}
          style={[styles.text, { color: colors.inverseOnSurface }]}
        >
          {toastMessage}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.full,
    maxWidth: 420,
    shadowColor: '#0F2638',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 8,
  },
  text: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13.5,
    lineHeight: 18,
    flexShrink: 1,
  },
});
