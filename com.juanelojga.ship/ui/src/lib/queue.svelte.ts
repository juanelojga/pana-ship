// Screen state for the review queue, with Svelte 5 runes.
// Freshness rules from docs/frontend.md §4: the agent can change data from chat at any
// moment, so refetch on `mano-trick-data-changed`, on becoming visible, and on a light
// poll while visible; skip unchanged data so focus and scroll survive.
import type { Api, Project } from './api';

export type Status = 'loading' | 'ready' | 'error';

export class Queue {
  /** loading: first load. error: nothing could be loaded. ready: items are shown. */
  status = $state<Status>('loading');
  projects = $state<Project[]>([]);
  revision = $state<number>();
  /** A refresh failed while data was already on screen. */
  stale = $state(false);

  #api: Api;
  #last = '';
  #inflight: Promise<void> | null = null;
  #again = false;
  busy = $state(false);
  error = $state('');
  #generation = 0;

  constructor(api: Api) {
    this.#api = api;
  }

  /** One load at a time; a request during a load runs once more after it. */
  refresh = (): Promise<void> => {
    if (this.#inflight) {
      this.#again = true;
      return this.#inflight;
    }
    this.#inflight = this.#load().finally(() => {
      this.#inflight = null;
      if (this.#again) {
        this.#again = false;
        void this.refresh();
      }
    });
    return this.#inflight;
  };

  retry = (): Promise<void> => {
    if (this.status === 'error') this.status = 'loading';
    return this.refresh();
  };

  async #load() {
    const generation = this.#generation;
    try {
      const { projects: items, revision } = await this.#api.dashboard();
      if (generation !== this.#generation) {
        this.#again = true; // outdated: load once more instead
        return;
      }
      this.revision = revision;
      const key = JSON.stringify(items);
      if (key !== this.#last) {
        this.#last = key;
        this.projects = items;
      }
      this.stale = false;
      this.status = 'ready';
    } catch {
      if (this.status === 'ready') this.stale = true;
      else this.status = 'error';
    }
  }

  async act(action: () => Promise<unknown>) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      await action();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Please try again.';
    } finally {
      // An event may have persisted even when opening Pana chat failed.
      this.#generation++;
      await this.refresh();
      this.busy = false;
    }
  }

  /** Start listening for changes. Returns the cleanup function (use it from onMount). */
  watch(pollMs = 10_000): () => void {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return; // only the Pana app
      const d = event.data;
      if (d?.type === 'mano-trick-data-changed' && d.trick_id === this.#api.trickId)
        void this.refresh();
    };
    const onVisible = () => {
      if (!document.hidden) void this.refresh();
    };
    const timer = setInterval(onVisible, pollMs);
    window.addEventListener('message', onMessage);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('message', onMessage);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }
}
