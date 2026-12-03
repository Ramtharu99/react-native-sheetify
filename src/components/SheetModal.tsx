import {
  Fragment,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';
import { Modal } from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { createModalHost, modalHosts } from '../utils/modalHost';
import type { ModalHost } from '../utils/modalHost';
import { sheetStack } from '../utils/sheetStack';

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
const NO_FRAME = { x: 0, y: 0, width: 0, height: 0 };

/** Renders the sheets that were opened on top of the one owning the modal. */
function HostedSheets({ host }: { host: ModalHost }) {
  const entries = useSyncExternalStore(
    host.subscribe,
    host.getEntries,
    host.getEntries
  );
  return [...entries].map(([key, node]) => (
    <Fragment key={key}>{node}</Fragment>
  ));
}

function HostedSheet({
  host,
  children,
}: {
  host: ModalHost;
  children: ReactNode;
}) {
  const key = useId();
  useLayoutEffect(() => {
    host.set(key, children);
  }, [host, key, children]);
  useLayoutEffect(() => () => host.remove(key), [host, key]);
  return null;
}

/**
 * Renders a sheet above the whole app. iOS can not present two modals next to
 * each other, so the first sheet to open owns the only modal there is, and
 * keeps it until the sheets that were opened on top of it are closed as well.
 */
export function SheetModal({
  isOpen,
  children,
}: {
  isOpen: boolean;
  children: ReactNode;
}) {
  const [host] = useState(createModalHost);
  const active = useSyncExternalStore(
    modalHosts.subscribe,
    modalHosts.getActive,
    modalHosts.getActive
  );
  const hostedCount = useSyncExternalStore(
    host.subscribe,
    host.getCount,
    host.getCount
  );
  const insets =
    useContext(SafeAreaInsetsContext) ??
    initialWindowMetrics?.insets ??
    NO_INSETS;

  useLayoutEffect(() => {
    if (isOpen && !active) {
      modalHosts.claim(host);
    }
  }, [isOpen, active, host]);

  // Not a layout effect: a sheet that opens while this one closes has to be
  // able to move in first.
  useEffect(() => {
    if (!isOpen && host.getCount() === 0) {
      modalHosts.release(host);
    }
  }, [isOpen, hostedCount, host]);
  useLayoutEffect(() => () => modalHosts.release(host), [host]);

  if (active === host) {
    return (
      <Modal
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={sheetStack.pressBack}
      >
        {/* The insets of the app can differ from those of the modal. */}
        <SafeAreaProvider
          initialMetrics={{
            insets,
            frame: initialWindowMetrics?.frame ?? NO_FRAME,
          }}
        >
          {isOpen && children}
          <HostedSheets host={host} />
        </SafeAreaProvider>
      </Modal>
    );
  }
  return isOpen && active ? (
    <HostedSheet host={active}>{children}</HostedSheet>
  ) : null;
}
