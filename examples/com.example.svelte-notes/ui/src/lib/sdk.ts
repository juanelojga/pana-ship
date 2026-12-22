// The shape of the Trick SDK (`{{CP_BASE_URL}}/sdk/trick.v3.js`), docs/frontend.md §3.
// Pana serves the real one; src/dev/mock-sdk.ts and the tests implement the same shape.
export type QueryParams = Record<string, string | number | boolean>;

export interface TrickSdk {
  readonly id: string;
  /** GET a query. Params arrive at the handler as strings. Throws on non-2xx. */
  query<T = unknown>(name: string, params?: QueryParams): Promise<T>;
  /** POST an event with a JSON payload. Throws on non-2xx. */
  sendEvent<T = unknown>(name: string, payload?: Record<string, unknown>): Promise<T>;
  /** Wake the agent with a message (max 500 characters). */
  notify(message: string, options?: { spawnSession?: boolean; showChat?: boolean }): Promise<void>;
}

/** What every handler in this trick prints. */
export interface Result {
  ok: boolean;
  error?: string;
}
