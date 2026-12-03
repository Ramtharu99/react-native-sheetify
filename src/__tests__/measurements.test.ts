import { expect, it } from '@jest/globals';
import { getContentHeight, splitContainerStyle } from '../utils/measurements';

it('splits the container style over the views of the sheet', () => {
  const result = splitContainerStyle([
    { backgroundColor: 'red', borderRadius: 8, padding: 10 },
    { paddingTop: 4, margin: 12, maxHeight: '80%', width: 300, elevation: 2 },
  ]);
  expect(result).toEqual({
    frame: { width: 300, marginHorizontal: 12 },
    clip: { borderRadius: 8, paddingHorizontal: 10 },
    background: { backgroundColor: 'red', borderRadius: 8, elevation: 2 },
    paddingTop: 4,
    paddingBottom: 10,
    marginBottom: 12,
    height: undefined,
    minHeight: undefined,
    maxHeight: '80%',
  });
});

it('only shrinks the content for the keyboard when there is no room', () => {
  const frame = { limit: 700, headerHeight: 50, paddingVertical: 0 };
  const closed = { ...frame, layoutHeight: 400, lift: 0, bottomSpace: 20 };
  expect(getContentHeight(closed)).toBe(330);
  // 300 of keyboard, of which 20 was already taken by the safe area.
  const open = { ...closed, lift: 280, bottomSpace: 300 };
  expect(getContentHeight(open)).toBe(330);
  expect(getContentHeight({ ...open, layoutHeight: 600 })).toBe(350);
});
