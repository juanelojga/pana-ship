import { it, expect, vi } from 'vitest';
import { createApi } from './api';
import { Queue } from './queue.svelte';
import { Trick } from '../dev/mock-sdk';
import type { DashboardReply } from './api';
import { deferred } from '../dev/deferred';

it.each([true, false])(
  'waits for a post-action dashboard with an overlapping chat update (success %s)',
  async (success) => {
    const api = createApi(Trick({ id: 'test' }));
    const queue = new Queue(api);
    await queue.refresh();
    const before = deferred<DashboardReply>();
    const after = deferred<DashboardReply>();
    const read = vi
      .spyOn(api, 'dashboard')
      .mockReturnValueOnce(before.promise)
      .mockReturnValueOnce(after.promise);
    const stop = queue.watch();
    try {
      void queue.refresh();
      const start = vi.fn(async () => {
        window.dispatchEvent(
          new MessageEvent('message', {
            source: window,
            data: { type: 'mano-trick-data-changed', trick_id: 'test' },
          }),
        );
      });
      const action = queue.act('review', start);
      await Promise.resolve();
      before.resolve({ ok: true, projects: [] });
      await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(2));
      expect(queue.projects).toHaveLength(2);
      expect(queue.busy).toBe(true);
      await queue.act('review', start);
      if (success) after.resolve({ ok: true, projects: [], revision: 10 });
      else after.reject(new Error('offline'));
      await action;
      expect(queue.busy).toBe(false);
      expect(queue.stale).toBe(!success);
      if (success) expect(queue.revision).toBe(10);
      else {
        await queue.act('review', start);
        await queue.retry();
        expect(queue.stale).toBe(false);
      }
      expect(start).toHaveBeenCalledTimes(1);
    } finally {
      stop();
    }
  },
);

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
