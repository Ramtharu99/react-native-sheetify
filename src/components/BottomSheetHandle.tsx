import { StyleSheet, View } from 'react-native';
import type {
  AccessibilityActionEvent,
  StyleProp,
  ViewStyle,
} from 'react-native';
import type { SheetContextValue, SheetSlot } from '../types/bottomSheet.types';
import { Slot } from './Slot';

interface Props {
  component: SheetSlot<SheetContextValue> | undefined;
  context: SheetContextValue;
  style: StyleProp<ViewStyle>;
}

const ACTIONS = [
  { name: 'increment', label: 'Expand' },
  { name: 'decrement', label: 'Collapse' },
];

export function BottomSheetHandle({ component, context, style }: Props) {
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
        <View style={styles.container}>
          <View style={[styles.indicator, style]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  indicator: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#C7C7CC',
  },
});
