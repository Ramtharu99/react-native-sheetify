# Troubleshooting

**`Cannot read property 'bytecode' of undefined`, or an error about worklets on startup**
The Babel plugin is missing or Metro still has an old cache. Check that `react-native-worklets/plugin` is the last plugin in `babel.config.js` and run `npx react-native start --reset-cache`.

**The sheet is hidden behind a header or tab bar, or does not cover the screen**
It fills the view it is declared in. Wrap the app in `SmartBottomSheetProvider`, around the navigation container. Screens presented as native modals are always above the rest of the app: add a provider inside of them.

**A context is missing inside of a sheet**
With the provider, the content is rendered at the root of the app. Place the contexts it needs around `SmartBottomSheetProvider`, or provide them again inside the sheet.

**The sheet moves when I want to scroll**
Use `SheetScrollView`, `SheetFlatList` or `SheetSectionList`, or wrap your list with `createSheetScrollable`.

**The sheet does not open**
Without `snapPoints` the height comes from the content, which can not be empty or use `flex: 1`. Make sure the parent of a sheet without a provider has a height, usually with `flex: 1`.

**`open()` does nothing when called in an effect on mount**
The ref is available in effects of the parent component, but not earlier. Use `defaultOpen` or `visible` to start open.

**The sheet stays closed while `visible` is `true`**
The user closed it, and the prop did not change since. Set your state to `false` in `onClose`.

**There is a gap below the content**
That is the safe area. Turn it off with `safeArea={{ bottom: false }}`, for example for a sheet above a tab bar.

**Tests fail with Reanimated errors in Jest**
Set `"resolver": "react-native-reanimated/jest/resolver"` and mock the libraries as in [`jest.setup.js`](../jest.setup.js).
