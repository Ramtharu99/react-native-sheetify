import {
  useCallback,
  useImperativeHandle,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { DEFAULT_Z_INDEX } from '../constants/defaults';
import {
  SheetContext,
  SheetScrollContext,
  SheetThemeContext,
} from '../hooks/useBottomSheet';
import type { SheetScrollContextValue } from '../hooks/useBottomSheet';
import { useEvent } from '../hooks/useEvent';
import { InsetsReporter, useSafeArea } from '../hooks/useSafeArea';
import { useSheetController } from '../hooks/useSheetController';
import { useSheetGestures } from '../hooks/useSheetGestures';
import type {
  SheetBackdropRenderProps,
  SheetContextValue,
  BottomSheetProps,
} from '../types/bottomSheet.types';
import type { SheetHeaderRenderProps } from '../types/header.types';
import { getTheme } from '../utils/appearance';
import { getAnimationConfig } from '../utils/animations';
import {
  hasDefaultWidth,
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
import { SheetModal } from './SheetModal';
import { Slot } from './Slot';

interface Measurements {
  container: number;
  header: number | null;
  content: number | null;
}

const UNMEASURED: Measurements = { container: 0, header: null, content: null };

export function BottomSheet(props: BottomSheetProps) {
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
    animationType,
    springConfig,
    timingConfig,
    reduceMotion,
  } = props;

  const theme = getTheme(props.appearance);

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
  const inset =
    bottomOffset > 0 || !hasDefaultWidth(containerStyles) ? 0 : theme.inset;
  const bottomInset = bottomOffset > 0 ? 0 : Math.max(insets.bottom, inset);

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

  const config = getAnimationConfig(
    {
      animationType,
      springConfig,
      timingConfig,
      reduceMotion,
    },
    theme.spring
  );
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

  // --- Gestures -------------------------------------------------------------

  const isTouchingScrollable = useSharedValue(false);
  const activeScrollOffset = useSharedValue(0);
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
    onSnap: handleSnap,
  });

  const scrollContext = useMemo<SheetScrollContextValue>(
    () => ({
      contentGesture: gestures.content,
      isTouchingScrollable,
      activeScrollOffset,
    }),
    [gestures.content, isTouchingScrollable, activeScrollOffset]
  );

  // --- Accessibility --------------------------------------------------------

  const isCovered = useSyncExternalStore(
    sheetStack.subscribe,
    () => order !== null && sheetStack.isCovered(order),
    () => false
  );

  const sheet = isMounted && (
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
      <InsetsReporter onChange={insets.onInsetsChange} />
      <View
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
            slideHeight={animation.slideHeight}
            defaultOpacity={theme.backdropOpacity}
            closeOnPress={props.closeOnBackdropPress ?? true}
            closeOnSwipe={props.closeOnBackdropSwipe ?? false}
            testID={props.testID && `${props.testID}-backdrop`}
          />
        )}
        <SheetContext.Provider value={context}>
          <SheetThemeContext.Provider value={theme}>
            <SheetScrollContext.Provider value={scrollContext}>
              <BottomSheetContainer
                styles={containerStyles}
                backgroundComponent={props.backgroundComponent}
                horizontalAlignment={props.horizontalAlignment ?? 'center'}
                position={position}
                slideHeight={animation.slideHeight}
                limit={limit}
                bottomOffset={bottomOffset}
                inset={inset}
                topRadius={theme.topRadius}
                bottomRadius={theme.bottomRadius}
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
                            theme={theme.handle}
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
                              theme={theme}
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
                      bottomInset={bottomInset}
                      limit={limit}
                      headerHeight={headerHeight ?? 0}
                      paddingVertical={paddingVertical}
                      onMeasure={(height) => measure('content', height)}
                    >
                      {children}
                    </BottomSheetContent>
                  </View>
                </GestureDetector>
              </BottomSheetContainer>
            </SheetScrollContext.Provider>
          </SheetThemeContext.Provider>
        </SheetContext.Provider>
      </View>
    </GestureHandlerRootView>
  );

  return modal ? <SheetModal isOpen={isMounted}>{sheet}</SheetModal> : sheet;
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    // Android draws elevated views, like buttons, on top regardless of zIndex.
    // There is no background, so this does not cast a shadow.
    elevation: 24,
  },
});
