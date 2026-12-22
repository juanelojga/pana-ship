// Screen state for the notes list, with Svelte 5 runes.
// Freshness rules from docs/frontend.md §4: the agent can change data from chat at any
// moment, so refetch on `mano-trick-data-changed`, on becoming visible, and on a light
// poll while visible; skip unchanged data so focus and scroll survive.
import type { Api, Note } from './api';

export type Status = 'loading' | 'ready' | 'error';

export class NotesStore {
  /** loading: first load. error: nothing could be loaded. ready: items are shown. */
  status = $state<Status>('loading');
  items = $state<Note[]>([]);
  /** A refresh failed while data was already on screen. */
  stale = $state(false);

  #api: Api;
  #last = '';
  #inflight: Promise<void> | null = null;
  #again = false;
  /** Bumped by remove(): a load that started before it may still list the removed note. */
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
      const items = await this.#api.listNotes();
      if (generation !== this.#generation) {
        this.#again = true; // outdated: load once more instead
        return;
      }
      const key = JSON.stringify(items);
      if (key !== this.#last) {
        this.#last = key;
        this.items = items;
      }
      this.stale = false;
      this.status = 'ready';
    } catch (error) {
      console.error('list_notes failed', error);
      if (this.status === 'ready') this.stale = true;
      else this.status = 'error';
    }
  }

  /** Remove a note, then refetch either way: on failure it may already be gone. */
  async remove(id: number) {
    try {
      await this.#api.removeNote(id);
      this.#generation++;
      this.items = this.items.filter((n) => n.id !== id);
      this.#last = JSON.stringify(this.items);
    } finally {
      void this.refresh();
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
