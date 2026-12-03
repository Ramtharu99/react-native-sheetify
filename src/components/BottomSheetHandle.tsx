import { StyleSheet, View } from 'react-native';
import type {
  AccessibilityActionEvent,
  StyleProp,
  ViewStyle,
} from 'react-native';
import type { SheetContextValue, SheetSlot } from '../types/bottomSheet.types';
import type { SheetTheme } from '../utils/appearance';
import { Slot } from './Slot';

interface Props {
  component: SheetSlot<SheetContextValue> | undefined;
  context: SheetContextValue;
  style: StyleProp<ViewStyle>;
  theme: SheetTheme['handle'];
}

const ACTIONS = [
  { name: 'increment', label: 'Expand' },
  { name: 'decrement', label: 'Collapse' },
];

export function BottomSheetHandle({ component, context, style, theme }: Props) {
  const handleAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'increment') {
      context.expand();
    } else if (event.nativeEvent.actionName === 'decrement') {
      context.collapse();
    }
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Bottom sheet handle"
      accessibilityActions={ACTIONS}
      onAccessibilityAction={handleAction}
    >
      {component ? (
        <Slot content={component} props={context} />
      ) : (
        <View
          style={[styles.container, { paddingVertical: theme.paddingVertical }]}
        >
          <View
            style={[
              {
                width: theme.width,
                height: theme.height,
                borderRadius: theme.height / 2,
                backgroundColor: theme.color,
              },
              style,
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
});
