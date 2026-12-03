import type { ReactElement, ReactNode, Ref } from 'react';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';
import type { EasingFunction, SharedValue } from 'react-native-reanimated';
import type { SheetHeaderConfig, SheetHeaderRenderProps } from './header.types';

/** Points, or a percentage of the space the sheet is rendered in. */
export type SheetSize = number | `${number}%`;

/** A resting height. `'content'` follows the measured height of the content. */
export type SnapPoint = SheetSize | 'content';

/** An element, or a function that receives `P` and returns one. */
export type SheetSlot<P> = ReactElement | ((props: P) => ReactNode);

export type DismissReason =
  'swipe' | 'backdrop' | 'backButton' | 'closeButton' | 'accessibility';

export interface SheetMethods {
  /** Opens the sheet, at `initialSnapPoint` unless an index is given. */
  open: (index?: number) => void;
  close: () => void;
  /** Moves to the tallest snap point. */
  expand: () => void;
  /** Moves to the shortest snap point. Does not close the sheet. */
  collapse: () => void;
  snapToIndex: (index: number) => void;
  /** Moves to any height, even one that is not a snap point. */
  snapToPosition: (position: SheetSize) => void;
}

export interface SmartBottomSheetRef extends SheetMethods {
  /** Index of the snap point the sheet last settled on, `-1` when closed. */
  getCurrentIndex: () => number;
  /** Current height of the sheet in points, also while it is moving. */
  getCurrentPosition: () => number;
  /** `true` from the moment the sheet starts opening until it starts closing. */
  isOpen: () => boolean;
}

export interface SheetAnimatedState {
  /** Fractional index: `0.5` is halfway between points 0 and 1, `-1` closed. */
  animatedIndex: SharedValue<number>;
  /** Height of the sheet in points, without the keyboard offset. */
  animatedPosition: SharedValue<number>;
}

export interface SheetContextValue extends SheetMethods, SheetAnimatedState {}

export interface SheetBackdropRenderProps extends SheetContextValue {
  /** Closes the sheet and reports `backdrop` as the dismiss reason. */
  onPress: () => void;
}

export interface SheetBackdropConfig {
  /** @default '#000000' */
  color?: ColorValue;
  /** Opacity once the lowest snap point is reached. @default 0.5 */
  opacity?: number;
  /**
   * Rendered behind the color and faded with it. Pass the blur view of your
   * choice, e.g. `<BlurView intensity={30} style={StyleSheet.absoluteFill} />`.
   */
  blurComponent?: ReactElement;
  style?: StyleProp<ViewStyle>;
  /** @default 'Close bottom sheet' */
  accessibilityLabel?: string;
}

export interface SheetSpringConfig {
  /** @default 38 */
  damping?: number;
  /** @default 320 */
  stiffness?: number;
  /** @default 1 */
  mass?: number;
  /** Prevents the sheet from bouncing past its target. @default false */
  overshootClamping?: boolean;
}

export interface SheetTimingConfig {
  /** Milliseconds. @default 280 */
  duration?: number;
  /** Must be a worklet, such as the ones from Reanimated's `Easing`. */
  easing?: EasingFunction;
}

export interface SheetGestureConfig {
  /** How far the sheet moves per point dragged. @default 1 */
  sensitivity?: number;
  /** Distance in points before a touch becomes a drag. @default 8 */
  activationDistance?: number;
  /**
   * Fraction of the lowest snap point the sheet has to be dragged down by to
   * close on release. @default 0.4
   */
  closeThreshold?: number;
  /** Speed in points per second that counts as a flick. @default 600 */
  velocityThreshold?: number;
  /** Let the sheet stretch slightly past its limits. @default true */
  enableOverDrag?: boolean;
}

export type SheetKeyboardBehavior = 'interactive' | 'extend' | 'none';

export interface SmartBottomSheetProps {
  ref?: Ref<SmartBottomSheetRef>;
  children?: ReactNode;

  /** Registers the sheet with `sheetManager` under this name. */
  name?: string;
  /**
   * `true`: covers the screen, with a backdrop. `false`: a persistent sheet
   * that leaves the screen behind it interactive. @default true
   */
  modal?: boolean;
  /** Controls the sheet declaratively. Set it to `false` in `onClose`. */
  visible?: boolean;
  /** Open on mount. @default true for persistent sheets, false for modals */
  defaultOpen?: boolean;
  /** Animate when opening on mount. @default true */
  animateOnMount?: boolean;

  /**
   * Resting heights. Indexes used throughout the API refer to this array.
   * Without it the sheet takes the height of its content.
   */
  snapPoints?: readonly SnapPoint[];
  /** @default 0 */
  initialSnapPoint?: number;
  /**
   * Adds the content height as the last snap point.
   * @default true when `snapPoints` is not set
   */
  enableDynamicSizing?: boolean;

  /** Options for the built-in header. */
  header?: SheetHeaderConfig;
  /** Replaces the built-in header. */
  headerComponent?: SheetSlot<SheetHeaderRenderProps>;
  /** Replaces the drag indicator. */
  handleComponent?: SheetSlot<SheetContextValue>;
  /** Style of the default drag indicator. */
  handleStyle?: StyleProp<ViewStyle>;

  /** @default true for modal sheets */
  enableBackdrop?: boolean;
  backdrop?: SheetBackdropConfig;
  /** Replaces the backdrop. */
  backdropComponent?: SheetSlot<SheetBackdropRenderProps>;
  /** @default true */
  closeOnBackdropPress?: boolean;
  /** Close when swiping down on the backdrop. @default false */
  closeOnBackdropSwipe?: boolean;

  /**
   * Style of the sheet: background, border, radius, shadow, padding, margin,
   * width, minHeight and maxHeight.
   */
  containerStyle?: StyleProp<ViewStyle>;
  /** Style of the view that wraps the children. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Rendered behind the header and content, e.g. a gradient or blur view. */
  backgroundComponent?: ReactElement;
  /** Position of a sheet that is narrower than the screen. @default 'center' */
  horizontalAlignment?: 'left' | 'center' | 'right';
  /** Space below the sheet. Anything above 0 makes it float. @default 0 */
  bottomOffset?: number;
  /** Keep clear of the status bar and home indicator. @default true */
  safeArea?: boolean | { top?: boolean; bottom?: boolean };
  /** Base z-index. Sheets opened later are always stacked higher. @default 1000 */
  zIndex?: number;

  /** @default true for modal sheets */
  enablePanDownToClose?: boolean;
  /** Drag with the handle. @default true */
  enableHandlePanning?: boolean;
  /** Drag with the header. @default true */
  enableHeaderPanning?: boolean;
  /** Drag with the content. @default true */
  enableContentPanning?: boolean;
  gesture?: SheetGestureConfig;

  /** @default 'spring' */
  animationType?: 'spring' | 'timing';
  springConfig?: SheetSpringConfig;
  timingConfig?: SheetTimingConfig;
  /** `'system'` follows the accessibility setting. @default 'system' */
  reduceMotion?: 'system' | 'always' | 'never';

  /**
   * `interactive` lifts the sheet with the keyboard, `extend` moves it to its
   * tallest snap point, `none` ignores the keyboard. @default 'interactive'
   */
  keyboardBehavior?: SheetKeyboardBehavior;
  /** Dismiss the keyboard when a drag starts. @default true */
  dismissKeyboardOnDrag?: boolean;

  /** Close with the Android back button. Modal sheets only. @default true */
  closeOnBackPress?: boolean;
  /** Called when a drag is released towards another snap point. */
  onHapticFeedback?: () => void;

  /** Called once the sheet has finished opening. */
  onOpen?: () => void;
  /** Called once the sheet has finished closing, whatever the cause. */
  onClose?: () => void;
  /** Called when the sheet settles on another index. `-1` is closed. */
  onChange?: (index: number) => void;
  /** Called when the sheet starts moving to another index. */
  onAnimate?: (fromIndex: number, toIndex: number) => void;
  /** Called right before `onClose` when the user closed the sheet. */
  onDismiss?: (reason: DismissReason) => void;

  accessibilityLabel?: string;
  testID?: string;
}
