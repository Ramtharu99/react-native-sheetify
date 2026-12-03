import { createContext, useContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import type { SheetContextValue } from '../types/bottomSheet.types';
import type { SheetPanGesture } from './useSheetGestures';

export const SheetContext = createContext<SheetContextValue | null>(null);

/** Controls the sheet this component is rendered in. */
export function useBottomSheet(): SheetContextValue {
  const context = useContext(SheetContext);
  if (!context) {
    throw new Error(
      '[react-native-sheetify] useBottomSheet must be used inside a SmartBottomSheet.'
    );
  }
  return context;
}

export interface SheetScrollContextValue {
  /** The drag gesture of the content, which scrollables have to wait for. */
  contentGesture: SheetPanGesture;
  /** Whether the current touch started on a scrollable. */
  isTouchingScrollable: SharedValue<boolean>;
  /** Offset of the scrollable that is being touched. */
  activeScrollOffset: SharedValue<number>;
  /** Notifies when a focused input may have to be scrolled into view. */
  subscribeToInputFocus: (listener: () => void) => () => void;
}

export const SheetScrollContext = createContext<SheetScrollContextValue | null>(
  null
);
