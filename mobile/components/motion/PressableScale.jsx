import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { createTiming } from '../../theme/motion';
import { MOTION } from '../../theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function PressableScale({
  children,
  onPress,
  onPressIn,
  onPressOut,
  disabled = false,
  scaleTo = MOTION.pressScale.default,
  haptic = false,
  style,
  ...rest
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    if (disabled) {
      scale.setValue(1);
      setIsPressed(false);
    }
  }, [disabled, scale]);

  const animateTo = (toValue) => {
    createTiming(scale, toValue, 'stateChange').start();
  };

  const handlePressIn = (event) => {
    if (!disabled) {
      setIsPressed(true);
      animateTo(scaleTo);
    }
    onPressIn?.(event);
  };

  const handlePressOut = (event) => {
    setIsPressed(false);
    animateTo(1);
    onPressOut?.(event);
  };

  const handlePress = (event) => {
    if (disabled) return;
    if (haptic && Platform.OS !== 'web') {
      if (haptic === 'selection') {
        Haptics.selectionAsync().catch(() => {});
      } else if (haptic === 'success') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    }
    onPress?.(event);
  };

  const resolvedStyle =
    typeof style === 'function' ? style({ pressed: isPressed }) : style;
  const resolvedChildren =
    typeof children === 'function' ? children({ pressed: isPressed }) : children;

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[resolvedStyle, { transform: [{ scale }] }]}
    >
      {resolvedChildren}
    </AnimatedPressable>
  );
}
