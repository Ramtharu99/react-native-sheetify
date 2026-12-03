import { MAX_OVER_DRAG } from '../constants/defaults';
import type { SheetSize, SnapPoint } from '../types/bottomSheet.types';

export const CLOSED_INDEX = -1;

export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

/** Converts points or a percentage to points. */
export function resolveSize(size: SheetSize, available: number): number {
  const value =
    typeof size === 'number' ? size : (parseFloat(size) / 100) * available;
  if (!Number.isFinite(value)) {
    throw new Error(
      `[react-native-sheetify] Invalid size "${size}". Use a number or a percentage such as "50%".`
    );
  }
  return value;
}

export function getSnapPoints(
  snapPoints: readonly SnapPoint[] | undefined,
  enableDynamicSizing: boolean | undefined
): readonly SnapPoint[] {
  if (!snapPoints?.length) {
    return ['content'];
  }
  return enableDynamicSizing && !snapPoints.includes('content')
    ? [...snapPoints, 'content']
    : snapPoints;
}

interface ResolveOptions {
  snapPoints: readonly SnapPoint[];
  /** Height percentages refer to. */
  containerHeight: number;
  minHeight: number;
  maxHeight: number;
  /** Full height of a sheet that fits its content, `null` until measured. */
  contentHeight: number | null;
}

/**
 * Converts snap points to heights, keeping their order so that indexes always
 * match the `snapPoints` prop. Returns `null` while a measurement is missing.
 */
export function resolveSnapPoints({
  snapPoints,
  containerHeight,
  minHeight,
  maxHeight,
  contentHeight,
}: ResolveOptions): number[] | null {
  if (containerHeight <= 0) {
    return null;
  }
  const points: number[] = [];
  for (const point of snapPoints) {
    if (point === 'content' && contentHeight === null) {
      return null;
    }
    const height =
      point === 'content'
        ? (contentHeight as number)
        : resolveSize(point, containerHeight);
    points.push(clamp(height, Math.min(minHeight, maxHeight), maxHeight));
  }
  return points;
}

export function minOf(points: readonly number[]): number {
  'worklet';
  return points.length ? Math.min(...points) : 0;
}

export function maxOf(points: readonly number[]): number {
  'worklet';
  return points.length ? Math.max(...points) : 0;
}

export function findNearestIndex(
  position: number,
  points: readonly number[]
): number {
  'worklet';
  let nearest = 0;
  for (let i = 1; i < points.length; i++) {
    if (
      Math.abs(points[i]! - position) < Math.abs(points[nearest]! - position)
    ) {
      nearest = i;
    }
  }
  return nearest;
}

/** Fractional index for a height. Works for points in any order. */
export function getAnimatedIndex(
  position: number,
  points: readonly number[]
): number {
  'worklet';
  if (!points.length || position <= 0) {
    return CLOSED_INDEX;
  }
  let below = -1;
  let above = -1;
  for (let i = 0; i < points.length; i++) {
    const point = points[i]!;
    if (point <= position && (below < 0 || point > points[below]!)) {
      below = i;
    }
    if (point >= position && (above < 0 || point < points[above]!)) {
      above = i;
    }
  }
  if (above < 0) {
    return below;
  }
  if (below < 0) {
    return CLOSED_INDEX + (position / points[above]!) * (above + 1);
  }
  const distance = points[above]! - points[below]!;
  return distance === 0
    ? below
    : below + ((position - points[below]!) / distance) * (above - below);
}

interface ReleaseOptions {
  position: number;
  /** Vertical velocity of the finger. Positive is downwards. */
  velocityY: number;
  points: readonly number[];
  canClose: boolean;
  closeThreshold: number;
  velocityThreshold: number;
}

/** Decides which index a released sheet moves to, or `-1` to close it. */
export function resolveReleaseIndex({
  position,
  velocityY,
  points,
  canClose,
  closeThreshold,
  velocityThreshold,
}: ReleaseOptions): number {
  'worklet';
  const lowest = minOf(points);
  const isFlick = Math.abs(velocityY) >= velocityThreshold;

  if (isFlick) {
    // The closest point in the direction of the flick.
    let next = -1;
    for (let i = 0; i < points.length; i++) {
      const point = points[i]!;
      const isAhead = velocityY < 0 ? point > position : point < position;
      if (
        isAhead &&
        (next < 0 ||
          Math.abs(point - position) < Math.abs(points[next]! - position))
      ) {
        next = i;
      }
    }
    if (next >= 0) {
      return next;
    }
    if (velocityY > 0 && canClose) {
      return CLOSED_INDEX;
    }
  } else if (canClose && position < lowest * (1 - closeThreshold)) {
    return CLOSED_INDEX;
  }
  return findNearestIndex(position, points);
}

/** Keeps a dragged height within limits, with resistance past them. */
export function applyDragLimits(
  position: number,
  min: number,
  max: number,
  enableOverDrag: boolean
): number {
  'worklet';
  const limited = clamp(position, min, max);
  const excess = position - limited;
  if (excess === 0 || !enableOverDrag || limited === 0) {
    return limited;
  }
  const distance = Math.abs(excess);
  const stretch =
    MAX_OVER_DRAG * (1 - 1 / (distance / (MAX_OVER_DRAG * 2) + 1));
  return limited + Math.sign(excess) * stretch;
}
