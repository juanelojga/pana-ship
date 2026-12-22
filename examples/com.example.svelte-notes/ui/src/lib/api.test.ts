import { describe, expect, it, vi } from 'vitest';
import { call, createApi } from './api';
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

describe('createApi', () => {
  it('lists notes with list_notes', async () => {
    const query = vi.fn().mockResolvedValue({ ok: true, items: [{ id: 1, text: 'a' }] });
    await expect(createApi(stub({ query })).listNotes()).resolves.toEqual([{ id: 1, text: 'a' }]);
    expect(query).toHaveBeenCalledWith('list_notes');
  });
  it('removes with note_removed', async () => {
    const sendEvent = vi.fn().mockResolvedValue({ ok: true });
    await createApi(stub({ sendEvent })).removeNote(3);
    expect(sendEvent).toHaveBeenCalledWith('note_removed', { id: 3 });
  });
});
