<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity';
  import { onMount } from 'svelte';
  import type { Api, Review, Report, OpenPullsReply, Pull } from './lib/api';
  import { Queue } from './lib/queue.svelte';
  import { pana } from './lib/design';
  import Icon from './lib/Icon.svelte';
  let { api }: { api: Api } = $props();
  // svelte-ignore state_referenced_locally
  const store = new Queue(api);
  onMount(() => {
    void store.refresh();
    return store.watch();
  });
  let selected = $state('');
  let project = $derived(store.projects.find((p) => p.id === selected) ?? store.projects[0]);
  let repository = $derived(project?.repository ?? '');
  let remapping = $derived(!!project?.repository && repository.trim() !== project.repository);
  let pushFixes = $derived(!remapping && !!project?.push_fixes);
  let options = $derived(
    store.projects.map((p) => ({
      value: p.id,
      label: p.prefix + ' · ' + (p.repository || 'Set repository'),
    })),
  );
  let reviews = $derived(project?.reviews.filter((r) => r.current) ?? []);
  let running = $derived(store.projects.find((p) => p.run));
  let busy = $derived(store.busy || !!running);
  let listing = $state<{
    project: string;
    repository: string;
    page: number;
    data?: OpenPullsReply;
    loading: boolean;
    failed: boolean;
    merging?: number;
    mergeError?: string;
  } | null>(null);
  let currentList = $derived(
    listing && listing.project === project?.id && listing.repository === project?.repository
      ? listing
      : null,
  );

  async function listPulls(page: number) {
    if (currentList?.loading) return;
    listing = {
      project: project.id,
      repository: project.repository,
      page: currentList?.page ?? 1,
      data: currentList?.data,
      loading: true,
      failed: false,
    };
    const request = listing;
    try {
      const data = await api.openPulls({ project: request.project, page: String(page) });
      if (data.repository !== request.repository) {
        request.failed = true;
        request.data = undefined;
        void store.refresh();
        return;
      }
      request.page = page;
      request.data = data;
    } catch {
      request.failed = true;
    } finally {
      request.loading = false;
    }
  }
  let error = $derived(store.error || project?.error);
  const when = (seconds: number) =>
    new Date(seconds * 1000).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  const states = {
    ready: ['Ready for review', 'success'],
    ci: ['CI unverified', 'warning'],
    blocked: ['Blocked', 'warning'],
    partial: ['Partial review', 'warning'],
    findings: ['Needs fixes', 'error'],
    fixed: ['Fix pushed', 'info'],
  };
  const ciKinds = [
    { kind: 'security', label: 'Security' },
    { kind: 'coverage', label: 'Coverage' },
    { kind: 'browser', label: 'Browser tests' },
    { kind: 'visual', label: 'Visual regression' },
  ];
  const severityColors = { critical: 'error', high: 'error', medium: 'warning', low: 'info' };
  let histories = $state<Partial<Record<number, Promise<{ reviews: Review[] }>>>>({});
  const loadedAt = new SvelteMap<number, number | undefined>();
  $effect(() => {
    for (const r of reviews) {
      if (loadedAt.has(r.id) && loadedAt.get(r.id) !== r.result.ci?.checked) loadReview(r.id);
    }
  });
  function loadReview(id: number) {
    loadedAt.set(id, reviews.find((r) => r.id === id)?.result.ci?.checked);
    histories[id] = api.reviewHistory({ review: String(id) });
  }
  function choose(value: string) {
    listing = null;
    merged = null;
    selected = value;
    store.error = '';
  }
  let dialog: HTMLDialogElement;
  let pending = $state<Parameters<Api['prReviewStarted']>[0] | null>(null);

  let merge = $state<{
    request: Parameters<Api['prSquashMerged']>[0];
    title: string;
    status: string;
  } | null>(null);
  let merged = $state<{ repository: string; number: number; sha: string } | null>(null);

  function outdated(saved: Review, pr: Pull) {
    return (
      saved.head !== pr.head ||
      saved.base !== pr.base ||
      saved.result.title !== pr.title ||
      saved.result.draft !== pr.draft ||
      saved.result.ticket !== pr.ticket
    );
  }
  function askMerge(pr: Pull, saved?: Review) {
    const { number, head, base, title } = pr;
    merge = {
      request: { project: project.id, repository: project.repository, number, head, base },
      title,
      status: !saved
        ? 'No Ship review'
        : outdated(saved, pr)
          ? 'Ship reviewed an earlier revision'
          : states[saved.result.status][0],
    };
    dialog.returnValue = '';
    dialog.showModal();
  }

  async function squash(request: Parameters<Api['prSquashMerged']>[0]) {
    const list = currentList;
    if (
      !list?.data ||
      list.project !== request.project ||
      list.repository !== request.repository ||
      list.failed ||
      list.loading ||
      project.run
    )
      throw new Error('Refresh open PRs and confirm the merge again.');
    merged = null;
    list.merging = request.number;
    let sha: string;
    try {
      ({ sha } = await api.prSquashMerged(request));
    } catch {
      list.mergeError =
        'Could not confirm the merge of PR #' +
        request.number +
        '. Check GitHub, then refresh open PRs before trying again.';
      return;
    } finally {
      list.merging = undefined;
    }
    list.data.pulls = list.data.pulls.filter((pr) => pr.number !== request.number);
    merged = { repository: request.repository, number: request.number, sha };
    if (currentList === list) await listPulls(list.page);
  }

  function review(number: number, refresh: boolean) {
    const request = {
      project: project.id,
      repository: project.repository,
      number,
      refresh,
      fix_repository: project.push_fixes ? project.repository : '',
    };
    if (!request.fix_repository) {
      void store.act(() => api.prReviewStarted(request));
      return;
    }
    pending = request;
    dialog.returnValue = '';
    dialog.showModal();
  }

  function confirmAction() {
    const selectedMerge = merge;
    merge = null;
    if (selectedMerge) {
      if (dialog.returnValue === 'confirm') void store.act(() => squash(selectedMerge.request));
      return;
    }
    const request = pending;
    pending = null;
    if (dialog.returnValue === 'confirm' && request)
      void store.act(() => api.prReviewStarted(request));
  }

  function save(e: SubmitEvent) {
    e.preventDefault();
    const data = new FormData(e.currentTarget as HTMLFormElement);
    const input = {
      project: project.id,
      repository: String(data.get('repo')),
      push_fixes: data.has('push_fixes'),
    };
    void store.act(() => api.projectSaved(input));
  }
</script>

{#snippet status(r: Review)}
  <span class={'pana-badge pana-badge--' + states[r.result.status][1]}>
    {states[r.result.status][0]}
  </span>
{/snippet}
{#snippet report(label: string, pass: Report | undefined)}
  {#if pass}
    <section class="axis">
      <h3>{label}</h3>
      <p>{pass.summary}</p>
      {#each pass.findings as issue, i (i)}
        <div class="finding">
          <div class="row">
            {#if issue.severity}<span
                class={'pana-badge pana-badge--' + severityColors[issue.severity]}
              >
                {issue.severity}
              </span>{/if}
            <code>{issue.path}</code>
          </div>
          <p>{issue.evidence}</p>
          <p><strong>Regression check</strong> · {issue.test}</p>
        </div>
      {/each}
    </section>
  {/if}
{/snippet}
{#snippet evidence(r: Review)}
  <div class="evidence">
    <p class="meta">
      {r.result.branch} · {when(r.created)}{r.result.model ? ' · ' + r.result.model : ''}
    </p>
    {#if r.result.reason}<p>{r.result.reason}</p>{/if}
    {#if r.result.scope}
      {@const scope = r.result.scope}
      <section class="axis">
        <h3>Reviewed {scope.reviewed} of {scope.total} changed files</h3>
        {#if scope.reviewed + (scope.skipped?.length ?? 0) !== scope.total}
          <p>GitHub returned an incomplete file list.</p>
        {/if}
        {#each scope.skipped ?? [] as item, i (i)}
          <p>Skipped <code>{item.path}</code> · {item.reason}</p>
        {/each}
        {#each scope.recovered ?? [] as path, i (i)}
          <p>Compared full revisions of <code>{path}</code></p>
        {/each}
        {#if scope.indexed !== undefined}
          <details>
            <summary>
              Repository context · {scope.indexed} paths · {scope.sources?.length ?? 0} sources
            </summary>
            {#each scope.sources ?? [] as path, i (i)}
              <p>
                <code>{path}</code>
                {#if scope.dependencies?.[path]?.length}
                  <span class="meta">
                    · Possible imports · {scope.dependencies[path].join(', ')}
                  </span>
                {/if}
              </p>
            {/each}
          </details>
          {#each scope.limitations ?? [] as limit, i (i)}<p class="meta">{limit}</p>{/each}
        {/if}
      </section>
    {/if}
    {#if r.result.ci}
      {@const ci = r.result.ci}
      <section class="axis">
        <div class="row spread">
          <h3>GitHub checks</h3>
          <span
            class={'pana-badge pana-badge--' +
              (ci.state === 'passed' ? 'success' : ci.state === 'failed' ? 'error' : 'warning')}
          >
            {ci.state}
          </span>
        </div>
        <p>{ci.summary}</p>
        {#if ci.checked}<p class="meta">CI checked · {when(ci.checked)}</p>{/if}
        {#if r.current && ['ci', 'ready', 'findings'].includes(r.result.status)}
          <div class="row">
            <button
              class="pana-button pana-button--secondary pana-button--sm"
              type="button"
              disabled={busy}
              onclick={() => store.act(() => api.ciRefreshed({ review: r.id }))}
            >
              Recheck CI
            </button>
            <span class="meta">No Claude credits</span>
          </div>
        {/if}
        {#each ci.checks ?? [] as check, i (i)}
          <div class="row spread"><span>{check.name}</span><strong>{check.state}</strong></div>
        {/each}
        {#each ciKinds as group (group.kind)}
          {#if !ci.checks?.some((c) => c.kind === group.kind)}
            <p class="meta">{group.label} · Not reported</p>
          {/if}
        {/each}
        <a
          class="pana-link"
          target="_blank"
          rel="noopener noreferrer"
          href={'https://github.com/' + project.repository + '/commit/' + r.head}
        >
          View commit {r.head.slice(0, 8)} ↗
        </a>
      </section>
    {/if}
    {@render report('Code & standards', r.result.standards)}
    {@render report('Ticket requirements', r.result.requirements)}
    {@render report('Security practices', r.result.security)}
    {@render report('Performance', r.result.performance)}
    {@render report('Test coverage', r.result.coverage)}
    {@render report('Visual design & UX', r.result.ux)}
    <div class="row">
      <a
        class="pana-link"
        href={'https://github.com/' + project.repository + '/pull/' + r.number}
        target="_blank"
        rel="noopener noreferrer"
      >
        Open PR #{r.number} ↗
      </a>
      {#if r.result.verification}<a
          class="pana-link"
          href={'https://github.com/' +
            project.repository +
            '/actions/runs/' +
            r.result.verification}
          target="_blank"
          rel="noopener noreferrer"
        >
          Verification ↗
        </a>{/if}
      {#if r.result.fix}<span>Fix <code>{r.result.fix.slice(0, 8)}</code></span>{/if}
    </div>
  </div>
{/snippet}

<main class="page">
  <header class="row spread">
    <div>
      <h1>Pull requests</h1>
      <p class="meta">Targeting <code>release/next</code></p>
    </div>
    {#if store.status === 'ready' && project}
      <button
        class="pana-button pana-button--secondary"
        type="button"
        disabled={busy}
        onclick={() => store.act(api.projectsSynced)}
      >
        <Icon name="refresh-01" />Sync Board
      </button>
    {/if}
  </header>
  {#if store.status === 'loading'}
    <div class="stack" aria-busy="true" aria-label="Loading reviews">
      {#each [0, 1, 2] as i (i)}<div
          class="pana-skeleton"
          aria-hidden="true"
          style="--pana-skeleton-height: 44px; --pana-skeleton-index: {i}"
        ></div>{/each}
    </div>
  {:else}
    {#if store.status === 'error' || store.stale || error}
      <div class="pana-banner-frame" role="alert">
        <div class="pana-banner pana-banner--warning">
          <div class="pana-banner__content">
            <div class="pana-banner__description">
              {store.stale
                ? 'Showing saved reviews. Refresh failed.'
                : store.status === 'error'
                  ? 'Could not load your review queue.'
                  : error}
            </div>
          </div>
          {#if store.status === 'error' || store.stale}<div class="pana-banner__end">
              <button
                type="button"
                class="pana-button pana-button--secondary pana-button--sm"
                onclick={store.retry}
              >
                Try again
              </button>
            </div>{/if}
        </div>
      </div>
    {/if}
    {#if store.status === 'ready' && !project}
      <div class="pana-empty-state" role="status">
        <div class="pana-empty-state__icon" aria-hidden="true">
          <Icon name="inbox" class="pana-icon pana-icon--lg pana-icon--secondary" />
        </div>
        <div class="pana-empty-state__text">
          <h2 class="pana-empty-state__title">Connect Board</h2>
          <p class="pana-empty-state__description">
            Ask Pana to sync your Board projects, then choose a repository to review.
          </p>
        </div>
        <div class="pana-empty-state__actions">
          <button
            class="pana-button pana-button--primary"
            type="button"
            disabled={busy}
            onclick={() => store.act(api.projectsSynced)}
          >
            {busy ? 'Syncing…' : 'Sync Board'}
          </button>
        </div>
      </div>
    {:else if project}
      <div class="panel stack">
        <div class="toolbar">
          {#key JSON.stringify(options) + project.id}
            <div class="picker">
              <label class="pana-field__label" for="project">Project & repository</label>
              <div class="pana-selector">
                <button
                  id="project"
                  type="button"
                  class="pana-selector__value"
                  role="combobox"
                  aria-expanded="false"
                  aria-controls="project-options"
                  use:pana={['PanaSelector', options, project.id, choose]}
                >
                  <span>{options.find((o) => o.value === project.id)?.label}</span>
                </button>
                <Icon name="arrow-down-01" class="pana-icon pana-icon--sm pana-icon--secondary" />
              </div>
            </div>
          {/key}
          {#if project.repository}
            <button
              class="pana-button pana-button--primary"
              type="button"
              disabled={store.busy || currentList?.loading}
              onclick={() => listPulls(currentList?.page ?? 1)}
            >
              {currentList ? 'Refresh PRs' : 'List open PRs'}
            </button>
          {/if}
        </div>
        {#key JSON.stringify([project.id, project.repository, project.push_fixes])}
          <details open={!project.repository}>
            <summary class="settings">
              Repository settings · {project.push_fixes ? 'Verified fixes enabled' : 'Review only'}
            </summary>
            <form class="stack" onsubmit={save}>
              <div class="pana-field">
                <div class="pana-field__labels">
                  <label class="pana-field__label" for="repo">GitHub repository</label>
                </div>
                <div class="pana-text-input">
                  <input
                    class="pana-text-input__input"
                    id="repo"
                    name="repo"
                    required
                    placeholder="owner/repository"
                    bind:value={repository}
                  />
                </div>
              </div>
              <div class="pana-checkbox-input">
                <label class="pana-checkbox-input__row">
                  <input
                    type="checkbox"
                    class="pana-checkbox"
                    name="push_fixes"
                    aria-describedby="fixes-help"
                    bind:checked={pushFixes}
                    disabled={remapping}
                  />
                  <span class="pana-checkbox-input__labels">
                    <span class="pana-checkbox-input__label">Push verified fixes</span>
                    <span class="pana-checkbox-input__description" id="fixes-help">
                      {remapping
                        ? 'Save the new repository before enabling fixes.'
                        : 'After ship-verify.yml passes, Ship can push one fix to the selected PR’s source branch.'}
                    </span>
                  </span>
                </label>
              </div>
              <div class="row">
                <button
                  class="pana-button pana-button--secondary"
                  type="submit"
                  disabled={store.busy || !!project.run}
                >
                  Save settings
                </button>
              </div>
            </form>
          </details>
        {/key}
      </div>
      {#if project.repository}
        {#if running}
          <p role="status">
            Review in progress for {running.repository}. Wait for it to finish before starting
            another.
          </p>
        {/if}
        {#if merged && merged.repository === project.repository}
          <p role="status">
            Squash merged PR #{merged.number} into <code>release/next</code> ·
            <code>{merged.sha.slice(0, 8)}</code>
          </p>
        {/if}
        {#if currentList}
          {#if currentList.mergeError}<p role="alert">{currentList.mergeError}</p>{/if}
          {#if currentList.loading}
            <div aria-busy="true" aria-label="Loading open PRs" class="stack">
              <div
                class="pana-skeleton"
                aria-hidden="true"
                style="--pana-skeleton-height: 44px"
              ></div>
            </div>
          {:else if currentList.failed}
            <p role="alert">
              Could not load open PRs. {currentList.data ? 'Showing the previous list. ' : ''}Choose
              Refresh PRs to retry.
            </p>
          {/if}
          {#if currentList.data}
            {@const data = currentList.data}
            <section class="stack" aria-label="Open pull requests">
              <div class="row spread">
                <h2>Open PRs</h2>
                <p class="meta">Review uses Claude credits for one PR.</p>
              </div>
              {#if data.pulls.length}
                <p class="meta" id="review-info">
                  Choosing Review sends changes, repository paths, related source, guidance and the
                  Board ticket to Claude.
                </p>
                <div class="panel queue">
                  {#each data.pulls as pr (pr.number)}
                    {@const saved = reviews.find((r) => r.number === pr.number)}
                    <div class="pull">
                      <span class="identity">
                        <strong>{pr.title}</strong>
                        <span class="meta">
                          #{pr.number} · {pr.ticket || 'No ticket'}{pr.draft ? ' · Draft' : ''}
                        </span>
                        {#if saved}<span class="meta">
                            Last review · {outdated(saved, pr)
                              ? 'Earlier revision'
                              : states[saved.result.status][0]} · {when(saved.created)}
                          </span>{/if}
                      </span>
                      <div class="pull-actions">
                        <button
                          class="pana-button pana-button--sm {saved
                            ? 'pana-button--secondary'
                            : 'pana-button--primary'}"
                          type="button"
                          disabled={busy || currentList.loading}
                          aria-describedby="review-info"
                          aria-label="{saved ? 'Review again' : 'Review'} PR #{pr.number}"
                          onclick={() => review(pr.number, !!saved)}
                        >
                          {saved ? 'Review again' : 'Review'}
                        </button>
                        <button
                          type="button"
                          class="pana-button pana-button--secondary pana-button--sm"
                          aria-label="Squash and merge PR #{pr.number}"
                          aria-busy={currentList.merging === pr.number}
                          aria-disabled={currentList.merging === pr.number || undefined}
                          disabled={store.busy ||
                            !!project.run ||
                            currentList.loading ||
                            currentList.failed ||
                            !!currentList.mergeError ||
                            pr.draft}
                          onclick={() => askMerge(pr, saved)}
                        >
                          {currentList.merging === pr.number ? 'Merging…' : 'Squash and merge'}
                        </button>
                      </div>
                    </div>
                  {/each}
                </div>
              {:else}
                <div class="pana-empty-state" role="status">
                  <div class="pana-empty-state__text">
                    <h3 class="pana-empty-state__title">
                      {currentList.page === 1
                        ? 'No open PRs targeting release/next'
                        : 'No more open PRs'}
                    </h3>
                    <p class="pana-empty-state__description">
                      {currentList.page === 1
                        ? 'Choose Refresh PRs when a new pull request opens.'
                        : 'Choose Previous to return to the last page.'}
                    </p>
                  </div>
                </div>
              {/if}
              {#if currentList.page > 1 || data.more}
                {@const page = currentList.page}
                <div class="row spread">
                  <button
                    type="button"
                    class="pana-button pana-button--secondary pana-button--sm"
                    disabled={page === 1 || currentList.loading}
                    onclick={() => listPulls(page - 1)}
                  >
                    Previous
                  </button>
                  <span class="meta">Page {page}</span>
                  <button
                    type="button"
                    class="pana-button pana-button--secondary pana-button--sm"
                    disabled={!data.more || currentList.loading}
                    onclick={() => listPulls(page + 1)}
                  >
                    Next
                  </button>
                </div>
              {/if}
            </section>
          {/if}
        {:else}
          <p class="meta">List open PRs to choose one. Listing uses no Claude credits.</p>
        {/if}
        {#if reviews.length}
          <h2>Saved reviews · {reviews.length}</h2>
          <div class="panel queue">
            {#each reviews as r (r.id)}
              {@const historyRequest = histories[r.id]}
              <details
                class="review"
                ontoggle={(event) => {
                  if (event.currentTarget.open && !histories[r.id]) loadReview(r.id);
                }}
              >
                <summary>
                  <span class="summary">
                    <span class="identity">
                      <strong>{r.result.title}</strong><span class="meta">
                        #{r.number} · {r.result.ticket || 'No ticket'} ·
                        <code>{r.head.slice(0, 8)}</code>{r.result.draft ? ' · Draft' : ''}
                      </span>
                      {#if r.result.severity && Object.keys(r.result.severity).length}
                        <span class="meta">
                          {Object.entries(r.result.severity)
                            .map(([level, count]) => count + ' ' + level)
                            .join(' · ')}
                        </span>
                      {/if}
                    </span>{@render status(r)}<Icon
                      name="arrow-down-01"
                      class="pana-icon pana-icon--sm pana-icon--secondary"
                    />
                  </span>
                </summary>
                {#if historyRequest}
                  {#await historyRequest}
                    <p role="status">Loading review…</p>
                  {:then data}
                    {@const history = data.reviews.slice(1)}
                    {@render evidence(data.reviews[0])}
                    {#if history.length}
                      <div class="history">
                        <h3>Previous reviews</h3>
                        {#each history as h (h.id)}<details>
                            <summary>
                              <code>{h.head.slice(0, 8)}</code> · {when(h.created)} · {states[
                                h.result.status
                              ][0]}
                            </summary>{@render evidence(h)}
                          </details>{/each}
                      </div>
                    {/if}
                  {:catch}
                    <p role="alert">Could not load this review.</p>
                    <button
                      type="button"
                      class="pana-button pana-button--secondary"
                      onclick={() => loadReview(r.id)}
                    >
                      Try again
                    </button>
                  {/await}
                {/if}
              </details>
            {/each}
          </div>
        {/if}
      {/if}
    {/if}
  {/if}
</main>

<dialog
  bind:this={dialog}
  onclose={confirmAction}
  class="pana-dialog pana-dialog--alert"
  id="confirm-action"
  role="alertdialog"
  aria-labelledby="confirm-title"
  aria-describedby="confirm-text"
  style="--pana-dialog-width: 400px"
>
  <form method="dialog" class="pana-dialog__form">
    <div class="pana-dialog__header">
      <div class="pana-dialog__titles">
        <h2 class="pana-dialog__title" id="confirm-title">
          {#if merge}Squash and merge PR #{merge.request.number}?{:else}Review PR #{pending?.number} and
            push a verified fix?{/if}
        </h2>
      </div>
    </div>
    <div class="pana-dialog__content">
      <span id="confirm-text">
        {#if merge}
          <span class="stack merge-summary">
            <strong>{merge.title}</strong>
            <span>
              This will combine all changes through <code>{merge.request.head.slice(0, 8)}</code>
              into one commit on <strong>{merge.request.repository}</strong> ·
              <code>release/next</code>
              and close PR #{merge.request.number}.
            </span>
            <span class="meta">{merge.status} · GitHub’s merge rules apply.</span>
          </span>
        {:else}
          For PR #{pending?.number} in <strong>{pending?.fix_repository}</strong>, Ship sends
          changes, repository paths, related source, guidance and ticket details to Claude and
          proposed fixes to GitHub Actions. Ship can push one verified commit to this PR’s source
          branch.
        {/if}
      </span>
    </div>
    <div class="pana-dialog__footer">
      <!-- svelte-ignore a11y_autofocus -->
      <button class="pana-button pana-button--secondary" value="cancel" autofocus>Cancel</button>
      <button
        class="pana-button pana-button--primary"
        value="confirm"
        disabled={merge ? store.busy || !!project?.run : busy}
      >
        {merge ? 'Squash and merge' : 'Review and fix'}
      </button>
    </div>
  </form>
</dialog>
