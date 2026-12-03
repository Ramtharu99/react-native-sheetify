import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { BACKGROUND_BLEED } from '../constants/defaults';
import type { ContainerStyles } from '../utils/measurements';
import { clamp } from '../utils/snapPoints';

interface Props {
  children: ReactNode;
  styles: ContainerStyles;
  backgroundComponent: ReactElement | undefined;
  horizontalAlignment: 'left' | 'center' | 'right';
  position: SharedValue<number>;
  slideHeight: SharedValue<number>;
  /** Tallest the sheet can be. */
  limit: number;
  bottomOffset: number;
  /** Space around the sheet, which disappears close to its full height. */
  inset: number;
  topRadius: number;
  bottomRadius: number;
  accessibilityLabel: string | undefined;
  testID: string | undefined;
}

const ALIGNMENT = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
} as const;

/** Fractions of the full height between which an inset sheet gets attached. */
const DETACHED_AT = 0.75;
const ATTACHED_AT = 0.92;

/** Positions the sheet and draws its background. */
export function BottomSheetContainer({
  children,
  styles: container,
  backgroundComponent,
  horizontalAlignment,
  position,
  slideHeight,
  limit,
  bottomOffset,
  inset,
  topRadius,
  bottomRadius,
  accessibilityLabel,
  testID,
}: Props) {
  const isFloating = bottomOffset > 0 || inset > 0;

  /** 1 while the sheet is inset, 0 once it is attached to the edges. */
  const detached = useDerivedValue(() => {
    // Sliding in and out does not change the shape of the sheet.
    const height = Math.max(position.value, slideHeight.value);
    const fraction = limit > 0 ? height / limit : 0;
    return clamp((ATTACHED_AT - fraction) / (ATTACHED_AT - DETACHED_AT), 0, 1);
  });
  const edgeStyle = useAnimatedStyle(() => {
    const edge = inset * detached.value;
    return { paddingHorizontal: edge, paddingBottom: bottomOffset + edge };
  });
  const cornerStyle = useAnimatedStyle(() => {
    const radius = bottomRadius * detached.value;
    return { borderBottomLeftRadius: radius, borderBottomRightRadius: radius };
  });

  const frameStyle = useAnimatedStyle(() => {
    const lowest = slideHeight.value;
    const current = position.value;
    const progress = lowest > 0 ? clamp(current / lowest, 0, 1) : 0;
    const opacity = current > 0 ? 1 : 0;

    if (isFloating) {
      // The bottom edge is visible, so the sheet has to change height. Below
      // the lowest snap point it slides off the screen instead.
      return {
        opacity,
        height: Math.max(0, Math.max(current, lowest) - inset * detached.value),
        transform: [{ translateY: (1 - progress) * (lowest + bottomOffset) }],
      };
    }
    // The sheet is as tall as it can get and only moves, which needs no layout.
    return {
      opacity,
      height: limit,
      transform: [{ translateY: limit - current }],
    };
  });

  const { width, maxWidth } = container.frame;
  const sizeStyle: ViewStyle =
    width === undefined && maxWidth !== undefined
      ? { width: '100%' }
      : { alignSelf: width === undefined ? 'stretch' : undefined };

  // Set per corner, which would otherwise win from a custom `borderRadius`.
  const top = container.clip.borderRadius ?? topRadius;
  const bottom = container.clip.borderRadius ?? bottomRadius;
  const radiusStyle: ViewStyle = {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: isFloating ? bottom : 0,
    borderBottomRightRadius: isFloating ? bottom : 0,
    borderCurve: 'continuous',
  };
  // Animated styles win from the others, so leave custom corners alone.
  const animatesCorners =
    inset > 0 &&
    !Object.keys(container.clip).some(
      (key) => key === 'borderRadius' || key.startsWith('borderBottom')
    );

  const bleedStyle: StyleProp<ViewStyle> = !isFloating && {
    bottom: -BACKGROUND_BLEED,
  };

  return (
    <Animated.View
      style={[
        styles.alignment,
        { alignItems: ALIGNMENT[horizontalAlignment] },
        edgeStyle,
      ]}
      pointerEvents="box-none"
    >
      <Animated.View
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        style={[sizeStyle, container.frame, frameStyle]}
      >
        <Animated.View
          style={[
            styles.background,
            radiusStyle,
            container.background,
            bleedStyle,
            animatesCorners && cornerStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.clip,
            radiusStyle,
            container.clip,
            {
              paddingTop: container.paddingTop,
              paddingBottom: container.paddingBottom,
            },
            animatesCorners && cornerStyle,
          ]}
        >
          {backgroundComponent && (
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              {backgroundComponent}
            </View>
          )}
          {children}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  alignment: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
  },
  background: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
  },
  clip: {
    flex: 1,
    overflow: 'hidden',
  },
});
