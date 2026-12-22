import { describe, expect, it, vi } from 'vitest';
import { NotesStore } from './notes.svelte';
import { createApi, type Api } from './api';

// Every api method fails unless a test replaces it, so new handlers need no change here.
const sdk = { id: 'com.test', query: vi.fn(), sendEvent: vi.fn(), notify: vi.fn() };
const fakeApi = (listNotes: Api['listNotes']): Api => ({
  ...createApi(sdk),
  listNotes,
  removeNote: vi.fn().mockResolvedValue({ ok: true }),
});

describe('NotesStore', () => {
  it('loads, then shows items', async () => {
    const store = new NotesStore(fakeApi(async () => [{ id: 1, text: 'a' }]));
    expect(store.status).toBe('loading');
    await store.refresh();
    expect(store.status).toBe('ready');
    expect(store.items).toEqual([{ id: 1, text: 'a' }]);
  });

  it('shows an error when nothing could be loaded', async () => {
    const store = new NotesStore(
      fakeApi(async () => {
        throw new Error('x');
      }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await store.refresh();
    expect(store.status).toBe('error');
  });

  it('keeps the data and marks it stale when a refresh fails', async () => {
    let fail = false;
    const store = new NotesStore(
      fakeApi(async () => {
        if (fail) throw new Error('x');
        return [{ id: 1, text: 'a' }];
      }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await store.refresh();
    fail = true;
    await store.refresh();
    expect(store.status).toBe('ready');
    expect(store.stale).toBe(true);
    expect(store.items).toHaveLength(1);
  });

  it('runs one load at a time and one more after it', async () => {
    const listNotes = vi.fn(async () => []);
    const store = new NotesStore(fakeApi(listNotes));
    const first = store.refresh();
    store.refresh();
    store.refresh();
    await first;
    await store.refresh();
    expect(listNotes.mock.calls.length).toBeLessThanOrEqual(3);
  });

  it('refetches after a failed remove, so a note already gone disappears', async () => {
    let items = [{ id: 1, text: 'a' }];
    const api = fakeApi(async () => items);
    api.removeNote = vi.fn().mockRejectedValue(new Error('That note no longer exists.'));
    const store = new NotesStore(api);
    await store.refresh();
    items = [];
    await expect(store.remove(1)).rejects.toThrow();
    await vi.waitFor(() => expect(store.items).toEqual([]));
  });

  it('ignores a load that started before a remove', async () => {
    const both = [
      { id: 1, text: 'a' },
      { id: 2, text: 'b' },
    ];
    let release!: () => void;
    let calls = 0;
    const store = new NotesStore(
      fakeApi(async () => {
        calls++;
        if (calls === 1) return both;
        if (calls === 2) {
          await new Promise<void>((r) => (release = r));
          return both; // sent before the remove: still lists note 1
        }
        return [{ id: 2, text: 'b' }];
      }),
    );
    await store.refresh();
    const slow = store.refresh();
    await store.remove(1);
    release();
    await slow;
    expect(store.items).toEqual([{ id: 2, text: 'b' }]);
    await vi.waitFor(() => expect(calls).toBeGreaterThanOrEqual(3));
    expect(store.items).toEqual([{ id: 2, text: 'b' }]);
  });

  it('refreshes on mano-trick-data-changed for this trick only', async () => {
    const listNotes = vi.fn(async () => []);
    const store = new NotesStore(fakeApi(listNotes));
    const stop = store.watch();
    const send = (trick_id: string) =>
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'mano-trick-data-changed', trick_id },
          source: window,
        }),
      );
    send('com.other');
    send('com.test');
    await vi.waitFor(() => expect(listNotes).toHaveBeenCalledTimes(1));
    stop();
  });
});
