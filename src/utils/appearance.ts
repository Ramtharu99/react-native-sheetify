import { Platform } from 'react-native';
import type { BottomSheetProps } from '../types/bottomSheet.types';

/** Defaults for everything a sheet looks and moves like. */
export interface SheetTheme {
  /** Space around a sheet that is not close to its full height. */
  inset: number;
  topRadius: number;
  /** Only visible when there is space around the sheet. */
  bottomRadius: number;
  backdropOpacity: number;
  spring: { damping: number; stiffness: number };
  handle: {
    width: number;
    height: number;
    paddingVertical: number;
    color: string;
  };
  header: {
    align: 'left' | 'center';
    titleSize: number;
    subtitleSize: number;
  };
  headerButton: {
    /** Looks like glass, and moves along with the finger. */
    isGlass: boolean;
    size: number;
    fontSize: number;
    color: string;
    backgroundColor: string;
    /** Length of the lines of the close icon. */
    closeIconSize: number;
  };
}

const CLASSIC: SheetTheme = {
  inset: 0,
  topRadius: 20,
  bottomRadius: 20,
  backdropOpacity: 0.5,
  spring: { damping: 38, stiffness: 320 },
  handle: { width: 36, height: 5, paddingVertical: 10, color: '#C7C7CC' },
  header: { align: 'left', titleSize: 18, subtitleSize: 14 },
  headerButton: {
    isGlass: false,
    size: 30,
    fontSize: 14,
    color: '#5A5A5F',
    backgroundColor: '#EEEEF0',
    closeIconSize: 13,
  },
};

/** The system sheet up to iOS 18. */
const IOS: SheetTheme = {
  ...CLASSIC,
  topRadius: 10,
  bottomRadius: 10,
  backdropOpacity: 0.2,
  spring: { damping: 41, stiffness: 425 },
  handle: { ...CLASSIC.handle, paddingVertical: 6 },
  header: { align: 'center', titleSize: 17, subtitleSize: 13 },
};

/** The system sheet from iOS 26, measured next to the real one. */
const IOS_26: SheetTheme = {
  ...IOS,
  inset: 8,
  topRadius: 38,
  bottomRadius: 54,
  handle: {
    width: 58,
    height: 4,
    paddingVertical: 6,
    color: 'rgba(60, 60, 67, 0.3)',
  },
  headerButton: {
    isGlass: true,
    size: 44,
    fontSize: 17,
    color: '#1C1C1E',
    backgroundColor: 'rgba(250, 250, 251, 0.8)',
    closeIconSize: 22,
  },
};

export function getTheme(
  appearance: BottomSheetProps['appearance'] = 'system'
): SheetTheme {
  if (appearance === 'classic' || Platform.OS !== 'ios') {
    return CLASSIC;
  }
  return parseInt(String(Platform.Version), 10) >= 26 ? IOS_26 : IOS;
}
