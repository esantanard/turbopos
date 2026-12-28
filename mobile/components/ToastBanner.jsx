import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePosStore } from '../store/usePosStore';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING, getElevationStyle } from '../theme/tokens';
import MotionSurface from './motion/MotionSurface';

export default function ToastBanner() {
  const toastMessage = usePosStore((s) => s.toastMessage);
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const lastMessageRef = useRef('');

  if (toastMessage) {
    lastMessageRef.current = toastMessage;
  }

  const displayMessage = toastMessage || lastMessageRef.current;

  return (
    <MotionSurface
      visible={Boolean(toastMessage)}
      variant="fadeSlideIn"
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
          getElevationStyle('toast', isDark),
          { backgroundColor: colors.inverseSurface },
        ]}
      >
        <MaterialIcons name="info" size={18} color={colors.inverseOnSurface} />
        <Text
          numberOfLines={2}
          style={[styles.text, { color: colors.inverseOnSurface }]}
        >
          {displayMessage}
        </Text>
      </View>
    </MotionSurface>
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
  },
  text: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13.5,
    lineHeight: 18,
    flexShrink: 1,
  },
});
