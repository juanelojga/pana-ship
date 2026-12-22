import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, validate } from '../../gui/lib/view.js';

test('ready, empty and error states', async () => {
  assert.equal((await load({ listNotes: async () => [{ id: 1, text: 'a' }] })).status, 'ready');
  assert.equal((await load({ listNotes: async () => [] })).status, 'empty');
  const s = await load({
    listNotes: async () => {
      throw new Error('Request failed: 500');
    },
  });
  assert.equal(s.status, 'error');
  assert.doesNotMatch(s.message, /500/, 'people see our copy, not the status code');
});

test('validate', () => {
  assert.equal(validate('  '), 'Write something first.');
  assert.equal(validate('x'.repeat(501)), 'Keep it under 500 characters.');
  assert.equal(validate('Milk'), null);
});
