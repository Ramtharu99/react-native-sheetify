# react-native-sheetify

A customizable bottom sheet for React Native and Expo. Gestures and animations run on the UI thread, and every visible part can be replaced.

<table align="center">
  <tr>
    <th>iOS</th>
    <th>Android</th>
  </tr>
  <tr>
    <td><img src="docs/assets/preview-ios.gif" alt="Opening, resizing, scrolling and stacking sheets in the example app on iOS" width="300" /></td>
    <td><img src="docs/assets/preview.gif" alt="Opening, dragging, scrolling and stacking sheets in the example app on Android" width="300" /></td>
  </tr>
</table>

## Features

- **Any kind of sheet**: modal, persistent, full screen, floating and nested
- **Snap points**: as many as you need, in points or percentages
- **Dynamic height**: the sheet can follow the size of its content
- **Custom parts**: use the built-in header, handle, backdrop and container styles, or bring your own components
- **Scrolling**: `ScrollView`, `FlatList`, `SectionList` and other lists work together with dragging
- **No provider**: import it and use it in any component
- **Handled for you**: safe areas, Android back button, rotation and reduced motion
- **Several ways to control it**: a ref, a prop, a hook, or by name from anywhere
- **TypeScript**: types for every prop, method and event

**iOS**

![Snap points, dynamic height, a list with search, a floating sheet and nested sheets on iOS](docs/assets/screenshots-ios.png)

**Android**

![Snap points, dynamic height, a list with search, a floating sheet and nested sheets on Android](docs/assets/screenshots.png)

## Requirements

|                   | Version                 |
| ----------------- | ----------------------- |
| React Native      | 0.78+, New Architecture |
| React             | 19+                     |
| Reanimated        | 4+, with Worklets 0.5+  |
| Gesture Handler   | 2.24+                   |
| Safe Area Context | 5+                      |

## Installation

**Expo**

```sh
npx expo install react-native-sheetify react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context
```

**React Native CLI**

```sh
npm install react-native-sheetify react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context
npx pod-install
```

Add the worklets plugin to `babel.config.js`, as the last plugin. Expo does this for you.

```js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-worklets/plugin'],
};
```

Rebuild the app, and start Metro once with `--reset-cache`.

## Quick start

```tsx
import { useRef } from 'react';
import { Button, Text, View } from 'react-native';
import { SmartBottomSheet } from 'react-native-sheetify';
import type { SmartBottomSheetRef } from 'react-native-sheetify';

export default function App() {
  const sheetRef = useRef<SmartBottomSheetRef>(null);

  return (
    <View style={{ flex: 1 }}>
      <Button title="Open" onPress={() => sheetRef.current?.open()} />

      <SmartBottomSheet
        ref={sheetRef}
        snapPoints={['50%', '90%']}
        header={{ title: 'Select location', showCloseButton: true }}
      >
        <Text>Hello from the sheet</Text>
      </SmartBottomSheet>
    </View>
  );
}
```

There is nothing to set up around your app. Import the sheet and use it in any component: it opens above everything, including navigation headers and tab bars.

## Examples

### Height that follows the content

Leave out `snapPoints`:

```tsx
<SmartBottomSheet ref={sheetRef}>
  <MyContent />
</SmartBottomSheet>
```

### Custom header

```tsx
<SmartBottomSheet
  ref={sheetRef}
  snapPoints={['50%', '90%']}
  headerComponent={({ onClosePress }) => (
    <View style={styles.header}>
      <TextInput value={query} onChangeText={setQuery} />
      <Button title="Done" onPress={onClosePress} />
    </View>
  )}
/>
```

### List

```tsx
import { SheetFlatList, SmartBottomSheet } from 'react-native-sheetify';

<SmartBottomSheet ref={sheetRef} snapPoints={['50%', '90%']}>
  <SheetFlatList data={cities} renderItem={renderCity} />
</SmartBottomSheet>;
```

`SheetScrollView` and `SheetSectionList` work the same way. Use `createSheetScrollable` for lists from other libraries.

### Floating sheet

```tsx
<SmartBottomSheet
  ref={sheetRef}
  snapPoints={[230, 400]}
  bottomOffset={40}
  backdrop={{ color: '#1B1464', opacity: 0.6 }}
  containerStyle={{
    marginHorizontal: 16,
    borderRadius: 28,
    backgroundColor: '#23224A',
  }}
/>
```

### Persistent sheet

The screen behind it stays interactive:

```tsx
<SmartBottomSheet modal={false} snapPoints={[110, '50%']}>
  <Player />
</SmartBottomSheet>
```

### Open from anywhere

```tsx
import { sheetManager, SmartBottomSheet } from 'react-native-sheetify';

<SmartBottomSheet name="filters">...</SmartBottomSheet>;

sheetManager.open('filters');
sheetManager.closeAll();
```

## Methods

Call these on the ref, or get them from `useBottomSheet()` inside the sheet.

| Method                  | Description                                   |
| ----------------------- | --------------------------------------------- |
| `open(index?)`          | Opens the sheet, optionally at a snap point   |
| `close()`               | Closes the sheet                              |
| `expand()`              | Moves to the tallest snap point               |
| `collapse()`            | Moves to the shortest snap point              |
| `snapToIndex(index)`    | Moves to a snap point                         |
| `snapToPosition(value)` | Moves to any height, such as `300` or `'75%'` |

The ref also has `isOpen()`, `getCurrentIndex()` and `getCurrentPosition()`.

## Common props

| Prop                   | Default               | Description                                       |
| ---------------------- | --------------------- | ------------------------------------------------- |
| `snapPoints`           | height of the content | Heights the sheet can rest at                     |
| `initialSnapPoint`     | `0`                   | Index to open at                                  |
| `visible`              |                       | Controls the sheet with state instead of a ref    |
| `modal`                | `true`                | `false` for a persistent sheet                    |
| `header`               |                       | Title, subtitle, side components and close button |
| `headerComponent`      |                       | Replaces the header                               |
| `backdrop`             | black at 50%          | Color, opacity and blur                           |
| `containerStyle`       |                       | Background, radius, border, shadow, size          |
| `enablePanDownToClose` | `true` for modals     | Swipe down to close                               |
| `animationType`        | `'spring'`            | Or `'timing'`                                     |
| `onOpen`, `onClose`    |                       | The sheet finished opening or closing             |
| `onChange`             |                       | The sheet settled on another snap point           |
| `onDismiss`            |                       | The user closed the sheet, and how                |

See the [API reference](docs/api.md) for all of them.

## Documentation

- [Guide](docs/guide.md): gestures, animations, backdrops, events and more
- [API reference](docs/api.md)
- [Troubleshooting](docs/troubleshooting.md)

## License

MIT
