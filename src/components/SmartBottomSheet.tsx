import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';
import type { HostInstance, LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { DEFAULT_Z_INDEX } from '../constants/defaults';
import { SheetContext, SheetScrollContext } from '../hooks/useBottomSheet';
import type { SheetScrollContextValue } from '../hooks/useBottomSheet';
import { useEvent } from '../hooks/useEvent';
import { useSafeArea } from '../hooks/useSafeArea';
import { useSheetController } from '../hooks/useSheetController';
import { useSheetGestures } from '../hooks/useSheetGestures';
import { useSheetKeyboard } from '../hooks/useSheetKeyboard';
import type {
  SheetBackdropRenderProps,
  SheetContextValue,
  SmartBottomSheetProps,
} from '../types/bottomSheet.types';
import type { SheetHeaderRenderProps } from '../types/header.types';
import { getAnimationConfig } from '../utils/animations';
import {
  resolveOptionalSize,
  splitContainerStyle,
} from '../utils/measurements';
import { sheetStack } from '../utils/sheetStack';
import { getSnapPoints, resolveSnapPoints } from '../utils/snapPoints';
import { BottomSheetBackdrop } from './BottomSheetBackdrop';
import { BottomSheetContainer } from './BottomSheetContainer';
import { BottomSheetContent } from './BottomSheetContent';
import { BottomSheetHandle } from './BottomSheetHandle';
import { BottomSheetHeader, isHeaderVisible } from './BottomSheetHeader';
import { PortalProvider, SheetPortal } from './SheetPortal';
import { Slot } from './Slot';

interface Measurements {
  container: number;
  header: number | null;
  content: number | null;
}

const UNMEASURED: Measurements = { container: 0, header: null, content: null };

export function SmartBottomSheet(props: SmartBottomSheetProps) {
  const {
    ref,
    children,
    modal = true,
    header,
    headerComponent,
    handleComponent,
    handleStyle,
    enableBackdrop = modal,
    enablePanDownToClose = modal,
    closeOnBackPress = true,
    keyboardBehavior = 'interactive',
    animationType,
    springConfig,
    timingConfig,
    reduceMotion,
  } = props;

  // --- Geometry -------------------------------------------------------------

  const [measured, setMeasured] = useState(UNMEASURED);
  const measure = useCallback(
    (key: keyof Measurements, value: number) =>
      setMeasured((current) =>
        current[key] === value ? current : { ...current, [key]: value }
      ),
    []
  );

  const containerStyles = useMemo(
    () => splitContainerStyle(props.containerStyle),
    [props.containerStyle]
  );
  const { paddingTop, paddingBottom } = containerStyles;
  const paddingVertical = paddingTop + paddingBottom;
  const bottomOffset = (props.bottomOffset ?? 0) + containerStyles.marginBottom;
  const insets = useSafeArea(props.safeArea);
  // A floating sheet does not reach the home indicator.
  const bottomInset = bottomOffset > 0 ? 0 : insets.bottom;

  const showHandle = header?.showHandle ?? true;
  const showHeader = headerComponent != null || isHeaderVisible(header);
  const headerHeight = showHandle || showHeader ? measured.header : 0;

  const limit = Math.max(0, measured.container - insets.top - bottomOffset);
  const maxHeight = Math.min(
    limit,
    resolveOptionalSize(containerStyles.maxHeight, measured.container, limit)
  );
  const snapPoints = getSnapPoints(
    props.snapPoints ??
      (containerStyles.height === undefined
        ? undefined
        : [containerStyles.height]),
    props.enableDynamicSizing
  );
  const isDynamic = snapPoints.includes('content');
  const points = resolveSnapPoints({
    snapPoints,
    containerHeight: measured.container,
    minHeight: resolveOptionalSize(
      containerStyles.minHeight,
      measured.container,
      0
    ),
    maxHeight,
    contentHeight:
      measured.content === null || headerHeight === null
        ? null
        : measured.content + headerHeight + paddingVertical + bottomInset,
  });

  // --- State and animation --------------------------------------------------

  const config = getAnimationConfig({
    animationType,
    springConfig,
    timingConfig,
    reduceMotion,
  });
  const animationConfig = useMemo(
    () => config,
    // Compared by value, as configs are usually written inline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    Object.values(config)
  );

  const controller = useSheetController({
    props,
    modal,
    animationConfig,
    points,
    containerHeight: measured.container,
    maxHeight,
    onUnmount: () => setMeasured(UNMEASURED),
  });
  const { animation, methods, order, isClosing, requestClose } = controller;
  const { getCurrentIndex, isOpen } = controller;
  const { position, animatedIndex } = animation;
  const isMounted = order !== null;

  useImperativeHandle(
    ref,
    () => ({
      ...methods,
      getCurrentIndex,
      isOpen,
      getCurrentPosition: () => position.value,
    }),
    [methods, getCurrentIndex, isOpen, position]
  );

  const context = useMemo<SheetContextValue>(
    () => ({ ...methods, animatedIndex, animatedPosition: position }),
    [methods, animatedIndex, position]
  );
  const headerProps = useMemo<SheetHeaderRenderProps>(
    () => ({ ...methods, onClosePress: () => requestClose('closeButton') }),
    [methods, requestClose]
  );
  const backdropProps = useMemo<SheetBackdropRenderProps>(
    () => ({ ...context, onPress: () => requestClose('backdrop') }),
    [context, requestClose]
  );

  // --- Keyboard -------------------------------------------------------------

  const containerRef = useRef<HostInstance | null>(null);
  const indexBeforeKeyboard = useRef<number | null>(null);
  const focusListeners = useRef(new Set<() => void>());
  const notifyFocus = useCallback(
    () => focusListeners.current.forEach((listener) => listener()),
    []
  );
  const keyboard = useSheetKeyboard({
    enabled: isMounted && keyboardBehavior !== 'none',
    modal,
    bottomOffset,
    containerRef,
    onShow: () => {
      if (keyboardBehavior === 'extend') {
        indexBeforeKeyboard.current = getCurrentIndex();
        methods.expand();
      }
      notifyFocus();
    },
    onHide: () => {
      const index = indexBeforeKeyboard.current;
      indexBeforeKeyboard.current = null;
      if (index !== null && index >= 0) {
        methods.snapToIndex(index);
      }
    },
  });
  const liftsWithKeyboard = keyboardBehavior === 'interactive';

  // --- Gestures -------------------------------------------------------------

  const isTouchingScrollable = useSharedValue(false);
  const activeScrollOffset = useSharedValue(0);
  const handleDragStart = useEvent(() => {
    // The user takes over, so there is no position to go back to.
    indexBeforeKeyboard.current = null;
    if (props.dismissKeyboardOnDrag !== false) {
      Keyboard.dismiss();
    }
  });
  const handleSnap = useEvent(() => props.onHapticFeedback?.());
  const gestures = useSheetGestures({
    animation,
    config: props.gesture,
    canClose: enablePanDownToClose,
    enableHandlePanning: props.enableHandlePanning ?? true,
    enableHeaderPanning: props.enableHeaderPanning ?? true,
    enableContentPanning: props.enableContentPanning ?? true,
    isTouchingScrollable,
    activeScrollOffset,
    onDragStart: handleDragStart,
    onSnap: handleSnap,
  });

  const scrollContext = useMemo<SheetScrollContextValue>(
    () => ({
      contentGesture: gestures.content,
      isTouchingScrollable,
      activeScrollOffset,
      subscribeToInputFocus: (listener) => {
        const listeners = focusListeners.current;
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    }),
    [gestures.content, isTouchingScrollable, activeScrollOffset]
  );

  // --- Back button and accessibility ----------------------------------------

  useEffect(() => {
    if (!isMounted || !modal || isClosing) {
      return;
    }
    // The sheet that subscribed last is asked first, which is the top one.
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (closeOnBackPress) {
          requestClose('backButton');
        }
        return true;
      }
    );
    return () => subscription.remove();
  }, [isMounted, modal, isClosing, closeOnBackPress, requestClose]);

  const isCovered = useSyncExternalStore(
    sheetStack.subscribe,
    () => order !== null && sheetStack.isCovered(order),
    () => false
  );

  if (!isMounted) {
    return null;
  }

  return (
    <SheetPortal enabled={modal}>
      <GestureHandlerRootView
        style={[
          styles.overlay,
          { zIndex: (props.zIndex ?? DEFAULT_Z_INDEX) + order },
        ]}
        pointerEvents={isClosing ? 'none' : 'box-none'}
        accessibilityViewIsModal={modal && !isClosing}
        importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}
        onAccessibilityEscape={
          modal ? () => requestClose('accessibility') : undefined
        }
      >
        {/* Nested sheets are rendered above this one, not inside of it. */}
        <PortalProvider>
          <View
            ref={containerRef}
            testID={props.testID && `${props.testID}-container`}
            collapsable={false}
            style={StyleSheet.absoluteFill}
            pointerEvents="box-none"
            onLayout={(event: LayoutChangeEvent) =>
              measure('container', event.nativeEvent.layout.height)
            }
          >
            {enableBackdrop && (
              <BottomSheetBackdrop
                config={props.backdrop}
                component={props.backdropComponent}
                renderProps={backdropProps}
                points={animation.points}
                closeOnPress={props.closeOnBackdropPress ?? true}
                closeOnSwipe={props.closeOnBackdropSwipe ?? false}
                testID={props.testID && `${props.testID}-backdrop`}
              />
            )}
            <SheetContext.Provider value={context}>
              <SheetScrollContext.Provider value={scrollContext}>
                <BottomSheetContainer
                  styles={containerStyles}
                  backgroundComponent={props.backgroundComponent}
                  horizontalAlignment={props.horizontalAlignment ?? 'center'}
                  position={position}
                  points={animation.points}
                  keyboardHeight={keyboard.height}
                  liftsWithKeyboard={liftsWithKeyboard}
                  limit={limit}
                  bottomInset={bottomInset}
                  bottomOffset={bottomOffset}
                  accessibilityLabel={props.accessibilityLabel}
                  testID={props.testID}
                >
                  {(showHandle || showHeader) && (
                    <View
                      onLayout={(event: LayoutChangeEvent) =>
                        measure('header', event.nativeEvent.layout.height)
                      }
                    >
                      {showHandle && (
                        <GestureDetector gesture={gestures.handle}>
                          <View collapsable={false}>
                            <BottomSheetHandle
                              component={handleComponent}
                              context={context}
                              style={handleStyle}
                            />
                          </View>
                        </GestureDetector>
                      )}
                      {showHeader && (
                        <GestureDetector gesture={gestures.header}>
                          <View collapsable={false}>
                            {headerComponent ? (
                              <Slot
                                content={headerComponent}
                                props={headerProps}
                              />
                            ) : (
                              <BottomSheetHeader
                                config={header ?? {}}
                                renderProps={headerProps}
                              />
                            )}
                          </View>
                        </GestureDetector>
                      )}
                    </View>
                  )}
                  <GestureDetector gesture={gestures.content}>
                    <View collapsable={false}>
                      <BottomSheetContent
                        style={props.contentContainerStyle}
                        isDynamic={isDynamic}
                        layoutHeight={animation.layoutHeight}
                        keyboardHeight={keyboard.targetHeight}
                        liftsWithKeyboard={liftsWithKeyboard}
                        bottomInset={bottomInset}
                        limit={limit}
                        headerHeight={headerHeight ?? 0}
                        paddingVertical={paddingVertical}
                        onMeasure={(height) => measure('content', height)}
                        onFocus={notifyFocus}
                      >
                        {children}
                      </BottomSheetContent>
                    </View>
                  </GestureDetector>
                </BottomSheetContainer>
              </SheetScrollContext.Provider>
            </SheetContext.Provider>
          </View>
        </PortalProvider>
      </GestureHandlerRootView>
    </SheetPortal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    // Android draws elevated views, like buttons, on top regardless of zIndex.
    // There is no background, so this does not cast a shadow.
    elevation: 24,
  },
});
