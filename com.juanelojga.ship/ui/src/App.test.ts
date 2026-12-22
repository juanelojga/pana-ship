import { cleanup, render, screen, fireEvent } from '@testing-library/svelte';
import { afterEach, it, expect, vi } from 'vitest';
import App from './App.svelte';
import { createApi } from './lib/api';
import { Trick } from './dev/mock-sdk';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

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
  const start = vi.spyOn(api, 'prReviewStarted');
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'List open PRs' });
  expect(start).not.toHaveBeenCalled();
  expect(history).not.toHaveBeenCalled();
  await fireEvent.click(screen.getByText('Keep invoice totals in sync'));
  expect(await screen.findAllByText('src/invoices.py')).toHaveLength(2);
  expect(history).toHaveBeenCalledTimes(1);
  await fireEvent.click(button);
  const row = await screen.findByRole('button', { name: 'Review PR #211' });
  expect(start).not.toHaveBeenCalled();
  expect(screen.queryByText('Re-review all')).toBeNull();
  await fireEvent.click(row);
  expect(start).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledWith({
    project: 'demo',
    repository: 'example/workspace',
    number: 211,
    refresh: false,
    fix_repository: '',
  });
  expect(await screen.findByText('Saved reviews · 4')).toBeTruthy();
});
it('offers a retry for failed reads', async () => {
  const api = setup();
  api.dashboard = vi.fn().mockRejectedValue(new Error('offline'));
  render(App, { api });
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
});

it('saves verified fixes per repository without asking for branch names', async () => {
  const api = setup();
  render(App, { api });
  await fireEvent.click(await screen.findByText('Repository settings · Review only'));
  expect(screen.queryByLabelText('Trusted branches')).toBeNull();
  const checkbox = screen.getByRole<HTMLInputElement>('checkbox', { name: /Push verified fixes/ });
  expect(checkbox.checked).toBe(false);
  await fireEvent.click(checkbox);
  await fireEvent.click(screen.getByText('Save settings'));
  await fireEvent.click(await screen.findByText('Repository settings · Verified fixes enabled'));
  const saved = screen.getByRole<HTMLInputElement>('checkbox', { name: /Push verified fixes/ });
  expect(saved.checked).toBe(true);
  await fireEvent.input(screen.getByLabelText('GitHub repository'), {
    target: { value: 'other/app' },
  });
  expect(saved.disabled).toBe(true);
  expect(saved.checked).toBe(false);
  await fireEvent.click(screen.getByText('Save settings'));
  expect(await screen.findByText('Repository settings · Review only')).toBeTruthy();
});

it('confirms the repository before a single review can push fixes', async () => {
  const api = setup();
  await api.projectSaved({ project: 'demo', repository: 'example/workspace', push_fixes: true });
  const start = vi.spyOn(api, 'prReviewStarted').mockResolvedValue({ ok: true, run: 'demo' });
  render(App, { api });
  // jsdom omits the native dialog methods.
  const modal = screen.getByRole<HTMLDialogElement>('alertdialog', { hidden: true });
  modal.showModal = () => {
    modal.open = true;
  };
  await fireEvent.click(await screen.findByRole('button', { name: 'List open PRs' }));
  const review = await screen.findByRole('button', { name: 'Review again PR #208' });
  await fireEvent.click(review);
  expect(start).not.toHaveBeenCalled();
  const dialog = screen.getByRole<HTMLDialogElement>('alertdialog');
  expect(dialog.textContent).toContain('example/workspace');
  expect(dialog.textContent).toContain('#208');
  dialog.open = false;
  dialog.returnValue = 'cancel';
  await fireEvent(dialog, new Event('close'));
  expect(start).not.toHaveBeenCalled();
  await fireEvent.click(review);
  dialog.open = false;
  dialog.returnValue = 'confirm';
  await fireEvent(dialog, new Event('close'));
  expect(start).toHaveBeenCalledWith({
    project: 'demo',
    number: 208,
    repository: 'example/workspace',
    refresh: true,
    fix_repository: 'example/workspace',
  });
});

it('can list PRs during another project’s review without allowing a second review', async () => {
  const api = setup();
  const data = await api.dashboard();
  data.projects[1].run = 'active';
  data.projects[1].repository = 'example/docs';
  api.dashboard = async () => data;
  render(App, { api });
  const list = await screen.findByRole<HTMLButtonElement>('button', { name: 'List open PRs' });
  expect(list.disabled).toBe(false);
  await fireEvent.click(list);
  expect(
    (await screen.findByRole<HTMLButtonElement>('button', { name: 'Review PR #211' })).disabled,
  ).toBe(true);
  await fireEvent.click(screen.getByText('Repository settings · Review only'));
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save settings' }).disabled).toBe(
    false,
  );
});

it('keeps the previous PR list on a failed refresh without starting a review', async () => {
  const api = setup();
  const start = vi.spyOn(api, 'prReviewStarted');
  const list = vi.spyOn(api, 'openPulls');
  render(App, { api });
  await fireEvent.click(await screen.findByText('List open PRs'));
  await screen.findByRole('button', { name: 'Review PR #211' });
  list.mockRejectedValueOnce(new Error('Request failed: 500'));
  await fireEvent.click(screen.getByText('Refresh PRs'));
  expect((await screen.findByRole('alert')).textContent).toContain('Could not load open PRs');
  expect(screen.getByRole('button', { name: 'Review PR #211' })).toBeTruthy();
  expect(start).not.toHaveBeenCalled();
});

it('confirms a single squash merge, supports cancel, and preserves saved reviews', async () => {
  const api = setup();
  const merge = vi.spyOn(api, 'prSquashMerged');
  const review = vi.spyOn(api, 'prReviewStarted');
  render(App, { api });
  const dialog = screen.getByRole<HTMLDialogElement>('alertdialog', { hidden: true });
  dialog.showModal = () => {
    dialog.open = true;
  };
  await fireEvent.click(await screen.findByText('List open PRs'));
  const button = await screen.findByRole('button', { name: 'Squash and merge PR #205' });
  await fireEvent.click(button);
  expect(dialog.textContent).toContain('example/workspace');
  expect(dialog.textContent).toContain('release/next');
  expect(dialog.textContent).toContain('dec2b41');
  expect(dialog.textContent).toContain('Restore saved filters');
  expect(merge).not.toHaveBeenCalled();
  dialog.open = false;
  dialog.returnValue = 'cancel';
  await fireEvent(dialog, new Event('close'));
  expect(merge).not.toHaveBeenCalled();
  await fireEvent.click(button);
  dialog.open = false;
  dialog.returnValue = 'confirm';
  await fireEvent(dialog, new Event('close'));
  expect(merge).toHaveBeenCalledTimes(1);
  expect(merge).toHaveBeenCalledWith({
    project: 'demo',
    repository: 'example/workspace',
    number: 205,
    head: 'dec2b41'.padEnd(40, '0'),
    base: '0d2e1ab'.padEnd(40, '0'),
  });
  expect(await screen.findByText(/Squash merged PR #205/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Squash and merge PR #205' })).toBeNull();
  expect(screen.getByText('Saved reviews · 3')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Review PR #211' })).toBeTruthy();
  expect(review).not.toHaveBeenCalled();
});

it('allows manual merge of a blocked PR and leaves it open if GitHub declines', async () => {
  const api = setup();
  const merge = vi.spyOn(api, 'prSquashMerged').mockRejectedValue(new Error('Request failed: 504'));
  render(App, { api });
  const dialog = screen.getByRole<HTMLDialogElement>('alertdialog', { hidden: true });
  dialog.showModal = () => {
    dialog.open = true;
  };
  await fireEvent.click(await screen.findByText('List open PRs'));
  const button = await screen.findByRole('button', { name: 'Squash and merge PR #199' });
  await fireEvent.click(button);
  expect(dialog.textContent).toContain('Blocked');
  expect(merge).not.toHaveBeenCalled();
  dialog.open = false;
  dialog.returnValue = 'confirm';
  await fireEvent(dialog, new Event('close'));
  expect((await screen.findByRole('alert')).textContent).toContain('Check GitHub');
  expect(merge).toHaveBeenCalledTimes(1);
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Squash and merge PR #199' }).disabled,
  ).toBe(true);
  expect(screen.queryByText(/Squash merged PR/)).toBeNull();
});

it('shows the covered files, missing patches and dependency evidence', async () => {
  render(App, { api: setup() });
  await fireEvent.click(await screen.findByText('Keep invoice totals in sync'));
  expect(await screen.findByText('Reviewed 2 of 3 changed files')).toBeTruthy();
  expect(screen.getByText('public/logo.png')).toBeTruthy();
  expect(screen.getByText(/Possible imports.*src\/totals.py/)).toBeTruthy();
});

it('distinguishes reviewed risks, severity and observed CI from missing checks', async () => {
  render(App, { api: setup() });
  await fireEvent.click(await screen.findByText('Keep invoice totals in sync'));
  await screen.findByText('GitHub checks');
  for (const label of [
    'Security practices',
    'Performance',
    'Test coverage',
    'Visual design & UX',
    'high',
    'Ship / Browser',
    'Visual regression · Not reported',
  ]) {
    expect(screen.getByText(label)).toBeTruthy();
  }
});

it('refreshes only GitHub checks without starting a review', async () => {
  const api = setup();
  const refresh = vi.spyOn(api, 'ciRefreshed');
  const start = vi.spyOn(api, 'prReviewStarted');
  render(App, { api });
  await fireEvent.click(await screen.findByText('Restore saved filters'));
  await fireEvent.click(await screen.findByRole('button', { name: 'Recheck CI' }));
  expect(refresh).toHaveBeenCalledExactlyOnceWith({ review: 3 });
  expect(await screen.findByText(/CI checked ·/)).toBeTruthy();
  expect(start).not.toHaveBeenCalled();
});

it('does not carry Ready across a change of Board ticket on the same commit', async () => {
  const api = setup();
  const list = api.openPulls;
  api.openPulls = async (input) => {
    const data = await list(input);
    return {
      ...data,
      pulls: data.pulls.map((pr) =>
        pr.number === 205 ? { ...pr, title: 'APP-96 Change filters', ticket: 'APP-96' } : pr,
      ),
    };
  };
  render(App, { api });
  const dialog = screen.getByRole<HTMLDialogElement>('alertdialog', { hidden: true });
  dialog.showModal = () => {
    dialog.open = true;
  };
  await fireEvent.click(await screen.findByText('List open PRs'));
  expect(await screen.findByText(/Last review · Earlier revision/)).toBeTruthy();
  await fireEvent.click(await screen.findByRole('button', { name: 'Squash and merge PR #205' }));
  expect(dialog.textContent).toContain('Ship reviewed an earlier revision');
});
