import { useContext, useLayoutEffect, useState } from 'react';
import {
  initialWindowMetrics,
  SafeAreaInsetsContext,
} from 'react-native-safe-area-context';
import type { EdgeInsets } from 'react-native-safe-area-context';
import type { SmartBottomSheetProps } from '../types/bottomSheet.types';

/**
 * Insets to respect. Works without a SafeAreaProvider, but then is static.
 * Call `onInsetsChange` with the insets of the place the sheet is rendered in.
 */
export function useSafeArea(
  safeArea: SmartBottomSheetProps['safeArea'] = true
) {
  const outer =
    useContext(SafeAreaInsetsContext) ?? initialWindowMetrics?.insets;
  const [inner, onInsetsChange] = useState<EdgeInsets | null>(null);
  const insets = inner ?? outer;
  const { top = true, bottom = true } =
    typeof safeArea === 'object'
      ? safeArea
      : { top: safeArea, bottom: safeArea };
  return {
    top: top ? (insets?.top ?? 0) : 0,
    bottom: bottom ? (insets?.bottom ?? 0) : 0,
    onInsetsChange,
  };
}

/** Reports the insets inside the modal, which the sheet itself is outside of. */
export function InsetsReporter({
  onChange,
}: {
  onChange: (insets: EdgeInsets | null) => void;
}) {
  const insets = useContext(SafeAreaInsetsContext);
  useLayoutEffect(() => onChange(insets), [insets, onChange]);
  return null;
}
