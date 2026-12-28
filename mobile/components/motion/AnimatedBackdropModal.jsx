import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet } from 'react-native';
import { createTiming } from '../../theme/motion';
import { useTheme } from '../../theme/ThemeProvider';
import { MOTION } from '../../theme/tokens';

function getContentTransform(progress, variant) {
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

  // Default: popIn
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

export default function AnimatedBackdropModal({
  visible,
  onRequestClose,
  variant = 'popIn',
  containerStyle,
  contentStyle,
  children,
}) {
  const { colors } = useTheme();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const wasVisible = useRef(visible);

  useEffect(() => {
    let anim;
    if (visible && !wasVisible.current) {
      wasVisible.current = true;
      setMounted(true);
      progress.setValue(0);
      anim = createTiming(progress, 1, 'surfaceEnter');
      anim.start();
    } else if (!visible && wasVisible.current) {
      wasVisible.current = false;
      anim = createTiming(progress, 0, 'surfaceExit');
      anim.start(({ finished }) => {
        if (finished && !wasVisible.current) {
          setMounted(false);
        }
      });
    }

    return () => {
      anim?.stop();
    };
  }, [visible, progress]);

  if (!mounted) {
    return null;
  }

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <Animated.View
        style={[
          styles.backdrop,
          { backgroundColor: colors.scrim, opacity: progress },
          containerStyle,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onRequestClose}
          accessibilityLabel="Cerrar diálogo"
        />
        <Animated.View style={[contentStyle, getContentTransform(progress, variant)]}>
          {children}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
