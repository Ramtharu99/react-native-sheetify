import { afterEach, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import { getTheme } from '../utils/appearance';

const setPlatform = (os: 'ios' | 'android', version: string | number) => {
  jest.replaceProperty(Platform, 'OS', os as 'ios');
  Object.defineProperty(Platform, 'Version', {
    configurable: true,
    get: () => version,
  });
};

afterEach(() => {
  jest.restoreAllMocks();
});

it('follows the system sheet of each iOS version', () => {
  setPlatform('ios', '18.4');
  expect(getTheme()).toMatchObject({ inset: 0, topRadius: 10 });
  setPlatform('ios', '27.2');
  expect(getTheme()).toMatchObject({ inset: 8, topRadius: 38 });
});

it('looks the same everywhere with the classic appearance', () => {
  setPlatform('android', 36);
  const android = getTheme();
  setPlatform('ios', '27.2');
  expect(getTheme('classic')).toBe(android);
  expect(getTheme('system')).not.toBe(android);
});
