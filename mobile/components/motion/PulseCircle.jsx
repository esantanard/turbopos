import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { MOTION } from '../../theme/tokens';

export default function PulseCircle({ style, children }) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const half = Math.round(MOTION.duration.pulseCycle / 2);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.55,
          duration: half,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: half,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}
