import type { SheetMethods } from '../types/bottomSheet.types';

interface OpenSheet {
  id: string;
  order: number;
  modal: boolean;
  close: () => void;
  onBackPress: () => void;
}

const named = new Map<string, SheetMethods>();
const listeners = new Set<() => void>();
let openSheets: readonly OpenSheet[] = [];

function update(next: readonly OpenSheet[]) {
  openSheets = next;
  listeners.forEach((listener) => listener());
}

/** Tracks which sheets are open, in the order they are stacked. */
export const sheetStack = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  nextOrder() {
    return (openSheets[openSheets.length - 1]?.order ?? 0) + 1;
  },
  add(sheet: OpenSheet) {
    update(
      [...openSheets.filter(({ id }) => id !== sheet.id), sheet].sort(
        (a, b) => a.order - b.order
      )
    );
  },
  remove(id: string) {
    if (openSheets.some((sheet) => sheet.id === id)) {
      update(openSheets.filter((sheet) => sheet.id !== id));
    }
  },
  /** Passes the Android back button on to the modal sheet on top. */
  pressBack() {
    openSheets
      .filter(({ modal }) => modal)
      .pop()
      ?.onBackPress();
  },
  /** Whether a modal sheet is stacked on top of the one with this order. */
  isCovered(order: number) {
    return openSheets.some((sheet) => sheet.modal && sheet.order > order);
  },
  register(name: string, methods: SheetMethods) {
    if (__DEV__ && named.has(name)) {
      console.warn(
        `[react-native-sheetify] More than one sheet is named "${name}". The last one mounted is used.`
      );
    }
    named.set(name, methods);
    return () => {
      if (named.get(name) === methods) {
        named.delete(name);
      }
    };
  },
};

function getNamed(name: string): SheetMethods | undefined {
  const sheet = named.get(name);
  if (__DEV__ && !sheet) {
    console.warn(
      `[react-native-sheetify] No mounted sheet is named "${name}".`
    );
  }
  return sheet;
}

/** Controls sheets from anywhere, including outside of React. */
export const sheetManager = {
  /** Opens the mounted sheet with this `name`. */
  open: (name: string, index?: number) => getNamed(name)?.open(index),
  /** Closes the mounted sheet with this `name`. */
  close: (name: string) => getNamed(name)?.close(),
  /** Closes the modal sheet on top, if there is one. */
  closeTop: () =>
    openSheets
      .filter(({ modal }) => modal)
      .pop()
      ?.close(),
  /** Closes all modal sheets. */
  closeAll: () =>
    openSheets.filter(({ modal }) => modal).forEach(({ close }) => close()),
  /** Number of modal sheets that are open. */
  getOpenCount: () => openSheets.filter(({ modal }) => modal).length,
};
