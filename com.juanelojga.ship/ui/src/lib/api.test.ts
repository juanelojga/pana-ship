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
    fix_repository: '',
  });
  expect(sendEvent).toHaveBeenCalledWith('pr_review_started', {
    project: 'demo',
    repository: 'example/workspace',
    number: 208,
    refresh: true,
    fix_repository: '',
  });
});

it('rejects missing or non-boolean push permissions like the host', async () => {
  const sdk = Trick({ id: 'com.test' });
  const mapping = { project: 'demo', repository: 'example/workspace' };
  expect(await sdk.sendEvent('project_saved', mapping)).toEqual({
    ok: false,
    error: 'Missing push_fixes.',
  });
  expect(await sdk.sendEvent('project_saved', { ...mapping, push_fixes: 'false' })).toEqual({
    ok: false,
    error: 'push_fixes must be true or false.',
  });
});
