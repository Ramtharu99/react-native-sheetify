import {
  Easing,
  ReduceMotion,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { EasingFunction } from 'react-native-reanimated';
import { DEFAULT_TIMING_DURATION } from '../constants/defaults';
import type { BottomSheetProps } from '../types/bottomSheet.types';
import type { SheetTheme } from './appearance';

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

export function getAnimationConfig(
  {
    animationType = 'spring',
    springConfig,
    timingConfig,
    reduceMotion = 'system',
  }: Pick<
    BottomSheetProps,
    'animationType' | 'springConfig' | 'timingConfig' | 'reduceMotion'
  >,
  spring: SheetTheme['spring']
): AnimationConfig {
  return {
    type: animationType,
    damping: springConfig?.damping ?? spring.damping,
    stiffness: springConfig?.stiffness ?? spring.stiffness,
    mass: springConfig?.mass ?? 1,
    overshootClamping: springConfig?.overshootClamping ?? false,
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
      // The modal blocks the screen until the sheet is closed, so do not wait for
      // the last bit of the movement, which can hardly be seen.
      energyThreshold: toValue === 0 ? 1e-4 : 1e-6,
      reduceMotion: config.reduceMotion,
    },
    onFinish
  );
}
