import {
  Easing,
  ReduceMotion,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { EasingFunction } from 'react-native-reanimated';
import { DEFAULT_SPRING, DEFAULT_TIMING_DURATION } from '../constants/defaults';
import type { SmartBottomSheetProps } from '../types/bottomSheet.types';

export interface AnimationConfig {
  type: 'spring' | 'timing';
  damping: number;
  stiffness: number;
  mass: number;
  overshootClamping: boolean;
  duration: number;
  easing: EasingFunction | undefined;
  reduceMotion: ReduceMotion;
}

const REDUCE_MOTION = {
  system: ReduceMotion.System,
  always: ReduceMotion.Always,
  never: ReduceMotion.Never,
} as const;

export function getAnimationConfig({
  animationType = 'spring',
  springConfig,
  timingConfig,
  reduceMotion = 'system',
}: Pick<
  SmartBottomSheetProps,
  'animationType' | 'springConfig' | 'timingConfig' | 'reduceMotion'
>): AnimationConfig {
  return {
    type: animationType,
    damping: springConfig?.damping ?? DEFAULT_SPRING.damping,
    stiffness: springConfig?.stiffness ?? DEFAULT_SPRING.stiffness,
    mass: springConfig?.mass ?? DEFAULT_SPRING.mass,
    overshootClamping:
      springConfig?.overshootClamping ?? DEFAULT_SPRING.overshootClamping,
    duration: timingConfig?.duration ?? DEFAULT_TIMING_DURATION,
    easing: timingConfig?.easing,
    reduceMotion: REDUCE_MOTION[reduceMotion],
  };
}

export function createAnimation(
  toValue: number,
  velocity: number,
  config: AnimationConfig,
  onFinish: (finished?: boolean) => void
): number {
  'worklet';
  if (config.type === 'timing') {
    return withTiming(
      toValue,
      {
        duration: config.duration,
        easing: config.easing ?? Easing.out(Easing.cubic),
        reduceMotion: config.reduceMotion,
      },
      onFinish
    );
  }
  return withSpring(
    toValue,
    {
      damping: config.damping,
      stiffness: config.stiffness,
      mass: config.mass,
      velocity,
      // A closing sheet has nothing to bounce against.
      overshootClamping: config.overshootClamping || toValue === 0,
      energyThreshold: 1e-6,
      reduceMotion: config.reduceMotion,
    },
    onFinish
  );
}
