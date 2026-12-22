// The only file that knows about the SDK. Tests pass a stub with the same shape.
export function createApi(trick) {
  async function call(request) {
    const r = await request; // the SDK throws on non-2xx
    if (r && r.ok === false) throw new Error(r.error || 'Something went wrong');
    return r;
  }
  return {
    listNotes: async () => (await call(trick.query('list_notes'))).items,
    addNote: (text) => call(trick.sendEvent('note_added', { text })),
  };
}
