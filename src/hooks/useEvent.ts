import { useCallback, useLayoutEffect, useRef } from 'react';

/** A function with a stable identity that always runs the latest `handler`. */
export function useEvent<Args extends unknown[], Result>(
  handler: (...args: Args) => Result
): (...args: Args) => Result {
  const latest = useRef(handler);
  useLayoutEffect(() => {
    latest.current = handler;
  });
  return useCallback((...args: Args) => latest.current(...args), []);
}
