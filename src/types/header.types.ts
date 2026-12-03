import type { ReactNode } from 'react';
import type { ColorValue, StyleProp, TextStyle, ViewStyle } from 'react-native';
import type { SheetSlot, SheetMethods } from './bottomSheet.types';

export interface SheetHeaderRenderProps extends SheetMethods {
  /** Closes the sheet and reports `closeButton` as the dismiss reason. */
  onClosePress: () => void;
}

/** Options for the built-in header. Use `headerComponent` to replace it. */
export interface SheetHeaderConfig {
  /**
   * Show or hide the header. By default it is shown as soon as it has
   * something to display (a title, subtitle, side component or close button).
   */
  visible?: boolean;
  title?: ReactNode;
  subtitle?: ReactNode;
  leftComponent?: ReactNode;
  /** Rendered before the close button when both are present. */
  rightComponent?: ReactNode;
  /** @default false */
  showCloseButton?: boolean;
  /** Replaces the default close button. */
  closeButtonComponent?: SheetSlot<SheetHeaderRenderProps>;
  /** @default 'Close' */
  closeButtonAccessibilityLabel?: string;
  /** Show the drag indicator. @default true */
  showHandle?: boolean;
  /** @default 'left', or 'center' with the iOS appearance */
  align?: 'left' | 'center';
  height?: number;
  backgroundColor?: ColorValue;
  /** Padding, margin, border, shadow, radius and anything else. */
  style?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  subtitleStyle?: StyleProp<TextStyle>;
}
