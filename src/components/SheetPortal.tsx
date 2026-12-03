import {
  createContext,
  Fragment,
  useContext,
  useId,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';

type Entries = ReadonlyMap<string, ReactNode>;

export interface PortalHost {
  subscribe: (listener: () => void) => () => void;
  getEntries: () => Entries;
  set: (key: string, node: ReactNode) => void;
  remove: (key: string) => void;
}

const PortalContext = createContext<PortalHost | null>(null);

function createHost(): PortalHost {
  const listeners = new Set<() => void>();
  let entries: Entries = new Map();
  const update = (change: (next: Map<string, ReactNode>) => void) => {
    const next = new Map(entries);
    change(next);
    entries = next;
    listeners.forEach((listener) => listener());
  };
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getEntries: () => entries,
    set: (key, node) => update((next) => next.set(key, node)),
    remove: (key) => update((next) => next.delete(key)),
  };
}

function PortalOutlet({ host }: { host: PortalHost }) {
  const entries = useSyncExternalStore(
    host.subscribe,
    host.getEntries,
    host.getEntries
  );
  return [...entries].map(([key, node]) => (
    <Fragment key={key}>{node}</Fragment>
  ));
}

/** Renders the portals used anywhere in `children` next to them. */
export function PortalProvider({ children }: { children: ReactNode }) {
  const [host] = useState(createHost);
  return (
    <PortalContext.Provider value={host}>
      {children}
      <PortalOutlet host={host} />
    </PortalContext.Provider>
  );
}

function PortalEntry({
  host,
  children,
}: {
  host: PortalHost;
  children: ReactNode;
}) {
  const key = useId();
  useLayoutEffect(() => {
    host.set(key, children);
  }, [host, key, children]);
  useLayoutEffect(() => () => host.remove(key), [host, key]);
  return null;
}

/** Renders in the closest provider, or in place when there is none. */
export function SheetPortal({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  const host = useContext(PortalContext);
  return enabled && host ? (
    <PortalEntry host={host}>{children}</PortalEntry>
  ) : (
    children
  );
}
