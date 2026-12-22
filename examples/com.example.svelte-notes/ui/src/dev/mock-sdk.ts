// Local development only: never part of the build (see main.ts).
// Same shape and failure modes as the real SDK (docs/frontend.md §16).
//
// In the browser console:
//   localStorage.mockMode = 'empty' | 'error' | 'slow' | ''   then reload
//   mock.add('Buy milk')     what Pana does when the person says "note that…"
//   mock.reset()             back to the seed data
import type { QueryParams, TrickSdk } from '../lib/sdk';
import type { Note } from '../lib/api';

interface Db {
  next: number;
  items: Note[];
}

const KEY = 'mock-com.example.svelte-notes';
const seed = (): Db => ({
  next: 4,
  items: [
    { id: 1, text: 'Call the plumber before Friday' },
    { id: 2, text: 'Renew passport' },
    { id: 3, text: 'Ana prefers the window seat' },
  ],
});

type Handler = (db: Db, input: Record<string, unknown>) => unknown;

// Mirror manifest.json: one function per query and event.
const handlers: { query: Record<string, Handler>; event: Record<string, Handler> } = {
  query: {
    list_notes: (db) => ({ ok: true, items: db.items }),
    overview: (db) => ({ ok: true, count: db.items.length }),
    // pana:mock-query (npm run trick:add inserts query handlers above this line)
  },
  event: {
    note_added: (db, { text }) => {
      const t = String(text ?? '').trim();
      if (!t) return { ok: false, error: 'A note needs some text.' };
      db.items.push({ id: db.next++, text: t });
      return { ok: true, id: db.next - 1 };
    },
    note_removed: (db, { id }) => {
      const before = db.items.length;
      db.items = db.items.filter((n) => n.id !== Number(id));
      return db.items.length < before
        ? { ok: true }
        : { ok: false, error: 'That note no longer exists.' };
    },
    // pana:mock-event (npm run trick:add inserts event handlers above this line)
  },
};

const read = (): Db => JSON.parse(localStorage.getItem(KEY) || 'null') || seed();
const write = (db: Db) => localStorage.setItem(KEY, JSON.stringify(db));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Trick({ id }: { id: string }): TrickSdk {
  async function run(kind: 'query' | 'event', name: string, input: Record<string, unknown>) {
    const mode = localStorage.getItem('mockMode') || '';
    await wait(mode === 'slow' ? 3000 : 150);
    if (mode === 'error') throw new Error('Request failed: 500');
    const fn = handlers[kind][name];
    if (!fn) throw new Error('Request failed: 404');
    const db = mode === 'empty' ? { next: 1, items: [] } : read();
    const out = fn(db, input);
    if (kind === 'event' && mode !== 'empty') write(db);
    return structuredClone(out);
  }

  const sdk: TrickSdk = {
    id,
    query: (name: string, params: QueryParams = {}) =>
      run(
        'query',
        name,
        Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
      ) as never,
    sendEvent: (name: string, payload: Record<string, unknown> = {}) =>
      run('event', name, payload) as never,
    notify: async (message: string) => console.info('[mock notify]', message),
  };

  // What the agent would do from chat, followed by Pana's data-changed message.
  Object.assign(window, {
    mock: {
      add: async (text: string) => {
        const out = await sdk.sendEvent('note_added', { text });
        window.postMessage({ type: 'mano-trick-data-changed', trick_id: id }, '*');
        return out;
      },
      reset: () => {
        localStorage.removeItem(KEY);
        window.postMessage({ type: 'mano-trick-data-changed', trick_id: id }, '*');
      },
    },
  });
  return sdk;
}
