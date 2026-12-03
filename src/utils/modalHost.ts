import type { ReactNode } from 'react';

type Entries = ReadonlyMap<string, ReactNode>;

/** Holds the sheets that are rendered inside the modal of another sheet. */
export interface ModalHost {
  subscribe: (listener: () => void) => () => void;
  getEntries: () => Entries;
  getCount: () => number;
  set: (key: string, node: ReactNode) => void;
  remove: (key: string) => void;
}

function createListeners() {
  const listeners = new Set<() => void>();
  return {
    notify: () => listeners.forEach((listener) => listener()),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function createModalHost(): ModalHost {
  const { notify, subscribe } = createListeners();
  let entries: Entries = new Map();
  const update = (change: (next: Map<string, ReactNode>) => void) => {
    const next = new Map(entries);
    change(next);
    entries = next;
    notify();
  };
  return {
    subscribe,
    getEntries: () => entries,
    getCount: () => entries.size,
    set: (key, node) => update((next) => next.set(key, node)),
    remove: (key) => update((next) => next.delete(key)),
  };
}

const activeListeners = createListeners();
let active: ModalHost | null = null;

/** Tracks which sheet owns the modal that all open sheets are rendered in. */
export const modalHosts = {
  subscribe: activeListeners.subscribe,
  getActive: () => active,
  claim(host: ModalHost) {
    if (!active) {
      active = host;
      activeListeners.notify();
    }
  },
  release(host: ModalHost) {
    if (active === host) {
      active = null;
      activeListeners.notify();
    }
  },
};
