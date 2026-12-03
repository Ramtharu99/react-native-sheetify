import { describe, expect, it } from '@jest/globals';
import {
  applyDragLimits,
  findNearestIndex,
  getAnimatedIndex,
  getSnapPoints,
  resolveReleaseIndex,
  resolveSize,
  resolveSnapPoints,
} from '../utils/snapPoints';

const base = {
  containerHeight: 800,
  minHeight: 0,
  maxHeight: 760,
  contentHeight: null,
};

describe('snap points', () => {
  it('resolves sizes and rejects invalid ones', () => {
    expect(resolveSize('25%', 800)).toBe(200);
    expect(resolveSize(120, 800)).toBe(120);
    expect(() => resolveSize('abc%' as '1%', 800)).toThrow('Invalid size');
  });

  it('falls back to the content height', () => {
    expect(getSnapPoints(undefined, undefined)).toEqual(['content']);
    expect(getSnapPoints(['50%'], undefined)).toEqual(['50%']);
    expect(getSnapPoints(['50%'], true)).toEqual(['50%', 'content']);
    expect(getSnapPoints(['content', '50%'], true)).toEqual(['content', '50%']);
  });

  it('keeps the order and limits the height', () => {
    expect(
      resolveSnapPoints({ ...base, snapPoints: ['100%', 100, '50%'] })
    ).toEqual([760, 100, 400]);
    expect(
      resolveSnapPoints({ ...base, minHeight: 300, snapPoints: [100] })
    ).toEqual([300]);
  });

  it('waits for measurements', () => {
    expect(
      resolveSnapPoints({ ...base, containerHeight: 0, snapPoints: [1] })
    ).toBeNull();
    expect(resolveSnapPoints({ ...base, snapPoints: ['content'] })).toBeNull();
  });

  it('finds the nearest and fractional index, in any order', () => {
    expect(findNearestIndex(390, [200, 400, 700])).toBe(1);
    expect(getAnimatedIndex(0, [200, 400])).toBe(-1);
    expect(getAnimatedIndex(100, [200, 400])).toBe(-0.5);
    expect(getAnimatedIndex(300, [200, 400])).toBe(0.5);
    expect(getAnimatedIndex(500, [200, 400])).toBe(1);
    expect(getAnimatedIndex(300, [400, 200])).toBe(0.5);
  });
});

describe('releasing a drag', () => {
  const release = (
    position: number,
    velocityY = 0,
    canClose = true,
    points = [200, 400, 700]
  ) =>
    resolveReleaseIndex({
      position,
      velocityY,
      points,
      canClose,
      closeThreshold: 0.4,
      velocityThreshold: 600,
    });

  it('settles on the nearest point when slow', () => {
    expect(release(320)).toBe(1);
    expect(release(280)).toBe(0);
  });

  it('follows the direction of a flick', () => {
    expect(release(210, -900)).toBe(1);
    expect(release(690, 900)).toBe(1);
    expect(release(720, -900)).toBe(2);
  });

  it('closes past the threshold or with a flick', () => {
    expect(release(130)).toBe(0);
    expect(release(110)).toBe(-1);
    expect(release(190, 900)).toBe(-1);
  });

  it('never closes when that is disabled', () => {
    expect(release(10, 0, false)).toBe(0);
    expect(release(190, 900, false)).toBe(0);
  });
});

describe('drag limits', () => {
  it('adds resistance past the limits', () => {
    expect(applyDragLimits(300, 0, 400, true)).toBe(300);
    expect(applyDragLimits(500, 0, 400, false)).toBe(400);
    const stretched = applyDragLimits(500, 0, 400, true);
    expect(stretched).toBeGreaterThan(400);
    expect(stretched).toBeLessThan(464);
    expect(applyDragLimits(-50, 0, 400, true)).toBe(0);
  });
});
