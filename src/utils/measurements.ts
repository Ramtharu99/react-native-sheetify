import { StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import type { SheetSize } from '../types/bottomSheet.types';
import { resolveSize } from './snapPoints';

const FRAME_KEYS = new Set<string>([
  'width',
  'minWidth',
  'maxWidth',
  'alignSelf',
  'marginHorizontal',
  'marginLeft',
  'marginRight',
  'marginStart',
  'marginEnd',
]);

const CLIP_KEYS = new Set<string>([
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderTopStartRadius',
  'borderTopEndRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'borderBottomStartRadius',
  'borderBottomEndRadius',
  'borderCurve',
]);

const HORIZONTAL_PADDING_KEYS = new Set<string>([
  'paddingHorizontal',
  'paddingLeft',
  'paddingRight',
  'paddingStart',
  'paddingEnd',
]);

/** Handled by the sheet itself, so never passed on to a view. */
const CONSUMED_KEYS = new Set<string>([
  'height',
  'minHeight',
  'maxHeight',
  'margin',
  'marginTop',
  'marginBottom',
  'marginVertical',
  'padding',
  'paddingTop',
  'paddingBottom',
  'paddingVertical',
  'transform',
]);

const toNumber = (...values: unknown[]): number => {
  const value = values.find((candidate) => candidate != null);
  return typeof value === 'number' ? value : 0;
};

export interface ContainerStyles {
  /** Width and horizontal margins. */
  frame: ViewStyle;
  /** Radii and horizontal padding, for the view that clips the content. */
  clip: ViewStyle;
  /** Colors, borders, radii and shadows. */
  background: ViewStyle;
  paddingTop: number;
  paddingBottom: number;
  marginBottom: number;
  height?: SheetSize;
  minHeight?: SheetSize;
  maxHeight?: SheetSize;
}

/**
 * Splits `containerStyle` over the views that make up the sheet. Shadows need
 * a view that does not clip, while rounded corners need one that does.
 */
export function splitContainerStyle(
  style: StyleProp<ViewStyle>
): ContainerStyles {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const frame: Record<string, unknown> = {};
  const clip: Record<string, unknown> = {};
  const background: Record<string, unknown> = {};

  for (const key of Object.keys(flat)) {
    const value = flat[key];
    if (FRAME_KEYS.has(key)) {
      frame[key] = value;
    } else if (HORIZONTAL_PADDING_KEYS.has(key)) {
      clip[key] = value;
    } else if (!CONSUMED_KEYS.has(key)) {
      background[key] = value;
      if (CLIP_KEYS.has(key)) {
        clip[key] = value;
      }
    }
  }
  if (flat.margin != null) {
    frame.marginHorizontal ??= flat.margin;
  }
  if (flat.padding != null) {
    clip.paddingHorizontal ??= flat.padding;
  }

  return {
    frame: frame as ViewStyle,
    clip: clip as ViewStyle,
    background: background as ViewStyle,
    paddingTop: toNumber(flat.paddingTop, flat.paddingVertical, flat.padding),
    paddingBottom: toNumber(
      flat.paddingBottom,
      flat.paddingVertical,
      flat.padding
    ),
    marginBottom: toNumber(flat.marginBottom, flat.marginVertical, flat.margin),
    height: toSize(flat.height),
    minHeight: toSize(flat.minHeight),
    maxHeight: toSize(flat.maxHeight),
  };
}

function toSize(value: unknown): SheetSize | undefined {
  return typeof value === 'number' ||
    (typeof value === 'string' && value.endsWith('%'))
    ? (value as SheetSize)
    : undefined;
}

export function resolveOptionalSize(
  size: SheetSize | undefined,
  available: number,
  fallback: number
): number {
  return size === undefined ? fallback : resolveSize(size, available);
}

/** Whether the sheet has the width of the screen, so it can be inset. */
export function hasDefaultWidth({ frame }: ContainerStyles): boolean {
  return Object.keys(frame).every((key) => key === 'maxWidth');
}

interface FrameOptions {
  layoutHeight: number;
  limit: number;
  headerHeight: number;
  paddingVertical: number;
  bottomInset: number;
}

/** Height left for the content once everything around it is subtracted. */
export function getContentHeight({
  layoutHeight,
  limit,
  headerHeight,
  paddingVertical,
  bottomInset,
}: FrameOptions): number {
  'worklet';
  return Math.max(
    0,
    Math.min(layoutHeight, limit) - headerHeight - paddingVertical - bottomInset
  );
}
