import { within, cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { afterEach, it, expect, vi, onTestFinished } from 'vitest';
import App from './App.svelte';
import { deferred } from './dev/deferred';
import { createApi, HandlerError } from './lib/api';
import { Trick, writeMockDb } from './dev/mock-sdk';

afterEach(() => {
  cleanup();
  localStorage.clear();
  history.replaceState(null, '', '/');
});

const setup = () => createApi(Trick({ id: 'com.test' }));

function askPaco(number: number) {
  return screen.getByRole('button', { name: `Ask Paco about PR #${number} via Slack` });
}

function expectPacoDisabled(number: number, reason: RegExp) {
  const button = askPaco(number);
  expect(button.getAttribute('aria-disabled')).toBe('true');
  expect(button.getAttribute('data-pana-tooltip')).toMatch(reason);
}

function reviewDialog() {
  const dialog = screen.getByRole<HTMLDialogElement>('dialog', { hidden: true });
  dialog.showModal = () => {
    dialog.open = true;
  };
  return dialog;
}

async function closeDialog(dialog: HTMLDialogElement, value: string) {
  dialog.returnValue = value;
  dialog.open = false;
  await fireEvent(dialog, new Event('close'));
}

async function openInvoiceReview() {
  await screen.findByRole('region', { name: 'Open pull requests' });
  await fireEvent.click(screen.getByText('Review details for #208'));
}

it('squash merges only the confirmed PR revision and keeps the saved review', async () => {
  const api = setup();
  const merge = vi.spyOn(api, 'prSquashMerged');
  const review = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'Merge PR #205' });
  expect(button.textContent?.trim()).toBe('Merge');
  const dialog = reviewDialog();
  await fireEvent.click(button);
  for (const text of [
    'Squash and merge',
    'example/workspace',
    '#205',
    'Restore saved filters',
    'release/next',
    'dec2b41',
    'Ready for review',
  ])
    expect(dialog.textContent).toContain(text);
  expect(merge).not.toHaveBeenCalled();
  await closeDialog(dialog, 'cancel');
  expect(merge).not.toHaveBeenCalled();
  await fireEvent.click(button);
  await closeDialog(dialog, 'confirm');
  expect(screen.getByRole('combobox').getAttribute('aria-disabled')).toBe('true');
  expect(merge).toHaveBeenCalledExactlyOnceWith({
    project: 'demo',
    repository: 'example/workspace',
    number: 205,
    head: 'dec2b41'.padEnd(40, '0'),
    base: '0d2e1ab'.padEnd(40, '0'),
  });
  expect(await screen.findByText(/Squash merged PR #205/)).toBeTruthy();
  await waitFor(() => expect(screen.queryByText('Restore saved filters')).toBeNull());
  expect(screen.getByRole('combobox').getAttribute('aria-disabled')).not.toBe('true');
  expect(screen.getByText('Keep invoice totals in sync')).toBeTruthy();
  expect(review).not.toHaveBeenCalled();
  expect((await api.reviewHistory({ review: '3' })).reviews).toHaveLength(2);
  expect((await api.openPulls({ project: 'demo', page: '1' })).pulls.map((p) => p.number)).toEqual([
    211, 208, 199,
  ]);
});

it.each([
  [211, 208],
  [199, 205],
  [211, null],
])('returns from merging #%s to the surviving PR or empty heading (%s)', async (number, target) => {
  const api = setup();
  if (!target) {
    const { projects } = await api.dashboard();
    const { pulls } = await api.openPulls({ project: 'demo', page: '1' });
    writeMockDb({ projects, pulls: [pulls[0]] });
  }
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'Merge PR #' + number });
  const dialog = reviewDialog();
  await fireEvent.click(button);
  expect(screen.getByRole('alertdialog')).toBe(dialog);
  await closeDialog(dialog, 'cancel');
  expect(document.activeElement).toBe(button);
  await fireEvent.click(button);
  await closeDialog(dialog, 'confirm');
  const outcome = await screen.findByText('Squash merged PR #' + number, { exact: false });
  const next = target
    ? screen.getByRole('button', { name: 'Review PR #' + target }).closest('article')
    : screen.getByText('No open PRs targeting release/next');
  await waitFor(() => expect(document.activeElement).toBe(next));
  expect(next?.getAttribute('aria-describedby')).toBe(outcome.id);
});

it('disables merge on drafts and when the PR list is stale', async () => {
  const api = setup();
  const list = await api.openPulls({ project: 'demo', page: '1' });
  list.pulls[0].draft = true;
  vi.spyOn(api, 'openPulls').mockResolvedValueOnce(list).mockRejectedValue(new Error('offline'));
  render(App, { api });
  const draft = await screen.findByRole<HTMLButtonElement>('button', { name: 'Merge PR #211' });
  expect(draft.disabled).toBe(true);
  await fireEvent.click(screen.getByText('Refresh PRs'));
  await screen.findByRole('alert');
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Merge PR #205' }).disabled).toBe(
    true,
  );
});

it('requires a refresh after an uncertain merge and never retries automatically', async () => {
  const api = setup();
  const merge = vi.spyOn(api, 'prSquashMerged').mockRejectedValue(new Error('Network interrupted'));
  render(App, { api });
  const button = await screen.findByRole<HTMLButtonElement>('button', { name: 'Merge PR #199' });
  const dialog = reviewDialog();
  await fireEvent.click(button);
  expect(dialog.textContent).toContain('Blocked');
  await closeDialog(dialog, 'confirm');
  expect((await screen.findByRole('alert')).textContent).toContain('Check GitHub');
  expect(button.disabled).toBe(true);
  expect(screen.queryByText(/Squash merged/)).toBeNull();
  await fireEvent.click(screen.getByText('Refresh PRs'));
  await waitFor(() => expect(button.disabled).toBe(false));
  expect(merge).toHaveBeenCalledTimes(1);
});

it('refuses to merge a different revision after confirmation in the mock', async () => {
  const api = setup();
  const pr = (await api.openPulls({ project: 'demo', page: '1' })).pulls[0];
  await expect(
    api.prSquashMerged({
      project: 'demo',
      repository: 'example/workspace',
      number: pr.number,
      head: 'c'.repeat(40),
      base: pr.base,
    }),
  ).rejects.toThrow('PR or target changed');
});

it('announces a single explicit Board sync including when the project list is unchanged', async () => {
  const api = setup();
  const waiting = deferred<Awaited<ReturnType<typeof api.projectsSynced>>>();
  const sync = vi.spyOn(api, 'projectsSynced').mockReturnValueOnce(waiting.promise);
  render(App, { api });
  const button = await screen.findByRole<HTMLButtonElement>('button', { name: 'Sync Board' });
  const status = document.querySelector('[aria-live="polite"][aria-atomic="true"]');
  expect(status?.textContent?.trim()).toBe('');
  await fireEvent.click(button);
  expect(button.getAttribute('aria-busy')).toBe('true');
  expect(screen.getByRole('button', { name: 'Syncing Board…' })).toBe(button);
  await fireEvent.click(button);
  expect(sync).toHaveBeenCalledTimes(1);
  waiting.resolve({ ok: true, count: 2 });
  expect(await screen.findByText(/Board synced.*2 projects/)).toBe(status);
  await waitFor(() => expect(button.disabled).toBe(false));
  sync.mockRejectedValueOnce(new Error('internal exception'));
  await fireEvent.click(button);
  expect(await screen.findByText(/Could not sync Board.*Sync Board again/)).toBeTruthy();
  expect(screen.queryByText(/Board synced/)).toBeNull();
  expect(screen.queryByText(/internal exception/)).toBeNull();
});

it('shows Board setup before scanning', async () => {
  const api = setup();
  api.dashboard = async () => ({ ok: true, projects: [] });
  render(App, { api });
  expect(await screen.findByText('Connect Board')).toBeTruthy();
});
it('keeps Review on the chosen PR until the owner explicitly opens provider setup', async () => {
  const api = setup();
  const configuration = await api.configuration();
  configuration.settings.provider = '';
  writeMockDb({ projects: (await api.dashboard()).projects, configuration });
  const start = vi.spyOn(api, 'workflowStarted');
  const estimate = vi.spyOn(api, 'reviewEstimate');
  render(App, { api });
  const review = await screen.findByRole('button', { name: 'Review PR #211' });
  const dialog = reviewDialog();
  await fireEvent.click(review);
  expect(dialog.open).toBe(true);
  expect(dialog.textContent).toContain('example/workspace #211');
  expect(dialog.textContent).toContain('default provider');
  expect(within(dialog).queryByRole('button', { name: /Review and post|Start review/ })).toBeNull();
  await closeDialog(dialog, 'cancel');
  expect(review.isConnected).toBe(true);
  await fireEvent.click(review);
  const setupButton = within(dialog).getByRole<HTMLButtonElement>('button', {
    name: 'Configure provider',
  });
  await closeDialog(dialog, setupButton.value);
  expect(await screen.findByLabelText('Default provider')).toBeTruthy();
  expect(start).not.toHaveBeenCalled();
  expect(estimate).not.toHaveBeenCalled();
});

it('keeps the PR dialog open while settings load and lets the owner retry a failed load', async () => {
  const api = setup();
  let fail!: (reason: Error) => void;
  const loading = new Promise<never>((_, reject) => (fail = reject));
  vi.spyOn(api, 'configuration').mockReturnValueOnce(loading);
  const start = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  const review = await screen.findByRole('button', { name: 'Review PR #211' });
  const dialog = reviewDialog();
  await fireEvent.click(review);
  expect(within(dialog).getByRole('status').textContent).toContain('Loading settings');
  fail(new Error('Offline'));
  await fireEvent.click(await within(dialog).findByRole('button', { name: 'Reload settings' }));
  expect(await within(dialog).findByRole('button', { name: 'Review and post' })).toBeTruthy();
  expect(start).not.toHaveBeenCalled();
  await closeDialog(dialog, 'confirm');
  expect(start).toHaveBeenCalledWith(
    expect.objectContaining({ number: 211, workflow: 'standard' }),
  );
  await screen.findByText('Reviewed d8f3b240');
});

it('keeps workflow changes and the keyboard-readable cost in a single review form', async () => {
  const api = setup();
  const configuration = await api.configuration();
  const { workflows } = configuration.settings;
  workflows.push({
    ...workflows[0],
    name: 'Offline report',
    id: 'private',
    overrides: { posting: 'never' },
  });
  writeMockDb({ projects: (await api.dashboard()).projects, configuration });
  const start = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  const opener = await screen.findByRole('button', { name: 'Review PR #211' });
  const dialog = reviewDialog();
  await fireEvent.click(opener);
  expect(screen.getByRole('dialog', { name: 'Review PR #211?' })).toBe(dialog);
  expect(dialog.dataset.purpose).toBe('form');
  const body = within(dialog).getByRole('region', { name: /review details/i });
  expect(body.tabIndex).toBe(0);
  expect(body.textContent).toMatch(/Estimated AI calls/);
  expect(body.textContent).toContain('Pana AI');
  await fireEvent.change(within(body).getByLabelText('Workflow for this review'), {
    target: { value: 'private' },
  });
  expect(body.textContent).toContain('stays private');
  expect(within(dialog).getByRole('button', { name: 'Start review' })).toBeTruthy();
  await closeDialog(dialog, '');
  expect(start).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(opener);
});

it('reviews only on request and displays evidence as text', async () => {
  const api = setup();
  const history = vi.spyOn(api, 'reviewHistory');
  const start = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  const row = await screen.findByRole('button', { name: 'Review PR #211' });
  expect(start).not.toHaveBeenCalled();
  expect(history).not.toHaveBeenCalled();
  expect(screen.getAllByText('Keep invoice totals in sync')).toHaveLength(1);
  await fireEvent.click(screen.getByText('Partial review'));
  expect(await screen.findAllByText('src/invoices.py')).toHaveLength(2);
  expect(history).toHaveBeenCalledTimes(1);
  const comment = await screen.findByRole('link', { name: /View PR comment/ });
  expect(comment.getAttribute('href')).toBe(
    'https://github.com/example/workspace/pull/208#issuecomment-104',
  );

  expect(start).not.toHaveBeenCalled();
  expect(screen.queryByText('Re-review all')).toBeNull();
  const dialog = reviewDialog();
  await fireEvent.click(row);
  expect(dialog.textContent).toContain('example/workspace');
  expect(dialog.textContent).toContain('#211');
  expect(dialog.textContent).toContain('Add a payment reminder');
  expect(within(dialog).queryByRole('checkbox')).toBeNull();
  expect(dialog.textContent).toContain('new comment');
  expect(start).not.toHaveBeenCalled();
  await closeDialog(dialog, 'cancel');
  expect(start).not.toHaveBeenCalled();
  await fireEvent.click(row);
  await closeDialog(dialog, 'confirm');
  expect(start).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledWith({
    project: 'demo',
    repository: 'example/workspace',
    number: 211,
    workflow: 'standard',
    revision: 0,
    approval: expect.any(String),
    retry: 0,
  });
  expect(await screen.findByText('Reviewed d8f3b240')).toBeTruthy();
});
it('links every listed PR to GitHub before opening a review', async () => {
  const api = setup();
  const start = vi.spyOn(api, 'workflowStarted');
  const history = vi.spyOn(api, 'reviewHistory');
  render(App, { api });
  await screen.findByRole('region', { name: 'Open pull requests' });
  for (const number of [211, 208, 205, 199]) {
    const link = screen.getByRole('link', { name: 'Open PR #' + number + ' on GitHub' });
    expect(link.getAttribute('href')).toBe('https://github.com/example/workspace/pull/' + number);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  }
  expect(start).not.toHaveBeenCalled();
  expect(history).not.toHaveBeenCalled();
});

it('offers only comment-based review on drafts', async () => {
  const api = setup();
  const data = await api.openPulls({ project: 'demo', page: '1' });
  data.pulls.find((pr) => pr.number === 211)!.draft = true;
  api.openPulls = async () => data;
  render(App, { api });
  expect(await screen.findByRole('button', { name: 'Review PR #211' })).toBeTruthy();
  expect(screen.getByText(/Check the workflow and publishing policy/i)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /repair|auto.fix|fix.*#211/i })).toBeNull();
});

it('offers a retry for failed reads', async () => {
  const api = setup();
  api.dashboard = vi.fn().mockRejectedValue(new Error('offline'));
  render(App, { api });
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
});

it('keeps repository errors and edits with the affected project across navigation', async () => {
  const api = setup();
  render(App, { api });
  await fireEvent.click(await screen.findByText('Repository settings'));
  const repo = screen.getByLabelText<HTMLInputElement>('GitHub repository');
  await fireEvent.input(repo, { target: { value: 'invalid' } });
  await fireEvent.click(screen.getByText('Save settings'));
  const error = await screen.findByText(/Enter a GitHub repository as owner/);
  expect(repo.closest('details')?.open).toBe(true);
  expect(document.activeElement).toBe(repo);
  expect(repo.getAttribute('aria-invalid')).toBe('true');
  expect(repo.getAttribute('aria-describedby')).toContain(error.id);
  await fireEvent.input(repo, { target: { value: 'edited/name' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
  await fireEvent.click(await screen.findByRole('button', { name: 'Open PRs' }));
  const restored = await screen.findByLabelText<HTMLInputElement>('GitHub repository');
  expect(restored.value).toBe('edited/name');
  expect(restored.closest('details')?.open).toBe(true);
  expect(restored.getAttribute('aria-invalid')).not.toBe('true');
});

it('keeps an actionable repository error when both the write and the refresh fail', async () => {
  const api = setup();
  render(App, { api });
  await fireEvent.click(await screen.findByText('Repository settings'));
  vi.spyOn(api, 'projectSaved').mockRejectedValueOnce(new Error('Request failed: 500'));
  vi.spyOn(api, 'dashboard').mockRejectedValueOnce(new Error('internal transport exception'));
  const field = screen.getByLabelText<HTMLInputElement>('GitHub repository');
  await fireEvent.input(field, { target: { value: 'other/app' } });
  await fireEvent.click(screen.getByText('Save settings'));
  const retry = await screen.findByRole('button', { name: 'Try again' });
  expect(
    await within(field.closest('form')!).findByText(/could not confirm.*repository/i),
  ).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/500|exception/);
  await fireEvent.click(retry);
  await waitFor(() =>
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save settings' }).disabled).toBe(
      false,
    ),
  );
  expect(field.value).toBe('other/app');
  await fireEvent.click(screen.getByText('Save settings'));
  await screen.findByText('APP · other/app');
  expect(screen.queryByText(/could not confirm.*repository/i)).toBeNull();
});

it('saves just the repository mapping and reloads the PR list', async () => {
  const api = setup();
  const list = vi.spyOn(api, 'openPulls');
  const save = vi.spyOn(api, 'projectSaved');
  render(App, { api });
  await fireEvent.click(await screen.findByText('Repository settings'));
  expect(screen.queryByRole('checkbox')).toBeNull();
  expect(list).toHaveBeenCalledExactlyOnceWith({ project: 'demo', page: '1' });
  await fireEvent.input(screen.getByLabelText('GitHub repository'), {
    target: { value: 'other/app' },
  });
  await fireEvent.click(screen.getByText('Save settings'));
  expect(await screen.findByText('APP · other/app')).toBeTruthy();
  expect(save).toHaveBeenCalledExactlyOnceWith({ project: 'demo', repository: 'other/app' });
  expect(list).toHaveBeenCalledTimes(2);
});

it('shows the reviewed SHA and replaces repeat review with a check for changed inputs', async () => {
  const api = setup();
  const start = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  await screen.findByText('Reviewed a2d28c30');
  expect(screen.getByText('Reviewed dec2b410')).toBeTruthy();
  for (const number of [211, 208, 205, 199]) {
    const button = screen.getByRole('button', { name: `Review PR #${number}` });
    expect(button.textContent?.trim()).toBe('Review');
  }
  const dialog = reviewDialog();
  await fireEvent.click(screen.getByRole('button', { name: 'Review PR #208' }));
  expect(dialog.textContent).toContain('unchanged');
  await closeDialog(dialog, 'confirm');
  expect(start).toHaveBeenCalledExactlyOnceWith({
    project: 'demo',
    repository: 'example/workspace',
    number: 208,
    workflow: 'standard',
    revision: 0,
    approval: expect.any(String),
    retry: 0,
  });
  await waitFor(() =>
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Review PR #208' }).disabled).toBe(
      false,
    ),
  );
  const history = await api.reviewHistory({ review: '4' });
  expect(history.reviews).toHaveLength(1);
  expect(history.reviews[0].result.comment_id).toBe(104);
});

it('distinguishes failed checks from unverified CI and points to the free recheck', async () => {
  const api = setup();
  const data = await api.dashboard();
  const review = data.projects[0].reviews.find((r) => r.number === 205)!;
  review.result.status = 'ci';
  review.result.ci!.state = 'failed';
  api.dashboard = async () => data;
  render(App, { api });
  const row = await screen.findByRole('article', { name: 'Restore saved filters' });
  expect(row.textContent).toContain('CI failed');
  expect(row.textContent).not.toContain('CI unverified');
  expect(row.textContent).toContain('recheck CI without using AI credits');
});

it('retries a posted complete review with unverified CI only after confirmation', async () => {
  const api = setup();
  const { projects } = await api.dashboard();
  const result = projects[0].reviews.find((r) => r.number === 205)!.result;
  result.status = 'ci';
  result.ci!.state = 'missing';
  delete projects[0].reviews.find((r) => r.number === 208)!.result.comment_id;
  writeMockDb({ projects });
  const retry = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'Review PR #205' });
  expect(screen.queryByRole('button', { name: /Retry review/ })).toBeNull();
  const dialog = reviewDialog();
  await fireEvent.click(screen.getByRole('button', { name: 'Review PR #208' }));
  expect(within(dialog).queryByRole('checkbox')).toBeNull();
  await closeDialog(dialog, 'cancel');
  await fireEvent.click(button);
  const option = within(dialog).getByRole<HTMLInputElement>('checkbox', { name: 'Retry review' });
  expect(option.checked).toBe(false);
  expect(within(dialog).getByRole('button', { name: 'Review and post' })).toBeTruthy();
  await fireEvent.click(option);
  expect(within(dialog).getByRole('button', { name: 'Retry and post' })).toBeTruthy();
  expect(dialog.textContent).toContain('dec2b41');
  expect(retry).not.toHaveBeenCalled();
  await closeDialog(dialog, 'confirm');
  expect(retry).toHaveBeenCalledExactlyOnceWith({
    project: 'demo',
    repository: 'example/workspace',
    number: 205,
    approval: expect.any(String),
    retry: 3,
    workflow: 'standard',
    revision: 0,
  });
  expect(
    await screen.findByText('Reviewing changes · Chunk 1/2', { selector: '.pana-badge' }),
  ).toBeTruthy();
});

it.each([
  ['ask', 'pending', 'Preview and edit the comment'],
  ['never', 'private', 'The report stays private'],
] as const)(
  'respects the %s publishing policy when retrying from Review',
  async (posting, publication, message) => {
    const api = setup();
    const { projects } = await api.dashboard();
    const config = await api.configuration();
    config.settings.workflows[0].overrides.posting = posting;
    const saved = projects[0].reviews.find((r) => r.number === 208)!;
    delete saved.result.comment_id;
    saved.result.publication = publication;
    writeMockDb({ projects, configuration: config });
    const start = vi.spyOn(api, 'workflowStarted');
    render(App, { api });
    const button = await screen.findByRole('button', { name: 'Review PR #208' });
    expectPacoDisabled(208, /published review/);
    const dialog = reviewDialog();
    await fireEvent.click(button);
    await fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Retry review' }));
    expect(dialog.textContent).toContain(message);
    expect(dialog.textContent).not.toContain('Retry and post');
    expect(within(dialog).getByRole('button', { name: 'Retry review' })).toBeTruthy();
    await closeDialog(dialog, 'confirm');
    expect(start).toHaveBeenCalledExactlyOnceWith({
      project: 'demo',
      repository: 'example/workspace',
      number: 208,
      approval: expect.any(String),
      retry: 4,
      workflow: 'standard',
      revision: config.revision,
    });
    await screen.findByText('Reviewing changes · Chunk 1/2', { selector: '.pana-badge' });
  },
);

it('stops a selected retry if the saved review changes while the dialog is open', async () => {
  const api = setup();
  const data = await api.dashboard();
  api.dashboard = async () => structuredClone(data);
  const review = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'Review PR #205' });
  const dialog = reviewDialog();
  await fireEvent.click(button);
  await fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Retry review' }));
  data.projects[0].reviews.find((r) => r.number === 205)!.id = 99;
  await fireEvent(document, new Event('visibilitychange'));
  await within(dialog).findByRole('alert');
  expect(
    within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Retry and post' }).disabled,
  ).toBe(true);
  await closeDialog(dialog, 'confirm');
  expect(review).not.toHaveBeenCalled();
});

it('retries a confirmed partial review and keeps its previous report', async () => {
  const api = setup();
  const retry = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'Review PR #208' });
  const dialog = reviewDialog();
  const option = () =>
    within(dialog).getByRole<HTMLInputElement>('checkbox', { name: 'Retry review' });
  for (const number of [205, 199]) {
    await fireEvent.click(screen.getByRole('button', { name: 'Review PR #' + number }));
    expect(option().checked).toBe(false);
    await closeDialog(dialog, 'cancel');
  }
  await fireEvent.click(button);
  await fireEvent.click(option());
  const description = dialog.textContent?.replace(/\s+/g, ' ');
  expect(description).toContain('Pana AI');
  expect(description).toContain('new comment');
  expect(description).toContain('a2d28c30');
  expect(description).toContain('verdict, findings, ticket assessment and CI results');
  await closeDialog(dialog, 'cancel');
  expect(retry).not.toHaveBeenCalled();
  await fireEvent.click(button);
  expect(option().checked).toBe(false);
  await fireEvent.click(option());
  await closeDialog(dialog, 'confirm');
  expect(retry).toHaveBeenCalledExactlyOnceWith({
    project: 'demo',
    repository: 'example/workspace',
    number: 208,
    approval: expect.any(String),
    retry: 4,
    workflow: 'standard',
    revision: 0,
  });
  await screen.findByText('Reviewing changes · Chunk 1/2', { selector: '.pana-badge' });
  const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 15000);
  try {
    await fireEvent(document, new Event('visibilitychange'));
    await waitFor(() =>
      expect(
        screen.getByRole<HTMLButtonElement>('button', { name: 'Review PR #208' }).disabled,
      ).toBe(false),
    );
  } finally {
    clock.mockRestore();
  }
  const current = (await api.dashboard()).projects[0].reviews.find((r) => r.number === 208)!;
  const history = await api.reviewHistory({ review: String(current.id) });
  expect(history.reviews.map((r) => r.result.status)).toEqual(['findings', 'partial']);
  expect(current.result.scope?.reviewed).toBe(3);
  expect(current.result.comment_id).not.toBe(104);
});

it('explains why a previous Paco confirmation cannot cover a different commit', async () => {
  const api = setup();
  const data = await api.dashboard();
  const saved = data.projects[0].reviews.find((r) => r.number === 208)!;
  saved.paco = 'confirmed';
  saved.result.status = 'findings';
  api.dashboard = async () => data;
  const list = await api.openPulls({ project: 'demo', page: '1' });
  list.pulls.find((pr) => pr.number === 208)!.head = 'b'.repeat(40);
  api.openPulls = async () => list;
  render(App, { api });
  const row = await screen.findByRole('article', { name: 'Keep invoice totals in sync' });
  expect(row.textContent).toContain('Ship marked a2d28c30 as “Needs fixes”.');
  expect(row.textContent).toContain('You confirmed a Paco request for that commit.');
  expect(row.textContent).toContain('Choose Review to check bbbbbbbb before asking Paco again.');
  expect(row.textContent).not.toMatch(/sent|delivered/i);
  expectPacoDisabled(208, /changed/i);
  await fireEvent.click(screen.getByText('Review details for #208'));
  await screen.findByText('GitHub checks');
  expect(screen.queryByRole('button', { name: 'Recheck CI' })).toBeNull();
});

it.each([
  [211, 0],
  [208, 4],
])('recovers a missing revision for PR #%i before confirming', async (number, retry) => {
  const api = setup();
  const list = await api.openPulls({ project: 'demo', page: '1' });
  const pull = list.pulls.find((p) => p.number === number)!;
  const approval = pull.approval;
  Reflect.deleteProperty(pull, 'approval');
  vi.spyOn(api, 'openPulls').mockResolvedValueOnce(list);
  const start = vi.spyOn(api, 'workflowStarted').mockResolvedValue({ ok: true, run: 'demo' });
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'Review PR #' + number });
  const dialog = reviewDialog();
  await fireEvent.click(button);
  await within(dialog).findByRole('button', { name: 'Review and post' });
  if (retry) await fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Retry review' }));
  expect(start).not.toHaveBeenCalled();
  await closeDialog(dialog, 'confirm');
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ number, approval, retry }),
  );
});

it('explains a rejected revision and rechecks the PR without resending the review', async () => {
  const api = setup();
  const start = vi
    .spyOn(api, 'workflowStarted')
    .mockRejectedValueOnce(new HandlerError('approval is required'));
  const preflight = vi.spyOn(api, 'reviewPreflight');
  render(App, { api });
  const button = await screen.findByRole<HTMLButtonElement>('button', { name: 'Review PR #208' });
  const dialog = reviewDialog();
  await fireEvent.click(button);
  await within(dialog).findByRole('button', { name: 'Review and post' });
  await closeDialog(dialog, 'confirm');
  expect(start).toHaveBeenCalledOnce();
  await screen.findByText(/Choose Review again to check the latest revision/);
  await waitFor(() => expect(button.disabled).toBe(false));
  expect(preflight).not.toHaveBeenCalled();
  await fireEvent.click(button);
  await within(dialog).findByRole('checkbox', { name: 'Retry review' });
  expect(preflight).toHaveBeenCalledTimes(1);
  await closeDialog(dialog, 'cancel');
  expect(start).toHaveBeenCalledTimes(1);
});

it('keeps a failed revision check in the dialog and drops retry for a changed PR', async () => {
  const api = setup();
  const list = await api.openPulls({ project: 'demo', page: '1' });
  const pull = list.pulls.find((p) => p.number === 208)!;
  pull.approval = '';
  vi.spyOn(api, 'openPulls').mockResolvedValueOnce(list);
  const next = { ...pull, head: 'f'.repeat(40), approval: 'updated', title: 'New title' };
  vi.spyOn(api, 'reviewPreflight')
    .mockRejectedValueOnce(new Error('internal'))
    .mockResolvedValueOnce({
      ok: true,
      ...next,
      project: 'demo',
      repository: 'example/workspace',
      blockers: [],
      current: { id: 4, retryable: false },
    });
  const start = vi.spyOn(api, 'workflowStarted').mockResolvedValue({ ok: true, run: 'demo' });
  render(App, { api });
  const button = await screen.findByRole('button', { name: 'Review PR #208' });
  const dialog = reviewDialog();
  await fireEvent.click(button);
  expect((await within(dialog).findByRole('alert')).textContent).toMatch(/Could not verify/);
  expect(within(dialog).queryByRole('button', { name: 'Review and post' })).toBeNull();
  await fireEvent.click(within(dialog).getByRole('button', { name: 'Check PR again' }));
  await within(dialog).findByRole('button', { name: 'Review and post' });
  expect(dialog.textContent).toContain('New title');
  expect(dialog.textContent).toContain('ffffffffffff');
  expect(within(dialog).queryByRole('checkbox')).toBeNull();
  expect(start).not.toHaveBeenCalled();
  await closeDialog(dialog, 'confirm');
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ number: 208, approval: 'updated', retry: 0 }),
  );
});

it('rejects changed review inputs, refreshes the row and requires a fresh decision', async () => {
  const api = setup();
  const { projects } = await api.dashboard();
  const { pulls } = await api.openPulls({ project: 'demo', page: '1' });
  render(App, { api });
  const review = await screen.findByRole('button', { name: 'Review PR #211' });
  const dialog = reviewDialog();
  await fireEvent.click(review);
  Object.assign(pulls[0], { head: 'e'.repeat(40), title: 'Changed PR', ticket: 'APP-111' });
  writeMockDb({ projects, pulls });
  await closeDialog(dialog, 'confirm');
  await screen.findByText('Changed PR');
  expect((await api.dashboard()).projects[0].reviews.some((r) => r.number === 211)).toBe(false);
  await fireEvent.click(screen.getByRole('button', { name: 'Review PR #211' }));
  expect(dialog.textContent).toContain('APP-111');
  expect(dialog.textContent).toContain('eeeeeeee');
  await closeDialog(dialog, 'confirm');
  await screen.findByText('Reviewed eeeeeeee');
});

it('starts a fresh review on a new commit after confirmation', async () => {
  const api = setup();
  const start = vi.spyOn(api, 'workflowStarted').mockResolvedValue({ ok: true, run: 'demo' });
  const list = await api.openPulls({ project: 'demo', page: '1' });
  list.pulls.find((pr) => pr.number === 208)!.head = 'e'.repeat(40);
  api.openPulls = async () => list;
  render(App, { api });
  const review = await screen.findByRole('button', { name: 'Review PR #208' });
  expect(screen.getByText('PR changed')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Retry review for PR #208' })).toBeNull();
  expectPacoDisabled(208, /changed/i);
  const dialog = reviewDialog();
  await fireEvent.click(review);
  expect(within(dialog).queryByRole('checkbox')).toBeNull();
  expect(start).not.toHaveBeenCalled();
  await closeDialog(dialog, 'confirm');
  expect(start).toHaveBeenCalledExactlyOnceWith({
    project: 'demo',
    number: 208,
    repository: 'example/workspace',
    workflow: 'standard',
    revision: 0,
    approval: expect.any(String),
    retry: 0,
  });
});

it('keeps a confirmed Paco request visible when only the title changes', async () => {
  const api = setup();
  const data = await api.dashboard();
  data.projects[0].reviews.find((r) => r.number === 208)!.paco = 'confirmed';
  api.dashboard = async () => data;
  const list = await api.openPulls({ project: 'demo', page: '1' });
  list.pulls.find((pr) => pr.number === 208)!.title = 'Update totals';
  api.openPulls = async () => list;
  render(App, { api });
  const row = await screen.findByRole('article', { name: 'Update totals' });
  expect(row.textContent).toContain('The PR title changed.');
  expect(row.textContent).toContain('already confirmed');
  expect(row.textContent).toContain('Check Pana chat');
  expectPacoDisabled(208, /already confirmed/);
});

it('can list PRs during another project’s review without allowing a second review', async () => {
  const api = setup();
  const data = await api.dashboard();
  data.projects[1].run = 'active';
  data.projects[1].active_pr = 96;
  const list = await api.openPulls({ project: 'demo', page: '1' });
  list.pulls.find((pr) => pr.number === 205)!.head = 'c'.repeat(40);
  api.openPulls = async () => list;
  data.projects[1].repository = 'example/docs';
  api.dashboard = async () => data;
  render(App, { api });
  expect(
    (await screen.findByRole<HTMLButtonElement>('button', { name: 'Review PR #211' })).disabled,
  ).toBe(true);
  for (const number of [205, 211]) {
    const row = askPaco(number).closest('article')!;
    expect(row.textContent).toContain('Wait for Ship to finish reviewing example/docs #96');
    expect(row.textContent).toContain('Review');
  }
  expectPacoDisabled(208, /example\/docs #96/);
  expect(askPaco(208).closest('article')!.textContent).toContain('example/docs #96');
  await fireEvent.click(screen.getByText('Repository settings'));
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save settings' }).disabled).toBe(
    false,
  );
});

it('keeps the previous PR list on a failed refresh without starting a review', async () => {
  const api = setup();
  const start = vi.spyOn(api, 'workflowStarted');
  const list = vi.spyOn(api, 'openPulls');
  render(App, { api });
  await screen.findByRole('button', { name: 'Review PR #211' });
  await openInvoiceReview();
  await screen.findByText('Manual review needed');
  list.mockRejectedValueOnce(new Error('Request failed: 500'));
  await fireEvent.click(screen.getByText('Refresh PRs'));
  expect((await screen.findByRole('alert')).textContent).toContain('Could not load open PRs');
  expect(screen.getByRole('button', { name: 'Review PR #211' })).toBeTruthy();
  expect(screen.getByText('Manual review needed').closest('details')?.open).toBe(true);
  expectPacoDisabled(208, /Refresh PRs/);
  await fireEvent.click(screen.getByText('Refresh PRs'));
  expectPacoDisabled(208, /loading/);
  await waitFor(() => expect(askPaco(208).hasAttribute('data-pana-tooltip')).toBe(false));
  expect(start).not.toHaveBeenCalled();
});

it('groups actions per PR and shows findings before supporting checks', async () => {
  render(App, { api: setup() });
  const actions = await screen.findByRole('group', { name: 'Actions for PR #208' });
  expect(actions.contains(screen.getByRole('button', { name: 'Review PR #208' }))).toBe(true);
  expect(actions.contains(askPaco(208))).toBe(true);
  expect(actions.lastElementChild?.getAttribute('aria-label')).toBe('Merge PR #208');
  const next = document.getElementById(askPaco(208).getAttribute('aria-describedby')!)!;
  expect(next.textContent).toContain('Ask Paco to draft');
  expect(next.textContent).toContain('Confirm the Slack draft in Pana');
  expect(next.closest('article')).toBe(actions.closest('article'));
  const summary = screen.getByText('Review details for #208').closest('summary')!;
  expect(summary.textContent).toContain('CI passed');
  await fireEvent.click(summary);
  const finding = await screen.findByText(
    'Removing the final item leaves its previous price in the subtotal.',
  );
  expect(
    finding.compareDocumentPosition(screen.getByText('GitHub checks')) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    finding.compareDocumentPosition(screen.getByText('Reviewed 2 of 3 files')) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it('shows the covered files, missing patches and dependency evidence', async () => {
  render(App, { api: setup() });
  await screen.findByRole('region', { name: 'Open pull requests' });
  expect(screen.getByText('2 of 3 files reviewed · 1 needs manual review')).toBeTruthy();
  expect(screen.getByText('1 high')).toBeTruthy();
  expect(screen.getByText('Binary or oversized file (1)')).toBeTruthy();
  await fireEvent.click(screen.getByText('Partial review'));
  expect(await screen.findByText('Reviewed 2 of 3 files')).toBeTruthy();
  expect(screen.getByText('src/rates.py')).toBeTruthy();
  expect(screen.getByText('2 other files excluded')).toBeTruthy();
  expect(screen.getByText(/Possible imports.*src\/totals.py/)).toBeTruthy();
});

it('shows a no-code result without implying a review ran', async () => {
  const api = setup();
  const data = await api.dashboard();
  const review = data.projects[0].reviews[0];
  const { title, branch, ticket, draft } = review.result;
  review.result = {
    title,
    branch,
    ticket,
    draft,
    model: '',
    status: 'no_code',
    scope: { total: 0, reviewed: 0, excluded: 1, incomplete: false },
    reason: 'No source files changed. Ship skipped AI review.',
  };
  api.dashboard = async () => data;
  api.reviewHistory = async () => ({ ok: true, reviews: [review] });
  render(App, { api });
  await fireEvent.click(await screen.findByText('No reviewable changes'));
  expect(await screen.findByText(/Ship skipped AI review/)).toBeTruthy();
  expect(screen.getByText('1 other file excluded')).toBeTruthy();
  expect(screen.queryByText(/Reviewed 0 of 0|Manual review needed/)).toBeNull();
});

it('distinguishes reviewed risks, severity and observed CI from missing checks', async () => {
  render(App, { api: setup() });
  await openInvoiceReview();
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

it('keeps an edited comment across CI, Settings and Cancel and reconciles changed review text', async () => {
  enableConfirmations();
  const api = setup();
  const { projects } = await api.dashboard();
  const row = projects[0].reviews.find((r) => r.number === 205)!;
  row.result.publication = 'pending';
  delete row.result.comment_id;
  row.result.draft_body = 'Generated result';
  writeMockDb({ projects });
  const publish = vi.spyOn(api, 'publicationDecided');
  const history = vi.spyOn(api, 'reviewHistory');
  render(App, { api });
  await fireEvent.click(await screen.findByText('Review details for #205'));
  const field = () => screen.findByLabelText<HTMLTextAreaElement>('GitHub comment');
  const text = 'Keep my edits.\n  Including this line.';
  await fireEvent.input(await field(), { target: { value: text } });
  await fireEvent.click(screen.getByRole('button', { name: 'Recheck CI' }));
  await waitFor(() => expect(history).toHaveBeenCalledTimes(2));
  await screen.findByText('GitHub checks');
  expect((await field()).value).toBe(text);
  await fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
  await fireEvent.click(await screen.findByRole('button', { name: 'Open PRs' }));
  expect((await field()).value).toBe(text);
  await waitFor(() =>
    expect(screen.getByText<HTMLButtonElement>('Publish comment').disabled).toBe(false),
  );
  await fireEvent.click(screen.getByText('Publish comment'));
  await closeDialog(await screen.findByRole<HTMLDialogElement>('alertdialog'), 'cancel');
  expect(publish).not.toHaveBeenCalled();
  row.result.ci!.checked = 99;
  row.result.draft_body = 'New CI result';
  writeMockDb({ projects });
  await fireEvent(document, new Event('visibilitychange'));
  await screen.findByText('New CI result');
  expect((await field()).value).toBe(text);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Publish comment' }).disabled).toBe(
    true,
  );
  await fireEvent.click(screen.getByText('Keep my edits'));
  await fireEvent.click(screen.getByText('Publish comment'));
  await closeDialog(await screen.findByRole<HTMLDialogElement>('alertdialog'), 'confirm');
  await waitFor(() => expect(screen.queryByLabelText('GitHub comment')).toBeNull());
  expect(publish).toHaveBeenCalledExactlyOnceWith({
    review: row.id,
    publish: true,
    body: text,
    draft_revision: expect.any(String),
  });
});

it('reconciles a draft changed by CI after the decision opened and before the next poll', async () => {
  enableConfirmations();
  const api = setup();
  const { projects } = await api.dashboard();
  const row = projects[0].reviews.find((r) => r.number === 205)!;
  row.result.publication = 'pending';
  row.result.draft_body = 'Passing';
  delete row.result.comment_id;
  writeMockDb({ projects });
  render(App, { api });
  await fireEvent.click(await screen.findByText('Review details for #205'));
  const field = await screen.findByLabelText<HTMLTextAreaElement>('GitHub comment');
  await fireEvent.input(field, { target: { value: 'Reviewed before CI changed' } });
  await fireEvent.click(screen.getByText('Publish comment'));
  const prompt = await screen.findByRole<HTMLDialogElement>('alertdialog');
  row.result.draft_body = 'Failing';
  writeMockDb({ projects });
  await closeDialog(prompt, 'confirm');
  await screen.findByText('Failing');
  expect(field.value).toBe('Reviewed before CI changed');
  const history = await api.reviewHistory({ review: String(row.id) });
  expect(history.reviews[0].result.publication).toBe('pending');
  await waitFor(() =>
    expect(screen.getByText<HTMLButtonElement>('Use updated comment').disabled).toBe(false),
  );
  expect(screen.getByText<HTMLButtonElement>('Publish comment').disabled).toBe(true);
  await fireEvent.click(screen.getByText('Use updated comment'));
  expect(field.value).toBe('Failing');
});

it('keeps comment edits on the exact review and discards them after Keep private succeeds', async () => {
  enableConfirmations();
  const api = setup();
  const { projects } = await api.dashboard();
  const row = projects[0].reviews.find((r) => r.number === 205)!;
  row.result.publication = 'pending';
  row.result.draft_body = 'Initial draft';
  delete row.result.comment_id;
  writeMockDb({ projects });
  const decide = vi.spyOn(api, 'publicationDecided');
  render(App, { api });
  const open = async () => {
    await fireEvent.click(await screen.findByText('Review details for #205'));
    return screen.findByLabelText<HTMLTextAreaElement>('GitHub comment');
  };
  await fireEvent.input(await open(), { target: { value: 'For the first review only' } });
  const first = row.id;
  row.id = 600;
  row.result.draft_body = 'A different review';
  writeMockDb({ projects });
  await fireEvent(document, new Event('visibilitychange'));
  await waitFor(() => expect(screen.queryByLabelText('GitHub comment')).toBeNull());
  const other = await open();
  expect(other.value).toBe('A different review');
  await fireEvent.input(other, { target: { value: 'Discard this draft' } });
  await fireEvent.click(screen.getByText('Keep private'));
  await closeDialog(await screen.findByRole<HTMLDialogElement>('alertdialog'), 'confirm');
  await waitFor(() => expect(screen.queryByLabelText('GitHub comment')).toBeNull());
  expect(decide).toHaveBeenCalledExactlyOnceWith({
    review: row.id,
    publish: false,
    body: '',
    draft_revision: expect.any(String),
  });
  expect(row.id).not.toBe(first);
  expect(document.body.textContent).not.toContain('Discard this draft');
});

it('refreshes only GitHub checks without starting a review', async () => {
  const api = setup();
  const refresh = vi.spyOn(api, 'ciRefreshed');
  const start = vi.spyOn(api, 'workflowStarted');
  render(App, { api });
  await screen.findByRole('region', { name: 'Open pull requests' });
  await fireEvent.click(screen.getByText('Ready for review'));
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
  expect(await screen.findByText('PR changed')).toBeTruthy();
  expect(screen.getByText(/The Board ticket changed/)).toBeTruthy();
  expect(screen.queryByText(/ready for review/i, { selector: '.pana-badge' })).toBeNull();
});

it('groups skipped files by reason without hiding gaps in the GitHub list', async () => {
  const api = setup();
  const history = await api.reviewHistory({ review: '4' });
  history.reviews[0].result.scope = {
    reviewed: 50,
    total: 79,
    incomplete: true,
    skipped: [
      { path: 'first.png', reason: 'Binary or oversized file' },
      { path: 'second.png', reason: 'Binary or oversized file' },
      { path: 'test.py', reason: 'Missing patch and recovery limit reached' },
    ],
  };
  api.reviewHistory = async () => history;
  render(App, { api });
  await openInvoiceReview();
  expect(await screen.findByText(/cannot mark this PR ready/i)).toBeTruthy();
  expect(screen.getByText('Reviewed 50 of 79 files')).toBeTruthy();
  expect(screen.getByText('GitHub returned an incomplete file list.')).toBeTruthy();
  const group = screen.getByText('2 PNG files · Binary or oversized file');
  expect(group.closest('details')?.open).toBe(false);
  await fireEvent.click(group);
  expect(group.closest('details')?.textContent).toContain('first.png');
  expect(group.closest('details')?.textContent).toContain('second.png');
  expect(screen.getByText(/Missing patch and recovery limit reached/)).toBeTruthy();
  expect(screen.getByText(/Removing the final item/)).toBeTruthy();
});

it('shows only confirmed open PRs after retrying an initial listing failure', async () => {
  const api = setup();
  const list = vi.spyOn(api, 'openPulls').mockRejectedValueOnce(new Error('offline'));
  render(App, { api });
  expect((await screen.findByRole('alert')).textContent).toContain('Refresh PRs');
  expect(screen.queryByRole('article')).toBeNull();
  expect(list).toHaveBeenCalledTimes(1);
  await fireEvent.click(screen.getByRole('button', { name: 'Refresh PRs' }));
  await openInvoiceReview();
  expect(await screen.findByText('Manual review needed')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getAllByText('Keep invoice totals in sync')).toHaveLength(1);
});

it('keeps pagination manual and refreshes the selected page', async () => {
  const api = setup();
  const first = await api.openPulls({ project: 'demo', page: '1' });
  const list = vi.spyOn(api, 'openPulls').mockResolvedValueOnce({ ...first, more: true });
  render(App, { api });
  await fireEvent.click(await screen.findByRole('button', { name: 'Next' }));
  expect(await screen.findByText('No more open PRs')).toBeTruthy();
  expect(screen.queryByRole('article')).toBeNull();
  expect(screen.queryByText(/^Saved reviews/)).toBeNull();
  await fireEvent.click(screen.getByText('Refresh PRs'));
  expect(list).toHaveBeenNthCalledWith(3, { project: 'demo', page: '2' });
  const previous = screen.getByRole<HTMLButtonElement>('button', { name: 'Previous' });
  await waitFor(() => expect(previous.disabled).toBe(false));
  await fireEvent.click(previous);
  expect(await screen.findByRole('button', { name: 'Review PR #211' })).toBeTruthy();
});

it('shows a blocked review and skipped files together', async () => {
  const api = setup();
  const history = await api.reviewHistory({ review: '4' });
  const result = history.reviews[0].result;
  result.status = 'blocked';
  result.reason = 'Ticket missing from Board.';
  api.reviewHistory = async () => history;
  render(App, { api });
  await openInvoiceReview();
  expect(await screen.findByText(result.reason)).toBeTruthy();
  expect(screen.getByText('Manual review needed')).toBeTruthy();
  expect(screen.getByText('src/rates.py')).toBeTruthy();
});

it('links a partial review directly to the changed files for manual inspection', async () => {
  render(App, { api: setup() });
  await openInvoiceReview();
  const link = await screen.findByRole('link', { name: 'View changed files on GitHub' });
  expect(link.getAttribute('href')).toBe('https://github.com/example/workspace/pull/208/files');
});

it('replaces the selected PR verdict with the active phase until the worker finishes', async () => {
  const api = setup();
  const data = await api.dashboard();
  const project = data.projects[0];
  project.run = 'active';
  project.active_pr = 205;
  project.phase = 'requirements';
  project.chunk = '2/3';
  api.dashboard = async () => structuredClone(data);
  render(App, { api });
  const summary = (await screen.findByText('Review details for #205')).closest('summary')!;
  expect(summary.textContent).toContain('Checking ticket requirements · Chunk 2/3');
  project.chunk = undefined;
  expect(screen.queryByText(/ready for review/i, { selector: '.pana-badge' })).toBeNull();
  expect(screen.getByText('Partial review')).toBeTruthy();
  project.phase = 'commenting';
  await fireEvent(document, new Event('visibilitychange'));
  await waitFor(() => expect(summary.textContent).toContain('Posting comment'));
  project.run = '';
  project.phase = null;
  project.active_pr = null;
  await fireEvent(document, new Event('visibilitychange'));
  await waitFor(() => expect(summary.textContent).toContain('Ready for review'));
});

it('shows a newly confirmed comment while review details stay open', async () => {
  const api = setup();
  const data = await api.dashboard();
  const project = data.projects[0];
  const review = project.reviews.find((r) => r.number === 208)!;
  const history = await api.reviewHistory({ review: String(review.id) });
  project.run = 'active';
  project.active_pr = 208;
  project.phase = 'commenting';
  delete review.result.comment_id;
  delete history.reviews[0].result.comment_id;
  api.dashboard = async () => structuredClone(data);
  api.reviewHistory = async () => structuredClone(history);
  render(App, { api });
  await openInvoiceReview();
  await screen.findByText('Manual review needed');
  expect(screen.queryByRole('link', { name: /View PR comment/ })).toBeNull();
  project.run = '';
  project.phase = null;
  review.result.comment_id = history.reviews[0].result.comment_id = 987;
  await fireEvent(document, new Event('visibilitychange'));
  const link = await screen.findByRole('link', { name: /View PR comment/ });
  expect(link.getAttribute('href')).toContain('/pull/208#issuecomment-987');
});

it('shows why Ask Paco is disabled on each ineligible PR and ignores activation', async () => {
  const api = setup();
  const prepare = vi.spyOn(api, 'pacoRequestPrepared');
  render(App, { api });
  await screen.findByRole('region', { name: 'Open pull requests' });
  expect(screen.getAllByRole('button', { name: /Ask Paco/ })).toHaveLength(4);
  expectPacoDisabled(211, /review this PR/i);
  expectPacoDisabled(205, /Medium/);
  expectPacoDisabled(199, /blocked/i);
  expect(askPaco(199).closest('article')!.textContent).toContain('Include one Board ticket key');
  expect(askPaco(211).closest('article')!.textContent).toContain(
    'Review this PR before asking Paco.',
  );
  expect(askPaco(205).closest('article')!.textContent).toContain('No findings at or above Medium');
  for (const number of [211, 205, 199]) await fireEvent.click(askPaco(number));
  expect(prepare).not.toHaveBeenCalled();
});

it('shows Low suggestions without a Slack request, including partial reviews', async () => {
  const api = setup();
  const { projects } = await api.dashboard();
  const r = projects[0].reviews.find((row) => row.id === 4)!;
  r.result.severity = { low: 4 };
  r.result.status = 'suggestions';
  r.result.scope = undefined;
  writeMockDb({ projects });
  render(App, { api });
  expect(await screen.findByText('Ready with suggestions')).toBeTruthy();
  expect(screen.getByText('4 low')).toBeTruthy();
  expect(screen.getByText(/Ask Paco requires a posted review with blocking findings/)).toBeTruthy();
  expectPacoDisabled(208, /Medium/);
  cleanup();
  r.result.status = 'partial';
  writeMockDb({ projects });
  render(App, { api });
  expect(await screen.findByText('Partial review')).toBeTruthy();
  expectPacoDisabled(208, /Medium/);
  await expect(api.pacoRequestPrepared({ review: 4 })).rejects.toThrow(/blocking/);
});

it.each([
  ['pending', /draft/],
  ['confirmed', /already confirmed/],
  ['board_pending', /may already exist/],
  ['board_done', /already exists/],
] as const)('explains an existing %s request on the same commit', async (paco, message) => {
  const api = setup();
  const dashboard = await api.dashboard();
  dashboard.projects[0].reviews.find((r) => r.number === 208)!.paco = paco;
  api.dashboard = async () => dashboard;
  render(App, { api });
  await screen.findByRole('region', { name: 'Open pull requests' });
  expectPacoDisabled(208, message);
  expect(askPaco(208).closest('article')!.textContent).toMatch(message);
});

it('explains why an existing draft must wait while another PR is under review', async () => {
  const api = setup();
  const data = await api.dashboard();
  const project = data.projects[0];
  project.run = 'active';
  project.active_pr = 205;
  project.phase = 'reviewing';
  project.reviews.find((r) => r.number === 208)!.paco = 'pending';
  api.dashboard = async () => data;
  render(App, { api });
  const row = await screen.findByRole('article', { name: 'Keep invoice totals in sync' });
  expectPacoDisabled(208, /#205/);
  expect(row.textContent).toContain('Wait for Ship to finish reviewing example/workspace #205');
  expect(row.textContent).toContain('Slack draft for Ship review 4');
});

it('requires a Slack draft before confirming an older request', async () => {
  const sdk = Trick({ id: 'com.test' });
  const api = createApi(sdk);
  const { projects } = await api.dashboard();
  const key = 'example/workspace:208:' + 'a2d28c3'.padEnd(40, '0');
  writeMockDb({ projects, requests: { [key]: { state: 'pending', review: 4 } } });
  expect(await sdk.sendEvent('paco_request_confirmed', { review: 4 })).toMatchObject({ ok: false });
  expect(await sdk.sendEvent('paco_request_prepared', { review: 4 })).toMatchObject({ ok: true });
  expect(await sdk.sendEvent('paco_request_confirmed', { review: 4 })).toEqual({ ok: true });
});

it('shows the Slack destination before an Area click and requests immediate delivery only once', async () => {
  const sdk = Trick({ id: 'com.juanelojga.ship' });
  const notify = vi.spyOn(sdk, 'notify').mockResolvedValue();
  const api = createApi(sdk);
  const { projects } = await api.dashboard();
  const { pulls } = await api.openPulls({ project: projects[0].id, page: '1' });
  projects[0].repository = 'TuGestion-com/Area-CDMX';
  projects[0].prefix = 'ARE';
  const result = projects[0].reviews.find((r) => r.number === 208)!.result;
  result.ticket = 'ARE-84';
  result.publication = 'posted';
  pulls.find((pr) => pr.number === 208)!.ticket = 'ARE-84';
  writeMockDb({ projects, pulls });
  render(App, { api });
  const button = await screen.findByRole('button', { name: /Ask Paco about PR #208/ });
  expect(button.closest('article')!.textContent).toContain('#internal-squad-are');
  expect(notify).not.toHaveBeenCalled();
  await fireEvent.click(button);
  await fireEvent.click(button);
  await waitFor(() => expect(notify).toHaveBeenCalledTimes(1));
  const [message, options] = notify.mock.calls[0];
  expect(options).toEqual({ spawnSession: true, showChat: false });
  expect(message).toMatch(/send now/i);
  expect(message).toContain('@Paco');
  expect(message).toContain('#internal-squad-are');
  expect(message).not.toMatch(/ask me to confirm|after my yes|invoice/i);
  expect(message.length).toBeLessThanOrEqual(500);
  await screen.findByText(/Check Pana chat for delivery/);
  expectPacoDisabled(208, /delivery/);
  const request = message.match(/request ([a-f0-9]{32})/i)?.[1];
  expect(request).toBeTruthy();
  const claim = await sdk.sendEvent<{ ok: boolean; channel: string; text: string }>(
    'paco_send_claimed',
    { request },
  );
  expect(claim.text).toContain('pull/208#issuecomment-104 (ARE-84)');
  expect(await sdk.sendEvent('paco_send_claimed', { request })).toMatchObject({ ok: false });
  expect(
    await sdk.sendEvent('paco_sent', { request, channel: claim.channel, ts: '1800000000.123456' }),
  ).toEqual({ ok: true });
  cleanup();
  render(App, { api });
  await screen.findByText(/Pana reported delivery/);
  expectPacoDisabled(208, /reported delivery/);
  expect(notify).toHaveBeenCalledTimes(1);
});

it('opens Pana for Paco request owner confirmation once per posted review with findings', async () => {
  const sdk = Trick({ id: 'com.test' });
  const notify = vi.spyOn(sdk, 'notify').mockResolvedValue();
  const api = createApi(sdk);
  render(App, { api });
  const name = /Ask Paco about PR #208/;
  const button = await screen.findByRole('button', { name });
  expect(button.textContent?.trim()).toBe('Ask Paco');
  expect(button.getAttribute('aria-label')).toContain('PR #208');
  expect(screen.getByText(/Confirm the Slack draft in Pana/)).toBeTruthy();
  expect(button.getAttribute('aria-disabled')).not.toBe('true');
  expect(button.hasAttribute('data-pana-tooltip')).toBe(false);
  expect(notify).not.toHaveBeenCalled();
  await fireEvent.click(button);
  await fireEvent.click(button);
  expect(await screen.findByText(/Continue in Pana chat/)).toBeTruthy();
  expect(notify).toHaveBeenCalledTimes(1);
  const [message, options] = notify.mock.calls[0];
  expect(options).toEqual({ spawnSession: true, showChat: true });
  for (const text of [
    'review 4',
    'Slack',
    '@Paco',
    'saved blocking severity',
    'https://github.com/example/workspace/pull/208#issuecomment-104',
    'same branch',
    'paco_request_confirmed',
    'example/workspace',
    '#208',
    'a2d28c3'.padEnd(40, '0'),
    'confirm',
  ])
    expect(message).toContain(text);
  expect(message.length).toBeLessThanOrEqual(500);
  expect(message).not.toContain('invoice');
  expect(message).not.toMatch(/Engineering Loop|existing session|reply_to_ask/i);
  expect(screen.queryByText('Create fix ticket')).toBeNull();
  cleanup();
  render(App, { api: setup() });
  expect(await screen.findByText(/Continue in Pana chat/)).toBeTruthy();
  expectPacoDisabled(208, /draft/i);
});

it('keeps the pending Paco request recoverable if chat cannot open', async () => {
  const sdk = Trick({ id: 'com.test' });
  const notify = vi.spyOn(sdk, 'notify').mockRejectedValue(new Error('offline'));
  render(App, { api: createApi(sdk) });
  await fireEvent.click(await screen.findByRole('button', { name: /Ask Paco about PR #208/ }));
  expect(await screen.findByText(/Continue in Pana chat.*review 4/)).toBeTruthy();
  expectPacoDisabled(208, /draft/i);
  expect(notify).toHaveBeenCalledTimes(1);
});

it('does not notify Pana when the live PR changes before a Paco request', async () => {
  const sdk = Trick({ id: 'com.test' });
  const notify = vi.spyOn(sdk, 'notify');
  vi.spyOn(sdk, 'sendEvent').mockResolvedValue({
    ok: false,
    error: 'PR changed. Refresh PRs and review the changes.',
  });
  render(App, { api: createApi(sdk) });
  await fireEvent.click(await screen.findByRole('button', { name: /Ask Paco about PR #208/ }));
  expect(await screen.findByText(/PR changed. Refresh PRs/)).toBeTruthy();
  expect(notify).not.toHaveBeenCalled();
});

it('keeps one confirmed Paco request across reviews of the same repository, PR and commit', async () => {
  const sdk = Trick({ id: 'com.test' });
  const api = createApi(sdk);
  const { projects } = await api.dashboard();
  const first = projects[0].reviews.find((r) => r.id === 4)!;
  // Two Board mappings can point to the same revision with different review IDs.
  projects[1].repository = 'Example/Workspace';
  projects[1].reviews = [{ ...first, id: 5 }];
  writeMockDb({ projects });
  await sdk.sendEvent('paco_request_prepared', { review: 4 });
  expect(await sdk.sendEvent('paco_request_confirmed', { review: 4 })).toEqual({ ok: true });
  expect((await api.dashboard()).projects[1].reviews[0].paco).toBe('confirmed');
  await expect(api.pacoRequestPrepared({ review: 5 })).rejects.toThrow(
    'A Paco request already exists',
  );
});

it('saves workflow overrides without changing global review policy', async () => {
  const api = setup();
  render(App, { api });
  await fireEvent.click(await screen.findByRole('button', { name: 'Settings' }));
  await fireEvent.click(await screen.findByRole('button', { name: 'Workflows' }));
  await fireEvent.change(screen.getByLabelText('GitHub comments'), { target: { value: 'ask' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
  await screen.findByText('Settings saved.');
  const result = await api.configuration();
  expect(result.settings.workflows[0].overrides.posting).toBe('ask');
  expect(result.settings.defaults.posting).toBe('always');
});

function enableConfirmations() {
  const show = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  onTestFinished(() => {
    HTMLDialogElement.prototype.showModal = show;
  });
}

async function openNewConnection(api: ReturnType<typeof setup>) {
  enableConfirmations();
  render(App, { api });
  await fireEvent.click(await screen.findByRole('button', { name: 'Settings' }));
  await fireEvent.click(await screen.findByRole('button', { name: 'Models' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Add connection' }));
}

it('rejects a model containing the key before storing a mock connection', async () => {
  const api = setup();
  const provider = {
    id: '',
    name: 'Team',
    base: 'https://example.com/v1',
    format: 'openai',
    model: 'fast',
    models: ['fast', 'custom-dummy-provider-key'],
  };
  await expect(
    api.providerSaved({
      revision: 0,
      provider: JSON.stringify(provider),
      key: 'dummy-provider-key',
      test: false,
    }),
  ).rejects.toThrow('Keep the key out of connection details.');
  expect((await api.configuration()).providers).toEqual([]);
});

it('saves all discovered models and a custom choice with one default on a connection', async () => {
  const api = setup();
  await openNewConnection(api);
  await fireEvent.input(screen.getByLabelText('API key'), {
    target: { value: 'dummy-provider-key' },
  });
  await fireEvent.click(screen.getByRole('button', { name: 'Find models' }));
  await closeDialog(await screen.findByRole<HTMLDialogElement>('alertdialog'), 'confirm');
  await fireEvent.click(await screen.findByRole('checkbox', { name: 'Select all' }));
  await fireEvent.input(screen.getByLabelText('Model ID'), { target: { value: 'custom' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Add model' }));
  await fireEvent.change(screen.getByLabelText('Default model'), {
    target: { value: 'demo-pro' },
  });
  await fireEvent.click(screen.getByRole('button', { name: 'Verify and save' }));
  const dialog = await screen.findByRole<HTMLDialogElement>('alertdialog');
  expect(dialog.textContent).toContain('demo-pro');
  await closeDialog(dialog, 'confirm');
  await screen.findByText(/Connection saved/);
  await fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  expect(screen.getByLabelText<HTMLSelectElement>('Default model').value).toBe('demo-pro');
  for (const name of ['demo-fast', 'demo-pro', 'custom']) {
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name }).checked).toBe(true);
  }
});

it('lets a workflow step use a saved alternative without changing the connection default', async () => {
  const api = setup();
  const configuration = await api.configuration();
  configuration.providers = [
    {
      id: 'team',
      name: 'Team',
      format: 'openai',
      base: 'https://example.com/v1',
      model: 'fast',
      models: ['fast', 'pro'],
    },
  ];
  Object.assign(configuration.settings.workflows[0].steps[0], {
    provider: 'team',
    model: 'fast-2',
  });
  writeMockDb({ projects: [], configuration });
  render(App, { api });
  await fireEvent.click(await screen.findByRole('button', { name: 'Settings' }));
  await fireEvent.click(await screen.findByRole('button', { name: 'Workflows' }));
  await fireEvent.click(screen.getByText('1. Technical review'));
  const custom = screen.getByRole('textbox', { name: 'Custom model ID' });
  await fireEvent.input(custom, { target: { value: 'fast' } });
  expect(custom.isConnected).toBe(true);
  const picker = screen.getByRole('combobox', { name: 'Model override' });
  const option = within(picker).getByRole<HTMLOptionElement>('option', { name: 'pro' });
  await fireEvent.change(picker, { target: { value: option.value } });
  await fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
  await screen.findByText('Settings saved.');
  const saved = await api.configuration();
  expect(saved.settings.workflows[0].steps[0].model).toBe('pro');
  expect(saved.providers[0].model).toBe('fast');
});

it('only sends a direct key after confirming the named endpoint and keeps it out of settings', async () => {
  const api = setup();
  const send = vi.spyOn(api, 'providerSaved');
  await openNewConnection(api);
  const key = screen.getByLabelText<HTMLInputElement>('API key');
  expect(key.type).toBe('password');
  await fireEvent.input(key, { target: { value: 'dummy-provider-key' } });
  await fireEvent.input(screen.getByLabelText('Model ID'), { target: { value: 'test-model' } });
  const save = screen.getByRole('button', { name: 'Verify and save' });
  await fireEvent.click(save);
  const dialog = await screen.findByRole<HTMLDialogElement>('alertdialog');
  expect(dialog.textContent).toContain('https://api.openai.com/v1');
  expect(dialog.textContent).not.toContain(key.value);
  await closeDialog(dialog, 'cancel');
  expect(send).not.toHaveBeenCalled();
  await fireEvent.click(save);
  await closeDialog(await screen.findByRole<HTMLDialogElement>('alertdialog'), 'confirm');
  await screen.findByText(/Connection saved/);
  expect(send).toHaveBeenCalledTimes(1);
  const state = await api.configuration();
  expect(state.providers[0].model).toBe('test-model');
  expect(JSON.stringify(state)).not.toContain('dummy-provider-key');
  expect(screen.queryByLabelText('API key')).toBeNull();
});

/** Open the screen from a card Pana sent, with every event and scroll recorded. */
function openLink(query: string) {
  history.replaceState(null, '', '/?' + query);
  const sdk = Trick({ id: 'com.test' });
  const events = vi.spyOn(sdk, 'sendEvent');
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  return { api: createApi(sdk), events, scroll };
}

it('opens the linked PR with its saved review and starts nothing', async () => {
  const { api, events, scroll } = openLink('project=demo&pr=208');
  const history = vi.spyOn(api, 'reviewHistory');
  render(App, { api });
  await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1));
  expect(document.activeElement?.id).toBe('pr-208');
  expect((await screen.findAllByText('src/invoices.py')).length).toBeGreaterThan(0);
  expect(history).toHaveBeenCalledTimes(1);
  // Later refreshes leave the person where they are.
  await fireEvent.click(screen.getByRole('button', { name: 'Refresh PRs' }));
  await screen.findByRole('button', { name: 'Review PR #208' });
  expect(scroll).toHaveBeenCalledTimes(1);
  expect(events).not.toHaveBeenCalled();
});

it('pages forward to the linked PR', async () => {
  const { api, scroll } = openLink('project=demo&pr=208');
  const list = await api.openPulls({ project: 'demo', page: '1' });
  const pages = vi
    .spyOn(api, 'openPulls')
    .mockImplementation(async ({ page }) =>
      page === '1'
        ? { ...list, pulls: list.pulls.filter((p) => p.number !== 208), more: true }
        : { ...list, pulls: list.pulls.filter((p) => p.number === 208), more: false },
    );
  render(App, { api });
  await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1));
  expect(document.activeElement?.id).toBe('pr-208');
  expect(pages).toHaveBeenCalledTimes(2);
});

it('says when the linked PR is no longer open', async () => {
  const { api, events, scroll } = openLink('project=demo&pr=9999');
  render(App, { api });
  expect(await screen.findByText(/PR #9999 is not open/)).toBeTruthy();
  // The notice goes away once the PR shows up in a refreshed list.
  const list = await api.openPulls({ project: 'demo', page: '1' });
  vi.spyOn(api, 'openPulls').mockResolvedValue({
    ...list,
    pulls: [{ ...list.pulls[0], number: 9999 }, ...list.pulls],
  });
  await fireEvent.click(screen.getByRole('button', { name: 'Refresh PRs' }));
  await screen.findByRole('button', { name: 'Review PR #9999' });
  expect(screen.queryByText(/is not open/)).toBeNull();
  expect(screen.getByRole('button', { name: 'Review PR #208' })).toBeTruthy();
  expect(scroll).not.toHaveBeenCalled();
  expect(events).not.toHaveBeenCalled();
});

it.each([
  ['project=unknown&pr=208', true],
  ['project=demo&pr=abc', true],
  ['pr=208', false],
])('falls back to the normal screen for the unusable link %s', async (query, notice) => {
  const { api, events, scroll } = openLink(query);
  render(App, { api });
  expect(await screen.findByRole('button', { name: 'Review PR #208' })).toBeTruthy();
  expect(screen.queryByText(/is not open/)).toBeNull();
  expect(!!screen.queryByText(/could not find the PR in that link/)).toBe(notice);
  expect(scroll).not.toHaveBeenCalled();
  expect(events).not.toHaveBeenCalled();
});

it('keeps reviews started on the screen quiet in chat', async () => {
  const sdk = Trick({ id: 'com.test' });
  const events = vi.spyOn(sdk, 'sendEvent');
  const api = createApi(sdk);
  const { pulls } = await api.openPulls({ project: 'demo', page: '1' });
  await api.workflowStarted({
    project: 'demo',
    repository: 'example/workspace',
    number: 211,
    workflow: 'standard',
    revision: 0,
    approval: pulls[0].approval,
    retry: 0,
  });
  expect(events).toHaveBeenCalledWith(
    'workflow_started',
    expect.objectContaining({ notify: false }),
  );
});

it('associates comment corrections with the editor before asking for approval', async () => {
  enableConfirmations();
  const api = setup();
  const { projects } = await api.dashboard();
  const row = projects[0].reviews.find((r) => r.number === 205)!;
  row.result.publication = 'pending';
  row.result.draft_body = 'Draft';
  delete row.result.comment_id;
  writeMockDb({ projects });
  const send = vi.spyOn(api, 'publicationDecided');
  render(App, { api });
  await fireEvent.click(await screen.findByText('Review details for #205'));
  const field = await screen.findByLabelText<HTMLTextAreaElement>('GitHub comment');
  for (const value of ['   ', 'ü'.repeat(30001)]) {
    await fireEvent.input(field, { target: { value } });
    await fireEvent.click(screen.getByText('Publish comment'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(field.getAttribute('aria-describedby')!)?.textContent).toMatch(
      /comment/i,
    );
    expect(field.value).toBe(value);
  }
  expect(send).not.toHaveBeenCalled();
});

it('keeps review progress and late errors on the right repository even for equal PR numbers', async () => {
  const api = setup();
  const { projects } = await api.dashboard();
  projects[1].repository = 'example/docs';
  writeMockDb({ projects });
  let choose!: (id: string) => void;
  const old = window.PanaSelector;
  onTestFinished(() => {
    window.PanaSelector = old;
  });
  window.PanaSelector = {
    attach: (_el, _options, value, onChange) => {
      choose = onChange;
      return { el: document.createElement('div'), value, setValue: vi.fn(), close: vi.fn() };
    },
  };
  const pending = deferred<Awaited<ReturnType<typeof api.workflowStarted>>>();
  vi.spyOn(api, 'workflowStarted').mockReturnValueOnce(pending.promise);
  render(App, { api });
  const review = () => screen.findByRole<HTMLButtonElement>('button', { name: 'Review PR #211' });
  const prompt = reviewDialog();
  await fireEvent.click(await review());
  await closeDialog(prompt, 'confirm');
  expect((await review()).getAttribute('aria-busy')).toBe('true');
  choose('docs');
  await screen.findByText('DOC · example/docs');
  await waitFor(() =>
    expect(
      screen.getByRole('link', { name: 'Open PR #211 on GitHub' }).getAttribute('href'),
    ).toContain('example/docs'),
  );
  pending.reject(new Error('server error'));
  await waitFor(async () => expect((await review()).disabled).toBe(false));
  expect(screen.queryByText(/Could not confirm the review started/)).toBeNull();
  choose('demo');
  await screen.findByText(/Could not confirm the review started/);
});

it('never reuses a draft identity when the mock project changes repositories', async () => {
  const api = setup();
  const configuration = await api.configuration();
  configuration.settings.defaults.posting = 'ask';
  writeMockDb({ projects: (await api.dashboard()).projects, configuration });
  const review = async (repository: string) => {
    const project = 'demo';
    await api.projectSaved({ project, repository });
    const { pulls } = await api.openPulls({ project, page: '1' });
    const { number, approval } = pulls[0];
    await api.workflowStarted({
      project,
      repository,
      number,
      approval,
      revision: 0,
      workflow: 'standard',
      retry: 0,
    });
    const { projects } = await api.dashboard();
    const row = projects[0].reviews[0];
    const { reviews } = await api.reviewHistory({ review: String(row.id) });
    return reviews[0];
  };
  const first = await review('owner/one');
  const second = await review('owner/two');
  expect(second.id).toBeGreaterThan(first.id);
  expect(second.result.draft_revision).not.toBe(first.result.draft_revision);
  await expect(
    api.publicationDecided({
      review: first.id,
      publish: true,
      body: 'Only for the first review',
      draft_revision: first.result.draft_revision!,
    }),
  ).rejects.toThrow(/current|changed/);
});

it('links server feedback to the rejected comment without depending on its wording', async () => {
  enableConfirmations();
  const api = setup();
  const { projects } = await api.dashboard();
  const row = projects[0].reviews.find((r) => r.number === 205)!;
  row.result.publication = 'pending';
  row.result.draft_body = 'Draft';
  delete row.result.comment_id;
  writeMockDb({ projects });
  const send = deferred<Awaited<ReturnType<typeof api.publicationDecided>>>();
  vi.spyOn(api, 'publicationDecided').mockReturnValueOnce(send.promise);
  render(App, { api });
  await fireEvent.click(await screen.findByText('Review details for #205'));
  const field = await screen.findByLabelText<HTMLTextAreaElement>('GitHub comment');
  await fireEvent.input(field, { target: { value: 'My edit' } });
  const submit = screen.getByText<HTMLButtonElement>('Publish comment');
  await fireEvent.click(submit);
  await closeDialog(await screen.findByRole<HTMLDialogElement>('alertdialog'), 'confirm');
  expect(submit.getAttribute('aria-busy')).toBe('true');
  expect(submit.textContent).toMatch(/Publishing/);
  expect(field.readOnly).toBe(true);
  const message = 'Remove sensitive text before publishing.';
  send.reject(new HandlerError(message));
  await waitFor(() => expect(submit.disabled).toBe(false));
  expect(document.getElementById(field.getAttribute('aria-describedby')!)?.textContent).toContain(
    message,
  );
  await waitFor(() => expect(document.activeElement).toBe(field));
  expect(field.value).toBe('My edit');
  await fireEvent.input(field, { target: { value: 'Corrected edit' } });
  expect(screen.queryByText(message)).toBeNull();
});
