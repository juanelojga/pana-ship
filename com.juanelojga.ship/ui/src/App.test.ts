import { render, screen, fireEvent } from '@testing-library/svelte';
import { it, expect, vi } from 'vitest';
import App from './App.svelte';
import { createApi } from './lib/api';
import { Trick } from './dev/mock-sdk';

const setup = () => createApi(Trick({ id: 'com.test' }));
it('shows Board setup before scanning', async () => {
  const api = setup();
  api.dashboard = async () => ({ ok: true, projects: [] });
  render(App, { api });
  expect(await screen.findByText('Connect Board')).toBeTruthy();
});
it('reviews only on request and displays evidence as text', async () => {
  const api = setup();
  const history = vi.spyOn(api, 'reviewHistory');
  const start = vi.spyOn(api, 'reviewStarted');
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'Review changes' });
  expect(start).not.toHaveBeenCalled();
  expect(history).not.toHaveBeenCalled();
  await fireEvent.click(screen.getByText('Keep invoice totals in sync'));
  expect(await screen.findByText('src/invoices.py')).toBeTruthy();
  expect(history).toHaveBeenCalledTimes(1);
  await fireEvent.click(button);
  expect(start).toHaveBeenCalledWith({ project: 'demo', refresh: false });
});
it('offers a retry for failed reads', async () => {
  const api = setup();
  api.dashboard = vi.fn().mockRejectedValue(new Error('offline'));
  render(App, { api });
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
});
