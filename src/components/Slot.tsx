import { createElement, isValidElement } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { SheetSlot } from '../types/bottomSheet.types';

/**
 * Renders a customizable part. Functions are called rather than mounted as a
 * component, so an inline function keeps the state of what it renders.
 */
export function Slot<P extends object>({
  content,
  props,
}: {
  content: SheetSlot<P>;
  props: P;
}): ReactNode {
  if (isValidElement(content)) {
    return content;
  }
  if (
    typeof content === 'function' &&
    !(content.prototype as { isReactComponent?: object } | undefined)
      ?.isReactComponent
  ) {
    return (content as (props: P) => ReactNode)(props);
  }
  // Class components and the results of memo() and forwardRef().
  return createElement(content as unknown as ComponentType<P>, props);
}
