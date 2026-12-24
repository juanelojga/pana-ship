import { describe, expect, it, vi } from 'vitest';
import { call, createApi } from './api';
import { Trick } from '../dev/mock-sdk';
import type { TrickSdk } from './sdk';

const stub = (over: Partial<TrickSdk> = {}): TrickSdk => ({
  id: 'com.test',
  query: vi.fn(),
  sendEvent: vi.fn(),
  notify: vi.fn(),
  ...over,
});

describe('call', () => {
  it('returns ok results', async () => {
    await expect(call(Promise.resolve({ ok: true, n: 1 }))).resolves.toEqual({ ok: true, n: 1 });
  });
  it('turns { ok: false } into an error', async () => {
    await expect(call(Promise.resolve({ ok: false, error: 'nope' }))).rejects.toThrow('nope');
  });
  it('lets SDK errors through', async () => {
    await expect(call(Promise.reject(new Error('Request failed: 504')))).rejects.toThrow('504');
  });
});

it('sends typed parameters for a review with a CI refresh', async () => {
  const sendEvent = vi.fn().mockResolvedValue({ ok: true, run: '1' });
  await createApi(stub({ sendEvent })).prReviewStarted({
    project: 'demo',
    repository: 'example/workspace',
    number: 208,
    refresh: true,
    approval: 'shown',
  });
  expect(sendEvent).toHaveBeenCalledWith('pr_review_started', {
    project: 'demo',
    repository: 'example/workspace',
    number: 208,
    refresh: true,
    approval: 'shown',
  });
});

it('binds the review to the selected repository', async () => {
  const api = createApi(Trick({ id: 'com.test' }));
  await expect(
    api.prReviewStarted({
      project: 'demo',
      repository: 'other/app',
      number: 211,
      refresh: false,
      approval: 'shown',
    }),
  ).rejects.toThrow('Choose a connected project with no review running.');
});
