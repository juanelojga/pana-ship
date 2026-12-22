import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../../gui/lib/api.js';

// A stub with the SDK's shape: query/sendEvent resolve to the handler's JSON,
// or throw on a non-2xx response.
function stubTrick(responses = {}) {
  const calls = [];
  const reply = async (name, input) => {
    calls.push([name, input]);
    const r = responses[name];
    if (r instanceof Error) throw r;
    return r;
  };
  return { calls, id: 'com.example.notes', query: reply, sendEvent: reply, notify: async () => {} };
}

test('listNotes returns the items', async () => {
  const api = createApi(stubTrick({ list_notes: { ok: true, items: [{ id: 1, text: 'Milk' }] } }));
  assert.deepEqual(await api.listNotes(), [{ id: 1, text: 'Milk' }]);
});

test('{ ok: false } from a 200 is treated as an error', async () => {
  const api = createApi(stubTrick({ note_added: { ok: false, error: 'A note needs some text.' } }));
  await assert.rejects(api.addNote(''), /needs some text/);
});

test('a thrown SDK error propagates', async () => {
  const api = createApi(stubTrick({ list_notes: new Error('Request failed: 504') }));
  await assert.rejects(api.listNotes(), /504/);
});

test('addNote sends the event the manifest declares', async () => {
  const trick = stubTrick({ note_added: { ok: true } });
  await createApi(trick).addNote('Milk');
  assert.deepEqual(trick.calls, [['note_added', { text: 'Milk' }]]);
});
