import { useEffect } from 'react';
import type { RefObject } from 'react';
import { Keyboard, Platform, TextInput } from 'react-native';
import type { HostInstance, KeyboardEvent } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { DEFAULT_KEYBOARD_DURATION } from '../constants/defaults';
import { useEvent } from './useEvent';

export interface SheetKeyboard {
  /** Part of the sheet that is covered by the keyboard, animated. */
  height: SharedValue<number>;
  /** Same, but changes at once, for layout. */
  targetHeight: SharedValue<number>;
}

interface Options {
  enabled: boolean;
  modal: boolean;
  bottomOffset: number;
  containerRef: RefObject<HostInstance | null>;
  onShow: () => void;
  onHide: () => void;
}

/** Whether the focused input is inside the sheet. */
function ownsFocus(container: HostInstance | null, modal: boolean): boolean {
  const input = TextInput.State.currentlyFocusedInput();
  if (container && input && typeof container.contains === 'function') {
    return container.contains(input);
  }
  // Unknown. Inputs behind a modal sheet can not be focused by the user.
  return modal;
}

export function useSheetKeyboard({
  enabled,
  modal,
  bottomOffset,
  containerRef,
  onShow,
  onHide,
}: Options): SheetKeyboard {
  const height = useSharedValue(0);
  const targetHeight = useSharedValue(0);

  const setHeight = useEvent((next: number, duration: number) => {
    if (targetHeight.value === next) {
      return;
    }
    const wasOpen = targetHeight.value > 0;
    targetHeight.value = next;
    height.value = withTiming(next, {
      duration: duration || DEFAULT_KEYBOARD_DURATION,
    });
    if (next > 0 && !wasOpen) {
      onShow();
    } else if (next === 0) {
      onHide();
    }
  });

  const handleShow = useEvent((event: KeyboardEvent) => {
    const container = containerRef.current;
    const keyboard = event.endCoordinates;
    if (!container || !ownsFocus(container, modal) || keyboard.height <= 0) {
      return;
    }
    // Measured rather than assumed: the window may already have been resized
    // for the keyboard, and the sheet may not reach the bottom of the screen.
    container.measureInWindow((_x, y, _width, containerHeight) => {
      const covered = y + containerHeight - keyboard.screenY - bottomOffset;
      setHeight(Math.max(0, covered), event.duration);
    });
  });

  const handleHide = useEvent((event: KeyboardEvent) => {
    setHeight(0, event.duration);
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const isIOS = Platform.OS === 'ios';
    const subscriptions = [
      Keyboard.addListener(
        isIOS ? 'keyboardWillShow' : 'keyboardDidShow',
        handleShow
      ),
      Keyboard.addListener(
        isIOS ? 'keyboardWillHide' : 'keyboardDidHide',
        handleHide
      ),
    ];
    if (isIOS) {
      // On iOS the keyboard can be announced before the focus has moved.
      subscriptions.push(Keyboard.addListener('keyboardDidShow', handleShow));
    }
    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
      height.value = 0;
      targetHeight.value = 0;
    };
  }, [enabled, handleShow, handleHide, height, targetHeight]);

  return { height, targetHeight };
}
