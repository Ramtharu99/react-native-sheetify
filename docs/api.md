# API reference

See the [guide](guide.md) for examples.

## `BottomSheet`

| Name                    | Type                                             | Default                                      | Description                                                                                                                 |
| ----------------------- | ------------------------------------------------ | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `ref`                   | `Ref<BottomSheetRef>`                            |                                              |                                                                                                                             |
| `children`              | `ReactNode`                                      |                                              |                                                                                                                             |
| `name`                  | `string`                                         |                                              | Registers the sheet with `sheetManager` under this name.                                                                    |
| `modal`                 | `boolean`                                        | `true`                                       | `true`: covers the screen, with a backdrop. `false`: a persistent sheet that leaves the screen behind it interactive.       |
| `visible`               | `boolean`                                        |                                              | Controls the sheet declaratively. Set it to `false` in `onClose`.                                                           |
| `defaultOpen`           | `boolean`                                        | true for persistent sheets, false for modals | Open on mount.                                                                                                              |
| `animateOnMount`        | `boolean`                                        | `true`                                       | Animate when opening on mount.                                                                                              |
| `snapPoints`            | `readonly SnapPoint[]`                           |                                              | Resting heights. Indexes used throughout the API refer to this array. Without it the sheet takes the height of its content. |
| `initialSnapPoint`      | `number`                                         | `0`                                          |                                                                                                                             |
| `enableDynamicSizing`   | `boolean`                                        | true when `snapPoints` is not set            | Adds the content height as the last snap point.                                                                             |
| `appearance`            | `'system' \| 'classic'`                          | `'system'`                                   | `system` looks and moves like the sheets of iOS itself on iOS. `classic` is the same on every platform.                     |
| `header`                | `SheetHeaderConfig`                              |                                              | Options for the built-in header.                                                                                            |
| `headerComponent`       | `SheetSlot<SheetHeaderRenderProps>`              |                                              | Replaces the built-in header.                                                                                               |
| `handleComponent`       | `SheetSlot<SheetContextValue>`                   |                                              | Replaces the drag indicator.                                                                                                |
| `handleStyle`           | `StyleProp<ViewStyle>`                           |                                              | Style of the default drag indicator.                                                                                        |
| `enableBackdrop`        | `boolean`                                        | true for modal sheets                        |                                                                                                                             |
| `backdrop`              | `SheetBackdropConfig`                            |                                              |                                                                                                                             |
| `backdropComponent`     | `SheetSlot<SheetBackdropRenderProps>`            |                                              | Replaces the backdrop.                                                                                                      |
| `closeOnBackdropPress`  | `boolean`                                        | `true`                                       |                                                                                                                             |
| `closeOnBackdropSwipe`  | `boolean`                                        | `false`                                      | Close when swiping down on the backdrop.                                                                                    |
| `containerStyle`        | `StyleProp<ViewStyle>`                           |                                              | Style of the sheet: background, border, radius, shadow, padding, margin, width, minHeight and maxHeight.                    |
| `contentContainerStyle` | `StyleProp<ViewStyle>`                           |                                              | Style of the view that wraps the children.                                                                                  |
| `backgroundComponent`   | `ReactElement`                                   |                                              | Rendered behind the header and content, e.g. a gradient or blur view.                                                       |
| `horizontalAlignment`   | `'left' \| 'center' \| 'right'`                  | `'center'`                                   | Position of a sheet that is narrower than the screen.                                                                       |
| `bottomOffset`          | `number`                                         | `0`                                          | Space below the sheet. Anything above 0 makes it float.                                                                     |
| `safeArea`              | `boolean \| { top?: boolean; bottom?: boolean }` | `true`                                       | Keep clear of the status bar and home indicator.                                                                            |
| `zIndex`                | `number`                                         | `1000`                                       | Base z-index. Sheets opened later are always stacked higher.                                                                |
| `enablePanDownToClose`  | `boolean`                                        | true for modal sheets                        |                                                                                                                             |
| `enableHandlePanning`   | `boolean`                                        | `true`                                       | Drag with the handle.                                                                                                       |
| `enableHeaderPanning`   | `boolean`                                        | `true`                                       | Drag with the header.                                                                                                       |
| `enableContentPanning`  | `boolean`                                        | `true`                                       | Drag with the content.                                                                                                      |
| `gesture`               | `SheetGestureConfig`                             |                                              |                                                                                                                             |
| `animationType`         | `'spring' \| 'timing'`                           | `'spring'`                                   |                                                                                                                             |
| `springConfig`          | `SheetSpringConfig`                              |                                              |                                                                                                                             |
| `timingConfig`          | `SheetTimingConfig`                              |                                              |                                                                                                                             |
| `reduceMotion`          | `'system' \| 'always' \| 'never'`                | `'system'`                                   | `'system'` follows the accessibility setting.                                                                               |
| `closeOnBackPress`      | `boolean`                                        | `true`                                       | Close with the Android back button. Modal sheets only.                                                                      |
| `onHapticFeedback`      | `() => void`                                     |                                              | Called when a drag is released towards another snap point.                                                                  |
| `onOpen`                | `() => void`                                     |                                              | Called once the sheet has finished opening.                                                                                 |
| `onClose`               | `() => void`                                     |                                              | Called once the sheet has finished closing, whatever the cause.                                                             |
| `onChange`              | `(index: number) => void`                        |                                              | Called when the sheet settles on another index. `-1` is closed.                                                             |
| `onAnimate`             | `(fromIndex: number, toIndex: number) => void`   |                                              | Called when the sheet starts moving to another index.                                                                       |
| `onDismiss`             | `(reason: DismissReason) => void`                |                                              | Called right before `onClose` when the user closed the sheet.                                                               |
| `accessibilityLabel`    | `string`                                         |                                              |                                                                                                                             |
| `testID`                | `string`                                         |                                              |                                                                                                                             |

### `header`

| Name                            | Type                                | Default                     | Description                                                                                                                                 |
| ------------------------------- | ----------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `visible`                       | `boolean`                           |                             | Show or hide the header. By default it is shown as soon as it has something to display (a title, subtitle, side component or close button). |
| `title`                         | `ReactNode`                         |                             |                                                                                                                                             |
| `subtitle`                      | `ReactNode`                         |                             |                                                                                                                                             |
| `leftComponent`                 | `ReactNode`                         |                             |                                                                                                                                             |
| `rightComponent`                | `ReactNode`                         |                             | Rendered before the close button when both are present.                                                                                     |
| `showCloseButton`               | `boolean`                           | `false`                     |                                                                                                                                             |
| `closeButtonComponent`          | `SheetSlot<SheetHeaderRenderProps>` |                             | Replaces the default close button.                                                                                                          |
| `closeButtonAccessibilityLabel` | `string`                            | `'Close'`                   |                                                                                                                                             |
| `showHandle`                    | `boolean`                           | `true`                      | Show the drag indicator.                                                                                                                    |
| `align`                         | `'left' \| 'center'`                | `'left'`, `'center'` on iOS |                                                                                                                                             |
| `height`                        | `number`                            |                             |                                                                                                                                             |
| `backgroundColor`               | `ColorValue`                        |                             |                                                                                                                                             |
| `style`                         | `StyleProp<ViewStyle>`              |                             | Padding, margin, border, shadow, radius and anything else.                                                                                  |
| `titleStyle`                    | `StyleProp<TextStyle>`              |                             |                                                                                                                                             |
| `subtitleStyle`                 | `StyleProp<TextStyle>`              |                             |                                                                                                                                             |

### `backdrop`

| Name                 | Type                   | Default                | Description                                                                                                                                         |
| -------------------- | ---------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `color`              | `ColorValue`           | `'#000000'`            |                                                                                                                                                     |
| `opacity`            | `number`               | `0.5`, `0.2` on iOS    | Opacity once the lowest snap point is reached.                                                                                                      |
| `blurComponent`      | `ReactElement`         |                        | Rendered behind the color and faded with it. Pass the blur view of your choice, e.g. `<BlurView intensity={30} style={StyleSheet.absoluteFill} />`. |
| `style`              | `StyleProp<ViewStyle>` |                        |                                                                                                                                                     |
| `accessibilityLabel` | `string`               | `'Close bottom sheet'` |                                                                                                                                                     |

### `gesture`

| Name                 | Type      | Default | Description                                                                                |
| -------------------- | --------- | ------- | ------------------------------------------------------------------------------------------ |
| `sensitivity`        | `number`  | `1`     | How far the sheet moves per point dragged.                                                 |
| `activationDistance` | `number`  | `8`     | Distance in points before a touch becomes a drag.                                          |
| `closeThreshold`     | `number`  | `0.4`   | Fraction of the lowest snap point the sheet has to be dragged down by to close on release. |
| `velocityThreshold`  | `number`  | `600`   | Speed in points per second that counts as a flick.                                         |
| `enableOverDrag`     | `boolean` | `true`  | Let the sheet stretch slightly past its limits.                                            |

### `springConfig`

| Name                | Type      | Default             | Description                                       |
| ------------------- | --------- | ------------------- | ------------------------------------------------- |
| `damping`           | `number`  | `38`, `41` on iOS   |                                                   |
| `stiffness`         | `number`  | `320`, `425` on iOS |                                                   |
| `mass`              | `number`  | `1`                 |                                                   |
| `overshootClamping` | `boolean` | `false`             | Prevents the sheet from bouncing past its target. |

### `timingConfig`

| Name       | Type             | Default | Description                                                     |
| ---------- | ---------------- | ------- | --------------------------------------------------------------- |
| `duration` | `number`         | `280`   | Milliseconds.                                                   |
| `easing`   | `EasingFunction` |         | Must be a worklet, such as the ones from Reanimated's `Easing`. |

### Types

```ts
type SheetSize = number | `${number}%`;
type SnapPoint = SheetSize | 'content';
type SheetSlot<Props> = ReactElement | ((props: Props) => ReactNode);
type DismissReason =
  'swipe' | 'backdrop' | 'backButton' | 'closeButton' | 'accessibility';
```

## Methods

Available on the ref, from `useBottomSheet()`, and as props of custom headers, handles and backdrops.

| Name             | Type                            | Description                                                      |
| ---------------- | ------------------------------- | ---------------------------------------------------------------- |
| `open`           | `(index?: number) => void`      | Opens the sheet, at `initialSnapPoint` unless an index is given. |
| `close`          | `() => void`                    |                                                                  |
| `expand`         | `() => void`                    | Moves to the tallest snap point.                                 |
| `collapse`       | `() => void`                    | Moves to the shortest snap point. Does not close the sheet.      |
| `snapToIndex`    | `(index: number) => void`       |                                                                  |
| `snapToPosition` | `(position: SheetSize) => void` | Moves to any height, even one that is not a snap point.          |

Only on the ref:

| Name                 | Type            | Description                                                              |
| -------------------- | --------------- | ------------------------------------------------------------------------ |
| `getCurrentIndex`    | `() => number`  | Index of the snap point the sheet last settled on, `-1` when closed.     |
| `getCurrentPosition` | `() => number`  | Current height of the sheet in points, also while it is moving.          |
| `isOpen`             | `() => boolean` | `true` from the moment the sheet starts opening until it starts closing. |

## `useBottomSheet()`

For components inside a sheet. Returns the methods above and:

| Name               | Type                  | Description                                                             |
| ------------------ | --------------------- | ----------------------------------------------------------------------- |
| `animatedIndex`    | `SharedValue<number>` | Fractional index: `0.5` is halfway between points 0 and 1, `-1` closed. |
| `animatedPosition` | `SharedValue<number>` | Height of the sheet in points.                                          |

## Other exports

| Name                                                   | Description                                                                                                                       |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `SheetScrollView`, `SheetFlatList`, `SheetSectionList` | Scrollables for use inside a sheet                                                                                                |
| `SheetHeaderButton`                                    | Button for the header, like the close button. Takes `children`, `onPress`, `disabled`, `style`, `accessibilityLabel` and `testID` |
| `createSheetScrollable(Component)`                     | Makes another scrollable work inside a sheet                                                                                      |
| `sheetManager`                                         | `open(name, index?)`, `close(name)`, `closeTop()`, `closeAll()`, `getOpenCount()`                                                 |
