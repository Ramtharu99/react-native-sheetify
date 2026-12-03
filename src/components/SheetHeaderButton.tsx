import { useContext, useRef } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SheetThemeContext } from '../hooks/useBottomSheet';
import { getTheme } from '../utils/appearance';
import { clamp } from '../utils/snapPoints';

export interface SheetHeaderButtonProps {
  /** An icon, or a text. */
  children?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  /** Style of the visible button. */
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

/** Quick to respond, with a wobble once it is let go. */
const PRESS_SPRING = { damping: 18, stiffness: 380, mass: 1 };
const RELEASE_SPRING = { damping: 11, stiffness: 260, mass: 1 };

/** How far the finger can pull on the button, in points. */
const MAX_PULL = 40;

/**
 * A button for the header, like the close button. With the appearance of iOS 26
 * it looks like glass, and swells and stretches along with the finger.
 */
export function SheetHeaderButton({
  children,
  onPress,
  disabled = false,
  style,
  accessibilityLabel,
  testID,
}: SheetHeaderButtonProps) {
  const theme = (useContext(SheetThemeContext) ?? getTheme()).headerButton;
  const { isGlass, size } = theme;

  const press = useSharedValue(0);
  const pullX = useSharedValue(0);
  const pullY = useSharedValue(0);
  const start = useRef({ x: 0, y: 0 });

  const handlePressIn = ({ nativeEvent }: GestureResponderEvent) => {
    start.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
    press.value = withSpring(1, PRESS_SPRING);
  };
  const handleMove = ({ nativeEvent }: GestureResponderEvent) => {
    const { x, y } = start.current;
    pullX.value = clamp(nativeEvent.pageX - x, -MAX_PULL, MAX_PULL);
    pullY.value = clamp(nativeEvent.pageY - y, -MAX_PULL, MAX_PULL);
  };
  const handlePressOut = () => {
    press.value = withSpring(0, RELEASE_SPRING);
    pullX.value = withSpring(0, RELEASE_SPRING);
    pullY.value = withSpring(0, RELEASE_SPRING);
  };

  const glassStyle = useAnimatedStyle(() => {
    const x = Math.abs(pullX.value) / MAX_PULL;
    const y = Math.abs(pullY.value) / MAX_PULL;
    const scale = 1 + 0.16 * press.value;
    return {
      transform: [
        { translateX: pullX.value * 0.15 },
        { translateY: pullY.value * 0.15 },
        // Stretches towards the finger, and gets thinner the other way.
        { scaleX: scale + 0.14 * x - 0.07 * y },
        { scaleY: scale + 0.14 * y - 0.07 * x },
      ],
    };
  });
  const glowStyle = useAnimatedStyle(() => ({
    opacity: clamp(press.value, 0, 1),
  }));

  const shape: ViewStyle = {
    minWidth: size,
    height: size,
    borderRadius: size / 2,
    paddingHorizontal: size / 5,
    backgroundColor: theme.backgroundColor,
  };
  const content =
    typeof children === 'string' ? (
      <Text
        numberOfLines={1}
        style={[styles.text, { color: theme.color, fontSize: theme.fontSize }]}
      >
        {children}
      </Text>
    ) : (
      children
    );

  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      onPressIn={isGlass ? handlePressIn : undefined}
      onTouchMove={isGlass && !disabled ? handleMove : undefined}
      onPressOut={isGlass ? handlePressOut : undefined}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        disabled && styles.disabled,
        pressed && !isGlass && styles.pressed,
      ]}
    >
      {isGlass ? (
        <Animated.View
          style={[styles.button, shape, styles.glass, style, glassStyle]}
        >
          <Animated.View
            style={[styles.glow, { borderRadius: size / 2 }, glowStyle]}
          />
          {content}
        </Animated.View>
      ) : (
        <View style={[styles.button, shape, style]}>{content}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '600' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.6 },
  // A dark rim, light caught by the top and bottom edge, and a soft shadow.
  glass: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.28)',
    boxShadow: [
      {
        inset: true,
        offsetX: 0,
        offsetY: 1.5,
        blurRadius: 1.5,
        color: 'rgba(255, 255, 255, 0.95)',
      },
      {
        inset: true,
        offsetX: 0,
        offsetY: -1.5,
        blurRadius: 1.5,
        color: 'rgba(255, 255, 255, 0.95)',
      },
      {
        inset: true,
        offsetX: 0,
        offsetY: 6,
        blurRadius: 10,
        color: 'rgba(0, 0, 0, 0.025)',
      },
      {
        offsetX: 0,
        offsetY: 5,
        blurRadius: 14,
        color: 'rgba(0, 0, 0, 0.07)',
      },
    ],
  },
  glow: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    boxShadow: [
      {
        offsetX: 0,
        offsetY: 8,
        blurRadius: 24,
        color: 'rgba(0, 0, 0, 0.14)',
      },
    ],
  },
});
