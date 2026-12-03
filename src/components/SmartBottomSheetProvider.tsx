import { useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { sheetStack } from '../utils/sheetStack';
import { PortalProvider } from './SheetPortal';

function AppContent({ children }: { children: ReactNode }) {
  const isCovered = useSyncExternalStore(
    sheetStack.subscribe,
    sheetStack.hasModal,
    sheetStack.hasModal
  );
  return (
    <View
      style={styles.fill}
      // Keeps TalkBack inside the sheet. On iOS the sheet takes care of it.
      importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}
    >
      {children}
    </View>
  );
}

/**
 * Renders modal sheets above the rest of the app, whatever component they are
 * declared in. Place it around the app, navigation included.
 */
export function SmartBottomSheetProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <GestureHandlerRootView style={styles.fill}>
      <PortalProvider>
        <AppContent>{children}</AppContent>
      </PortalProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
