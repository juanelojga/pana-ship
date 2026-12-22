// The only file that knows handler names. Components and stores call this, never the SDK.
import type { Result, TrickSdk } from './sdk';

export interface Note {
  id: number;
  text: string;
}

// pana:types (npm run trick:add inserts reply types above this line)

/** A handler can fail two ways: the SDK throws (non-2xx), or it returns { ok: false }. */
export async function call<T extends Result>(request: Promise<T>): Promise<T> {
  const r = await request;
  if (r && r.ok === false) throw new Error(r.error || 'Something went wrong');
  return r;
}

export function createApi(trick: TrickSdk) {
  return {
    trickId: trick.id,
    listNotes: async (): Promise<Note[]> =>
      (await call(trick.query<Result & { items: Note[] }>('list_notes'))).items,
    removeNote: (id: number) => call(trick.sendEvent<Result>('note_removed', { id })),
    // pana:api (npm run trick:add inserts methods above this line)
  };
}

export type Api = ReturnType<typeof createApi>;
