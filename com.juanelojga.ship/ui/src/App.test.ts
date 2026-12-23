import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { afterEach, it, expect, vi } from 'vitest';
import App from './App.svelte';
import { createApi } from './lib/api';
import { Trick } from './dev/mock-sdk';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const setup = () => createApi(Trick({ id: 'com.test' }));

async function openInvoiceReview() {
  await screen.findByRole('region', { name: 'Open pull requests' });
  await fireEvent.click(screen.getByText('Review details for #208'));
}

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
  const row = await screen.findByRole('button', { name: 'Review and fix PR #211' });
  expect(start).not.toHaveBeenCalled();
  expect(history).not.toHaveBeenCalled();
  expect(screen.getAllByText('Keep invoice totals in sync')).toHaveLength(1);
  await fireEvent.click(screen.getByText('Partial review'));
  expect(await screen.findAllByText('src/invoices.py')).toHaveLength(2);
  expect(history).toHaveBeenCalledTimes(1);

  expect(start).not.toHaveBeenCalled();
  expect(screen.queryByText('Re-review all')).toBeNull();
  expect(screen.getByText(/without running tests/)).toBeTruthy();
  await fireEvent.click(row);
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(start).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledWith({
    project: 'demo',
    repository: 'example/workspace',
    number: 211,
    refresh: false,
    fix_repository: 'example/workspace',
  });
  expect(await screen.findByRole('button', { name: 'Review and fix again PR #211' })).toBeTruthy();
});
it('discloses automatic fixes on draft rows and keeps merge disabled', async () => {
  const api = setup();
  const data = await api.openPulls({ project: 'demo', page: '1' });
  data.pulls.find((pr) => pr.number === 211)!.draft = true;
  api.openPulls = async () => data;
  render(App, { api });
  expect(await screen.findByRole('button', { name: 'Review and fix PR #211' })).toBeTruthy();
  expect(screen.getByText(/Drafts stay read-only/).textContent).toContain('GitHub Actions');
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Squash and merge PR #211' }).disabled,
  ).toBe(true);
});

it('offers a retry for failed reads', async () => {
  const api = setup();
  api.dashboard = vi.fn().mockRejectedValue(new Error('offline'));
  render(App, { api });
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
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

it('starts a fresh review and fix on the selected PR in one click', async () => {
  const api = setup();
  const start = vi.spyOn(api, 'prReviewStarted').mockResolvedValue({ ok: true, run: 'demo' });
  render(App, { api });
  const review = await screen.findByRole('button', { name: 'Review and fix again PR #208' });
  await fireEvent.click(review);
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(start).toHaveBeenCalledExactlyOnceWith({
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
  expect(
    (await screen.findByRole<HTMLButtonElement>('button', { name: 'Review and fix PR #211' }))
      .disabled,
  ).toBe(true);
  await fireEvent.click(screen.getByText('Repository settings'));
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save settings' }).disabled).toBe(
    false,
  );
});

it('keeps the previous PR list on a failed refresh without starting a review', async () => {
  const api = setup();
  const start = vi.spyOn(api, 'prReviewStarted');
  const list = vi.spyOn(api, 'openPulls');
  render(App, { api });
  await screen.findByRole('button', { name: 'Review and fix PR #211' });
  await openInvoiceReview();
  await screen.findByText('Manual review needed');
  list.mockRejectedValueOnce(new Error('Request failed: 500'));
  await fireEvent.click(screen.getByText('Refresh PRs'));
  expect((await screen.findByRole('alert')).textContent).toContain('Could not load open PRs');
  expect(screen.getByRole('button', { name: 'Review and fix PR #211' })).toBeTruthy();
  expect(screen.getByText('Manual review needed').closest('details')?.open).toBe(true);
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
  expect(screen.queryByText(/^Saved reviews/)).toBeNull();
  expect(screen.queryByText('Restore saved filters')).toBeNull();
  expect(screen.getByRole('heading', { level: 1, name: 'Open PRs · 3' })).toBeTruthy();
  expect((await api.reviewHistory({ review: '3' })).reviews[0].number).toBe(205);
  expect(screen.getByRole('button', { name: 'Review and fix PR #211' })).toBeTruthy();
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
    reason: 'No source files changed. Ship skipped Claude and made no fixes.',
  };
  api.dashboard = async () => data;
  api.reviewHistory = async () => ({ ok: true, reviews: [review] });
  render(App, { api });
  await fireEvent.click(await screen.findByText('No reviewable changes'));
  expect(await screen.findByText(/Ship skipped Claude/)).toBeTruthy();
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

it('refreshes only GitHub checks without starting a review', async () => {
  const api = setup();
  const refresh = vi.spyOn(api, 'ciRefreshed');
  const start = vi.spyOn(api, 'prReviewStarted');
  render(App, { api });
  await screen.findByRole('region', { name: 'Open pull requests' });
  await fireEvent.click(screen.getByText('Fix pushed · ready for review'));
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
  expect((await screen.findByText('Earlier revision')).closest('summary')?.textContent).toContain(
    'Fix pushed',
  );
  expect(screen.queryByText(/ready for review/i, { selector: '.pana-badge' })).toBeNull();
  await fireEvent.click(await screen.findByRole('button', { name: 'Squash and merge PR #205' }));
  expect(dialog.textContent).toContain('Ship reviewed an earlier revision');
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
  expect(await screen.findByText(/Ship can fix findings in reviewed files/)).toBeTruthy();
  expect(screen.getByText(/cannot mark this PR ready/i)).toBeTruthy();
  expect(screen.queryByText(/Automatic fixes are off/i)).toBeNull();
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
  expect(await screen.findByRole('button', { name: 'Review and fix PR #211' })).toBeTruthy();
});

it.each([true, false])('reports a fix with pre-push verification %s', async (verified) => {
  const api = setup();
  const history = await api.reviewHistory({ review: '4' });
  const previous = structuredClone(history.reviews[0]);
  previous.id = 0;
  previous.current = 0;
  previous.head = 'b'.repeat(40);
  previous.result.status = 'fixed';
  previous.result.fix = history.reviews[0].head;
  previous.result.verification = verified ? 42 : undefined;
  history.reviews.push(previous);
  api.reviewHistory = async () => history;
  render(App, { api });
  await openInvoiceReview();
  expect(
    await screen.findByText(
      verified
        ? 'Ship pushed a verified fix in this revision.'
        : /Ship pushed this fix without running tests/,
    ),
  ).toBeTruthy();
  expect(screen.getAllByText('Manual review needed')).toHaveLength(2);
});

it('reports a failed regression against the selected Ship revision', async () => {
  const api = setup();
  const send = vi.spyOn(api, 'testFailureReported').mockResolvedValue({ ok: true });
  render(App, { api });
  await fireEvent.click(await screen.findByText('Fix pushed · ready for review'));
  await fireEvent.click(await screen.findByText('Report a failing Ship test'));
  const input = await screen.findByLabelText('Test failure');
  await fireEvent.input(input, {
    target: { value: 'Fix source src/app.py\nEmpty input returns None' },
  });
  expect(screen.getByRole('button', { name: 'Fix source and add test' })).toBeTruthy();
  await fireEvent.input(input, { target: { value: 'Fixture should be empty' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Repair test' }));
  expect(send).toHaveBeenCalledExactlyOnceWith({ review: 3, evidence: 'Fixture should be empty' });
});

it('shows a blocked fix and skipped files together', async () => {
  const api = setup();
  const history = await api.reviewHistory({ review: '4' });
  const result = history.reviews[0].result;
  result.status = 'blocked';
  result.reason = 'Verification failed. No fix pushed.';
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

it('shows two pushes alongside remaining findings and missing CI without loading history', async () => {
  const api = setup();
  const data = await api.dashboard();
  const row = data.projects[0].reviews[0];
  row.pushes = [row.head, 'b'.repeat(40)];
  row.push_verified = false;
  row.result.status = 'findings';
  row.result.severity = { medium: 2 };
  row.result.scope = undefined;
  row.result.ci!.state = 'missing';
  api.dashboard = async () => data;
  const history = vi.spyOn(api, 'reviewHistory');
  render(App, { api });
  const summary = (await screen.findByText('Review details for #208')).closest('summary')!;
  expect(summary.textContent).toContain('2 fixes pushed · findings remain');
  expect(summary.textContent).toContain('2 medium');
  expect(summary.textContent).toContain('CI missing');
  expect(history).not.toHaveBeenCalled();
  await fireEvent.click(summary);
  expect(await screen.findByText(/Ship pushed this fix without running tests/)).toBeTruthy();
  expect((await screen.findByRole('link', { name: 'bbbbbbbb' })).getAttribute('href')).toBe(
    'https://github.com/example/workspace/commit/' + 'b'.repeat(40),
  );
});

it('reloads a stale PR list once after a push without another review', async () => {
  const api = setup();
  const data = await api.dashboard();
  const list = await api.openPulls({ project: 'demo', page: '1' });
  const row = data.projects[0].reviews[0];
  api.dashboard = async () => structuredClone(data);
  const open = vi.spyOn(api, 'openPulls').mockImplementation(async () => structuredClone(list));
  const start = vi.spyOn(api, 'prReviewStarted');
  render(App, { api });
  await screen.findByText('Review details for #208');
  row.id += 1;
  row.head = 'e'.repeat(40);
  row.pushes = [row.head];
  list.pulls.find((pr) => pr.number === row.number)!.head = row.head;
  await fireEvent(document, new Event('visibilitychange'));
  await waitFor(() => expect(open).toHaveBeenCalledTimes(2));
  expect(screen.queryByText('Earlier revision')).toBeNull();
  expect(screen.getByText('Review details for #208').closest('summary')?.textContent).toContain(
    'Fix pushed',
  );
  expect(start).not.toHaveBeenCalled();
});

it('replaces the selected PR verdict with the active phase until the worker finishes', async () => {
  const api = setup();
  const data = await api.dashboard();
  const project = data.projects[0];
  project.run = 'active';
  project.active_pr = 205;
  project.phase = 'preparing';
  api.dashboard = async () => structuredClone(data);
  render(App, { api });
  const summary = (await screen.findByText('Review details for #205')).closest('summary')!;
  expect(summary.textContent).toContain('Preparing fix');
  expect(summary.textContent).toContain('Fix pushed');
  expect(screen.queryByText(/ready for review/i, { selector: '.pana-badge' })).toBeNull();
  expect(screen.getByText('Partial review')).toBeTruthy();
  project.phase = 'follow_up';
  await fireEvent(document, new Event('visibilitychange'));
  await waitFor(() => expect(summary.textContent).toContain('Reviewing pushed fix'));
  project.run = '';
  project.phase = null;
  project.active_pr = null;
  await fireEvent(document, new Event('visibilitychange'));
  await waitFor(() => expect(summary.textContent).toContain('Fix pushed · ready for review'));
});
