# Guide

- [Kinds of sheets](#kinds-of-sheets)
- [Opening and closing](#opening-and-closing)
- [Snap points](#snap-points)
- [Dynamic height](#dynamic-height)
- [Appearance](#appearance)
- [Header and handle](#header-and-handle)
- [Backdrop](#backdrop)
- [Container](#container)
- [Lists and scrolling](#lists-and-scrolling)
- [Gestures](#gestures)
- [Animations](#animations)
- [Multiple and nested sheets](#multiple-and-nested-sheets)
- [Events](#events)
- [Accessibility](#accessibility)

## Kinds of sheets

| Sheet                      | Props                                 |
| -------------------------- | ------------------------------------- |
| Modal                      | the default                           |
| Persistent                 | `modal={false}`                       |
| Half screen                | `snapPoints={['50%']}`                |
| Full screen                | `snapPoints={['100%']}`               |
| As tall as its content     | leave out `snapPoints`                |
| Expandable and collapsible | `snapPoints={['25%', '90%']}`         |
| Floating                   | `bottomOffset={24}` and a side margin |

A persistent sheet opens on mount, has no backdrop, leaves the screen behind it interactive, and can not be swiped away unless you set `enablePanDownToClose`.

`100%` stops below the status bar. Set `safeArea={{ top: false }}` to cover it.

## Opening and closing

With a ref:

```tsx
const sheetRef = useRef<BottomSheetRef>(null);

sheetRef.current?.open(); // at initialSnapPoint
sheetRef.current?.open(1); // at a given snap point
sheetRef.current?.close();
```

With a prop. Update your state in `onClose`, as the user can close the sheet too:

```tsx
<BottomSheet visible={visible} onClose={() => setVisible(false)} />
```

From inside the sheet, with a hook:

```tsx
function Content() {
  const { close, expand } = useBottomSheet();
  return <Button title="Done" onPress={close} />;
}
```

## Snap points

Snap points are numbers in points or percentages of the height the sheet is rendered in. The order is up to you, and indexes always refer to the array as you wrote it.

```tsx
<BottomSheet snapPoints={[120, '50%', '90%']} initialSnapPoint={1} />
```

```tsx
sheetRef.current?.snapToIndex(2);
sheetRef.current?.expand(); // the tallest
sheetRef.current?.collapse(); // the shortest
sheetRef.current?.snapToPosition('75%'); // any height
```

After `snapToPosition` the current index is that of the nearest snap point. These four methods do nothing while the sheet is closed.

## Dynamic height

Without `snapPoints` the sheet is as tall as its content and follows it when it changes, up to the height of the screen.

```tsx
<BottomSheet>
  <MyContent />
</BottomSheet>
```

Use `'content'` to combine it with other snap points:

```tsx
<BottomSheet snapPoints={['25%', 'content']} />
```

Content that is measured has to have a height of its own, so do not give it `flex: 1`.

## Appearance

On iOS a sheet looks and moves like the ones of the system:

| iOS          | Look                                                                                    |
| ------------ | --------------------------------------------------------------------------------------- |
| 26 and later | Floats with large corners, and attaches to the edges of the screen close to full height |
| Up to 18     | Attached to the edges, with small corners                                               |

Both have a centered title and a light backdrop. Your own styles and options always win. For the same look as on Android:

```tsx
<BottomSheet appearance="classic" />
```

The sheet is opaque. For Liquid Glass, pass the glass view of your choice:

```tsx
<BottomSheet
  containerStyle={{ backgroundColor: 'transparent' }}
  backgroundComponent={<GlassView style={StyleSheet.absoluteFill} />}
/>
```

## Header and handle

```tsx
<BottomSheet
  header={{
    title: 'Select location',
    subtitle: 'Nearby',
    align: 'center',
    leftComponent: <BackButton />,
    showCloseButton: true,
    showHandle: true,
    backgroundColor: '#F7F7F7',
    style: { borderBottomWidth: 1, borderColor: '#E5E5EA' },
  }}
/>
```

Use `SheetHeaderButton` for buttons that match the close button. On iOS 26 and later they look like glass, and swell and stretch along with your finger:

```tsx
import { BottomSheet, SheetHeaderButton } from 'react-native-sheetify';

<BottomSheet
  header={{
    title: 'Groceries',
    leftComponent: <SheetHeaderButton onPress={sort}>Sort</SheetHeaderButton>,
    rightComponent: (
      <SheetHeaderButton onPress={share} accessibilityLabel="Share">
        <ShareIcon />
      </SheetHeaderButton>
    ),
  }}
/>;
```

Replace the header completely with an element, or with a function that receives the methods of the sheet:

```tsx
<BottomSheet
  headerComponent={({ onClosePress }) => (
    <View style={styles.header}>
      <TextInput value={query} onChangeText={setQuery} />
      <Button title="Done" onPress={onClosePress} />
    </View>
  )}
/>
```

`headerComponent`, `handleComponent` and `backdropComponent` all accept both forms. The handle can follow the sheet:

```tsx
function Handle() {
  const { animatedIndex } = useBottomSheet();
  const style = useAnimatedStyle(() => ({
    width: 40 + Math.max(0, animatedIndex.value) * 60,
  }));
  return <Animated.View style={[styles.handle, style]} />;
}

<BottomSheet handleComponent={<Handle />} />;
```

## Backdrop

```tsx
<BottomSheet
  backdrop={{ color: '#1B1464', opacity: 0.7 }}
  closeOnBackdropPress
  closeOnBackdropSwipe
/>
```

For a blurred backdrop, pass the blur view you already use:

```tsx
<BottomSheet
  backdrop={{
    opacity: 0.2,
    blurComponent: <BlurView intensity={30} style={StyleSheet.absoluteFill} />,
  }}
/>
```

A custom backdrop is positioned and faded by you:

```tsx
function Backdrop({ animatedIndex, onPress }: SheetBackdropRenderProps) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(animatedIndex.value, [-1, 0], [0, 1], 'clamp'),
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Pressable style={styles.backdrop} onPress={onPress} />
    </Animated.View>
  );
}

<BottomSheet backdropComponent={(props) => <Backdrop {...props} />} />;
```

## Container

`containerStyle` styles the sheet itself:

```tsx
<BottomSheet
  containerStyle={{
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 8,
    maxHeight: '80%',
    maxWidth: 480,
  }}
  horizontalAlignment="center"
/>
```

Vertical padding and margins have to be numbers. Use `backgroundComponent` for a gradient or an image, and `contentContainerStyle` for the space around the children.

A floating sheet:

```tsx
<BottomSheet
  snapPoints={[260]}
  bottomOffset={40}
  containerStyle={{ marginHorizontal: 16, borderRadius: 28 }}
/>
```

## Lists and scrolling

Use the scrollables from this package inside a sheet. They take the same props as the originals.

```tsx
import {
  SheetFlatList,
  SheetScrollView,
  SheetSectionList,
} from 'react-native-sheetify';

<BottomSheet snapPoints={['50%', '90%']}>
  <SheetFlatList data={items} renderItem={renderItem} />
</BottomSheet>;
```

Dragging up expands the sheet until it is at its tallest, and then scrolls. Dragging down scrolls back to the top, and then moves the sheet. Each touch does one or the other: lift your finger to switch.

For a list from another library:

```tsx
import { FlashList } from '@shopify/flash-list';
import { createSheetScrollable } from 'react-native-sheetify';

const SheetFlashList = createSheetScrollable(FlashList);
```

A list with `onRefresh` or `refreshControl` keeps the pull down for refreshing. The sheet can then be moved with its handle and header.

## Gestures

```tsx
<BottomSheet
  enablePanDownToClose
  enableHandlePanning
  enableHeaderPanning
  enableContentPanning={false}
  gesture={{
    sensitivity: 1,
    activationDistance: 8,
    closeThreshold: 0.4,
    velocityThreshold: 600,
    enableOverDrag: true,
  }}
/>
```

On release, a flick moves to the next snap point in its direction. A slower drag settles on the nearest one, or closes the sheet once it is dragged below the lowest snap point by more than `closeThreshold`.

For haptics, call the library of your choice:

```tsx
<BottomSheet onHapticFeedback={() => Haptics.selectionAsync()} />
```

## Animations

```tsx
<BottomSheet springConfig={{ damping: 30, stiffness: 250 }} />

<BottomSheet
  animationType="timing"
  timingConfig={{ duration: 300, easing: Easing.out(Easing.exp) }}
/>
```

The sheet moves without animation when the user has reduced motion turned on. Override that with `reduceMotion="never"` or `"always"`.

`animatedIndex` and `animatedPosition` from `useBottomSheet` are shared values you can animate your own content with.

## Multiple and nested sheets

Sheets opened later are placed on top. Give a sheet a `name` to control it from anywhere, also outside of components:

```tsx
import { sheetManager } from 'react-native-sheetify';

<BottomSheet name="filters">...</BottomSheet>;

sheetManager.open('filters');
sheetManager.close('filters');
sheetManager.closeTop();
sheetManager.closeAll();
```

A sheet can be declared inside another one. It is displayed above its parent, and is removed together with it.

Sheets that are open at the same time share one native modal, which belongs to the sheet that opened first. See [troubleshooting](troubleshooting.md) if a context is missing in a sheet on top.

## Events

| Event       | When                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| `onAnimate` | The sheet starts moving to another index                                                                |
| `onChange`  | The sheet settled on another index, `-1` when closed                                                    |
| `onOpen`    | Opening finished                                                                                        |
| `onDismiss` | The user closed the sheet. Receives `swipe`, `backdrop`, `backButton`, `closeButton` or `accessibility` |
| `onClose`   | Closing finished, whoever closed it                                                                     |

Each is called once per occurrence, in this order. A sheet that is closed before it finished opening calls `onClose` without `onOpen`.

## Accessibility

A modal sheet keeps the focus of VoiceOver and TalkBack inside of it. The handle can be adjusted to expand and collapse the sheet, and the escape gesture on iOS closes it.
