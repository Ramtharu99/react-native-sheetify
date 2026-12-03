import { useContext } from 'react';
import {
  initialWindowMetrics,
  SafeAreaInsetsContext,
} from 'react-native-safe-area-context';
import type { SmartBottomSheetProps } from '../types/bottomSheet.types';

/** Insets to respect. Works without a SafeAreaProvider, but then is static. */
export function useSafeArea(
  safeArea: SmartBottomSheetProps['safeArea'] = true
) {
  const insets =
    useContext(SafeAreaInsetsContext) ?? initialWindowMetrics?.insets;
  const { top = true, bottom = true } =
    typeof safeArea === 'object'
      ? safeArea
      : { top: safeArea, bottom: safeArea };
  return {
    top: top ? (insets?.top ?? 0) : 0,
    bottom: bottom ? (insets?.bottom ?? 0) : 0,
  };
}
