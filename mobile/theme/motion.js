import { Animated, Easing } from 'react-native';
import { MOTION } from './tokens';

export const MOTION_EASING = {
  stateChange: Easing.bezier(...MOTION.easing.stateChange),
  surfaceEnter: Easing.bezier(...MOTION.easing.surfaceEnter),
  surfaceExit: Easing.bezier(...MOTION.easing.surfaceExit),
};

export function createTiming(value, toValue, preset = 'surfaceEnter', overrides = {}) {
  const duration =
    preset === 'stateChange'
      ? MOTION.duration.stateChange
      : preset === 'surfaceExit'
        ? MOTION.duration.surfaceExit
        : MOTION.duration.surfaceEnter;

  const easing =
    preset === 'stateChange'
      ? MOTION_EASING.stateChange
      : preset === 'surfaceExit'
        ? MOTION_EASING.surfaceExit
        : MOTION_EASING.surfaceEnter;

  return Animated.timing(value, {
    toValue,
    duration,
    easing,
    useNativeDriver: true,
    ...overrides,
  });
}
