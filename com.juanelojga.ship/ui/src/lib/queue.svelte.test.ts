import { it, expect, vi } from 'vitest';
import { createApi } from './api';
import { Queue } from './queue.svelte';
import { Trick } from '../dev/mock-sdk';
it('preserves the cached screen on refresh error and listens only for its own events', async () => {
  const api = createApi(Trick({ id: 'test' }));
  const store = new Queue(api);
  await store.refresh();
  expect(store.projects.length).toBe(2);
  const read = vi.spyOn(api, 'dashboard').mockRejectedValue(new Error('offline'));
  const stop = store.watch();
  for (const trick_id of ['other', 'test']) {
    window.dispatchEvent(
      new MessageEvent('message', {
        source: window,
        data: { type: 'mano-trick-data-changed', trick_id },
      }),
    );
  }
  await vi.waitFor(() => expect(store.stale).toBe(true));
  expect(read).toHaveBeenCalledTimes(1);
  expect(store.projects.length).toBe(2);
  stop();
});
