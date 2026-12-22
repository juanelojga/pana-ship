import { render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import App from './App.svelte';
import { createApi, type Api } from './lib/api';

// Every api method fails unless a test replaces it, so new handlers need no change here.
const sdk = { id: 'com.test', query: vi.fn(), sendEvent: vi.fn(), notify: vi.fn() };
const api = (listNotes: Api['listNotes']): Api => ({
  ...createApi(sdk),
  listNotes,
  removeNote: vi.fn(),
});

describe('App', () => {
  it('lists notes as text', async () => {
    render(App, { api: api(async () => [{ id: 1, text: '<b>Buy milk</b>' }]) });
    expect(await screen.findByText('<b>Buy milk</b>')).toBeTruthy();
  });

  it('says what to ask Pana when empty', async () => {
    render(App, { api: api(async () => []) });
    expect(await screen.findByText('No notes yet')).toBeTruthy();
  });

  it('offers Try again when loading fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(App, {
      api: api(async () => {
        throw new Error('Request failed: 500');
      }),
    });
    expect(await screen.findByText("Couldn't load your notes")).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });
});
