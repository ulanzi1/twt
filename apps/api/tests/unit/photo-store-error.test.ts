// Story 13.9a (code review; P8) — what is passed on of a photo store's own error: its class and a code that cannot carry a path, ⛔ its message.

import { describe, expect, it } from 'vitest';

import { askPhotoStore } from '../../src/modules/registration-draft/photo-objects.js';

const failing = (over: Record<string, unknown>): Promise<string> =>
  askPhotoStore(() => Promise.reject(Object.assign(new Error('No such object: bucket/pariwar/x/registration-drafts/y'), over))).then(
    () => 'no error',
    (e: Error) => e.message,
  );

describe('askPhotoStore', () => {
  it.each([
    [{ code: 403 }, 'the photo store failed [Error 403]'],
    [{ code: 'ECONNRESET' }, 'the photo store failed [Error ECONNRESET]'],
    [{ code: 'bucket/pariwar/x/registration-drafts/y' }, 'the photo store failed [Error]'],
    [{ code: { path: 'y' } }, 'the photo store failed [Error]'],
    [{}, 'the photo store failed [Error]'],
  ])('%o', async (over, message) => {
    expect(await failing(over)).toBe(message);
  });
});
