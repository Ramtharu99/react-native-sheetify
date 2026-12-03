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

it('gives the content what is left of the sheet', () => {
  const frame = {
    limit: 700,
    headerHeight: 50,
    paddingVertical: 10,
    bottomInset: 20,
  };
  expect(getContentHeight({ ...frame, layoutHeight: 400 })).toBe(320);
  expect(getContentHeight({ ...frame, layoutHeight: 900 })).toBe(620);
  expect(getContentHeight({ ...frame, layoutHeight: 60 })).toBe(0);
});
