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

it('sends typed parameters for a forced review', async () => {
  const sendEvent = vi.fn().mockResolvedValue({ ok: true, run: '1' });
  await createApi(stub({ sendEvent })).prReviewStarted({
    project: 'demo',
    repository: 'example/workspace',
    number: 208,
    refresh: true,
    fix_repository: 'example/workspace',
  });
  expect(sendEvent).toHaveBeenCalledWith('pr_review_started', {
    project: 'demo',
    repository: 'example/workspace',
    number: 208,
    refresh: true,
    fix_repository: 'example/workspace',
  });
});

it('requires the current repository confirmation for every review', async () => {
  const api = createApi(Trick({ id: 'com.test' }));
  const mapping = { project: 'demo', repository: 'example/workspace' };
  await api.projectSaved(mapping);
  for (const fix_repository of ['', 'other/app']) {
    await expect(
      api.prReviewStarted({ ...mapping, number: 211, refresh: false, fix_repository }),
    ).rejects.toThrow('Confirm the review and automatic fix for this repository.');
  }
});
