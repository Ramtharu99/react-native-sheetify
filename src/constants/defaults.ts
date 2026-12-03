export const DEFAULT_SPRING = {
  damping: 38,
  stiffness: 320,
  mass: 1,
  overshootClamping: false,
} as const;

export const DEFAULT_TIMING_DURATION = 280;

export const DEFAULT_GESTURE = {
  sensitivity: 1,
  activationDistance: 8,
  closeThreshold: 0.4,
  velocityThreshold: 600,
  enableOverDrag: true,
} as const;

export const DEFAULT_Z_INDEX = 1000;

/** The furthest an over-dragged sheet can stretch, in points. */
export const MAX_OVER_DRAG = 64;

/** Background drawn below the sheet so stretching never reveals a gap. */
export const BACKGROUND_BLEED = 200;
