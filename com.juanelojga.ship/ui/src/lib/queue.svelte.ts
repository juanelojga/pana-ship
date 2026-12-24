// Screen state for the review queue, with Svelte 5 runes.
// Freshness rules from docs/frontend.md §4: the agent can change data from chat at any
// moment, so refetch on `mano-trick-data-changed`, on becoming visible, and on a light
// poll while visible; skip unchanged data so focus and scroll survive.
import { HandlerError, type Api, type Project } from './api';

const failures = {
  review: 'Could not confirm the review started. Check the queue and GitHub before trying again.',
  merge: 'Could not confirm the merge. Check GitHub and refresh PRs before trying again.',
  repository:
    'Could not confirm the repository change. Check the saved repository in the project picker before trying again.',
  sync: 'Could not sync Board. Check your connection and choose Sync Board again.',
  comment:
    'Could not confirm the comment decision. Check GitHub and the saved review before trying again.',
  private:
    'Could not confirm the review stayed private. Check the saved review before trying again.',
  ci: 'Could not confirm the CI recheck. Check the latest results before trying again.',
  conflict: 'Could not open the conflict draft. Refresh PRs and try again.',
  paco: 'Could not confirm the request. Check Pana chat and Slack before trying again.',
};
type Action = keyof typeof failures;
export type PullTarget = Pick<
  Parameters<Api['workflowStarted']>[0],
  'project' | 'repository' | 'number'
>;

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
  #queued: Promise<void> | null = null;
  action = $state<Action>();
  busy = $derived(!!this.action);
  target = $state<PullTarget>();
  failure = $state<{ action: Action; message: string; target?: PullTarget }>();
  #generation = 0;

  constructor(api: Api) {
    this.#api = api;
  }

  /** Wait for a read started after this request. Overlapping callers share one follow-up. */
  refresh = (): Promise<void> => {
    if (this.#inflight) {
      return (this.#queued ??= this.#inflight.then(() => {
        this.#queued = null;
        return this.refresh();
      }));
    }
    this.#inflight = this.#load().finally(() => {
      this.#inflight = null;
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
      if (generation !== this.#generation) return;
      this.revision = revision;
      const key = JSON.stringify(items);
      if (key !== this.#last) {
        this.#last = key;
        this.projects = items;
      }
      this.stale = false;
      this.status = 'ready';
    } catch {
      if (generation !== this.#generation) return;
      if (this.status === 'ready') this.stale = true;
      else this.status = 'error';
    }
  }

  async act(action: Action, send: () => Promise<unknown>, target?: PullTarget) {
    if (this.busy || this.stale) return false;
    this.action = action;
    this.target = target;
    this.failure = undefined;
    try {
      await send();
      return true;
    } catch (error) {
      const message = error instanceof HandlerError ? error.message : failures[action];
      this.failure = { action, message, target };
      return false;
    } finally {
      // An event may have persisted even when opening Pana chat failed.
      this.#generation++;
      await this.refresh();
      this.action = undefined;
      this.target = undefined;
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
    const timer = setInterval(() => {
      if (!this.#inflight) onVisible();
    }, pollMs);
    window.addEventListener('message', onMessage);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('message', onMessage);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }
}
