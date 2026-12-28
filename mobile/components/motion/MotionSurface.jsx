import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { createTiming } from '../../theme/motion';
import { MOTION } from '../../theme/tokens';

function getAnimatedStyle(progress, variant) {
  if (variant === 'popIn') {
    return {
      opacity: progress,
      transform: [
        {
          scale: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [MOTION.enterOffset.popInitialScale, 1],
          }),
        },
      ],
    };
  }

  if (variant === 'slideLeft') {
    return {
      opacity: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0.7, 1],
      }),
      transform: [
        {
          translateX: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [MOTION.enterOffset.slideLeftX, 0],
          }),
        },
      ],
    };
  }

  if (variant === 'slideUp') {
    return {
      opacity: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0.85, 1],
      }),
      transform: [
        {
          translateY: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [MOTION.enterOffset.sheetSlideY, 0],
          }),
        },
      ],
    };
  }

  // Default: fadeSlideIn
  return {
    opacity: progress,
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [MOTION.enterOffset.fadeSlideY, 0],
        }),
      },
    ],
  };
}

export default function MotionSurface({
  visible = true,
  variant = 'fadeSlideIn',
  style,
  pointerEvents,
  children,
}) {
  const [rendered, setRendered] = useState(visible);
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const wasVisible = useRef(visible);

  useEffect(() => {
    let anim;
    if (visible && !wasVisible.current) {
      wasVisible.current = true;
      setRendered(true);
      progress.setValue(0);
      anim = createTiming(progress, 1, 'surfaceEnter');
      anim.start();
    } else if (!visible && wasVisible.current) {
      wasVisible.current = false;
      anim = createTiming(progress, 0, 'surfaceExit');
      anim.start(({ finished }) => {
        if (finished && !wasVisible.current) {
          setRendered(false);
        }
      });
    }

    return () => {
      anim?.stop();
    };
  }, [visible, progress]);

  if (!rendered) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents={pointerEvents}
      style={[style, getAnimatedStyle(progress, variant)]}
    >
      {children}
    </Animated.View>
  );
}
