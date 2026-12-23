<script lang="ts">
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { onMount } from 'svelte';
  import type { Api, Review, Report, OpenPullsReply, Pull, Project } from './lib/api';
  import { canRetry, outdated, previousReview, pacoRestriction, skippedGroups } from './lib/review';
  import { Queue } from './lib/queue.svelte';
  import { pana } from './lib/design';
  import Icon from './lib/Icon.svelte';
  let { api }: { api: Api } = $props();
  // svelte-ignore state_referenced_locally
  const store = new Queue(api);
  onMount(() => {
    void store.refresh();
  });
  let selected = $state('');
  let project = $derived(store.projects.find((p) => p.id === selected) ?? store.projects[0]);
  let options = $derived(
    store.projects.map((p) => ({
      value: p.id,
      label: p.prefix + ' · ' + (p.repository || 'Set repository'),
    })),
  );
  let reviews = $derived(project?.reviews.filter((r) => r.current) ?? []);
  let running = $derived(store.projects.find((p) => p.run));
  $effect(() => store.watch(running ? 2000 : 10000));
  let busy = $derived(store.busy || !!running);
  let listing = $state<{
    project: string;
    repository: string;
    page: number;
    data?: OpenPullsReply;
    loading: boolean;
    failed: boolean;
    mergeError?: string;
    merging?: number;
  } | null>(null);
  let currentList = $derived(
    listing && listing.project === project?.id && listing.repository === project?.repository
      ? listing
      : null,
  );

  const reviewWait = $derived(
    running
      ? 'Wait for Ship to finish reviewing ' +
          running.repository +
          (running.active_pr ? ' #' + running.active_pr : '') +
          '.'
      : '',
  );
  const pacoWait = $derived.by(() => {
    if (reviewWait) return reviewWait;
    if (store.busy) return 'Wait for the current action to finish.';
    if (currentList?.loading) return 'Wait for the PR list to finish loading.';
    if (currentList?.failed) return 'Refresh PRs to check the latest revision.';
    if (store.stale) return 'Choose Try again to reload the latest request status.';
    return '';
  });

  let openCount = $derived(
    currentList?.page === 1 && currentList.data && !currentList.data.more
      ? currentList.data.pulls.length
      : undefined,
  );

  // Ordinary dashboard polls do not trigger GitHub requests.
  $effect(() => {
    if (!project?.repository) listing = null;
    else if (!currentList) void listPulls(1);
  });

  async function listPulls(page: number) {
    if (currentList?.loading) return;
    listing = {
      project: project.id,
      repository: project.repository,
      page: currentList?.page ?? 1,
      data: currentList?.data,
      loading: true,
      failed: currentList?.failed ?? false,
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
      request.failed = false;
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
    ready: ['Ready for review', 'success', 'checkmark-circle-02'],
    suggestions: ['Ready with suggestions', 'success', 'checkmark-circle-02'],
    ci: ['CI unverified', 'warning', 'clock-01'],
    blocked: ['Blocked', 'warning', 'square-lock-02'],
    partial: ['Partial review', 'warning', 'dashed-line-circle'],
    no_code: ['No reviewable changes', 'info', 'file-01'],
    findings: ['Needs fixes', 'error', 'alert-02'],
    historical: ['Earlier review', 'info', 'clock-01'],
  };
  function failedCI(review: Review) {
    return review.result.status === 'ci' && review.result.ci?.state === 'failed';
  }
  function verdict(review: Review) {
    return failedCI(review)
      ? ['CI failed or cancelled', 'error', 'cancel-circle']
      : states[review.result.status];
  }
  const waiting = { icon: 'clock-01', status: 'warning' };
  const checkStates = {
    passed: { icon: 'checkmark-circle-02', status: 'success' },
    failed: { icon: 'cancel-circle', status: 'error' },
    pending: waiting,
    unknown: waiting,
    missing: waiting,
  };
  const phases = {
    reviewing: 'Reviewing changes',
    requirements: 'Checking ticket requirements',
    commenting: 'Posting comment',
    ci: 'Checking CI',
  };
  function phaseLabel(p: Project) {
    const phase = p.phase ? phases[p.phase] : 'Review in progress';
    return p.chunk ? phase + ' · Chunk ' + p.chunk : phase;
  }
  const ciKinds = [
    { kind: 'security', label: 'Security' },
    { kind: 'coverage', label: 'Coverage' },
    { kind: 'browser', label: 'Browser tests' },
    { kind: 'visual', label: 'Visual regression' },
  ];
  const severities = ['critical', 'high', 'medium', 'low'] as const;
  const severityColors = { critical: 'red', high: 'red', medium: 'orange', low: 'blue' };
  let histories = $state<Partial<Record<number, Promise<{ reviews: Review[] }>>>>({});
  const expanded = new SvelteSet<number>();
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
    merged = null;
    selected = value;
    store.error = '';
  }
  let dialog: HTMLDialogElement;
  type MergeRequest = Parameters<Api['prSquashMerged']>[0];
  type Pending =
    | {
        kind: 'review';
        title: string;
        request: Parameters<Api['prReviewStarted']>[0];
        retry?: Pick<Review, 'id' | 'head'>;
      }
    | { kind: 'merge'; request: MergeRequest; title: string; verdict: string };
  const dialogLabels = {
    merge: { title: 'Squash and merge', confirm: 'Squash and merge' },
    review: { title: 'Review and post to', confirm: 'Review and post' },
    retry: { title: 'Retry review for', confirm: 'Retry and post' },
  };
  let pending = $state<Pending | null>(null);
  let retrySelected = $state(false);
  const labels = $derived(dialogLabels[retrySelected ? 'retry' : (pending?.kind ?? 'review')]);
  const retryUnavailable = $derived(
    store.stale ||
      !currentList ||
      currentList.loading ||
      currentList.failed ||
      !reviews.some((r) => pending?.kind === 'review' && r.id === pending.retry?.id && canRetry(r)),
  );
  let merged = $state<{ repository: string; number: number; sha: string } | null>(null);

  function ask(action: Pending) {
    retrySelected = false;
    pending = action;
    dialog.returnValue = '';
    dialog.showModal();
  }

  function askMerge(pr: Pull, saved?: Review) {
    const { number, head, base, title } = pr;
    ask({
      kind: 'merge',
      request: { project: project.id, repository: project.repository, number, head, base },
      title,
      verdict: !saved
        ? 'No Ship review'
        : outdated(saved, pr)
          ? 'Ship reviewed an earlier revision'
          : verdict(saved)[0],
    });
  }

  async function squash(request: MergeRequest) {
    const list = currentList;
    const pr = list?.data?.pulls.find((p) => p.number === request.number);
    if (
      !list?.data ||
      list.project !== request.project ||
      list.repository !== request.repository ||
      list.loading ||
      list.failed ||
      list.mergeError ||
      store.stale ||
      !pr ||
      pr.draft ||
      pr.head !== request.head ||
      pr.base !== request.base
    )
      throw new Error('Refresh PRs and confirm the merge again.');
    merged = null;
    list.merging = request.number;
    try {
      const { sha } = await api.prSquashMerged(request);
      merged = { repository: request.repository, number: request.number, sha };
      list.data.pulls = list.data.pulls.filter((p) => p.number !== request.number);
    } catch {
      list.mergeError =
        'Could not confirm the merge of PR #' +
        request.number +
        '. Check GitHub and refresh PRs before trying again.';
      return;
    } finally {
      list.merging = undefined;
    }
    if (currentList === list) await listPulls(list.page);
  }

  function confirmAction() {
    const action = pending;
    const retry = retrySelected;
    const unavailable = retryUnavailable;
    pending = null;
    if (dialog.returnValue !== 'confirm' || !action || busy) return;
    if (action.kind === 'merge') void store.act(() => squash(action.request));
    else if (retry) {
      if (!action.retry || unavailable) return;
      const review = action.retry.id;
      void store.act(() => api.partialReviewRetried({ review }));
    } else void store.act(() => api.prReviewStarted(action.request));
  }

  function save(e: SubmitEvent) {
    e.preventDefault();
    const data = new FormData(e.currentTarget as HTMLFormElement);
    const input = {
      project: project.id,
      repository: String(data.get('repo')),
    };
    void store.act(() => api.projectSaved(input));
  }
</script>

{#snippet savedReview(r: Review, pr: Pull, progress: string)}
  {@const earlier = outdated(r, pr)}
  {@const historyRequest = histories[r.id]}
  {@const scope = r.result.scope}
  <details
    class="review"
    open={expanded.has(r.id)}
    ontoggle={(event) => {
      if (event.currentTarget.open) {
        expanded.add(r.id);
        if (!histories[r.id]) loadReview(r.id);
      } else expanded.delete(r.id);
    }}
  >
    <summary>
      <span class="summary">
        {#if progress}
          <span class="pana-badge pana-badge--info">{progress}</span>
        {:else if earlier}
          <span class="pana-badge pana-badge--warning">
            <Icon name="clock-01" />PR changed
          </span>
        {:else}
          {@const [label, status, icon] = verdict(r)}
          <span class={'pana-badge pana-badge--' + status}><Icon name={icon} />{label}</span>
          {#each severities as level (level)}
            {@const count = r.result.severity?.[level]}
            {#if count}
              <strong class="severity" data-level={level}>{count} {level}</strong>
            {/if}
          {/each}
          {#if scope?.total && !scope.incomplete && !scope.list_incomplete}
            <span class="stat meta">
              <Icon name="file-01" />{scope.reviewed}
              {scope.reviewed === 1 ? 'file' : 'files'}
            </span>
          {/if}
          {#if r.result.ci && !failedCI(r)}
            {@const state = r.result.ci.state}
            {@const check = checkStates[state]}
            <span class="stat meta">
              <Icon
                name={check.icon}
                class={'pana-icon pana-icon--sm pana-icon--' + check.status}
              />
              CI {state}
            </span>
          {/if}
        {/if}
        <span class="disclosure">
          Review details for #{r.number}
          <Icon name="arrow-down-01" class="pana-icon pana-icon--sm pana-icon--secondary" />
        </span>
      </span>
      {#if !progress && !earlier && (scope?.incomplete || scope?.list_incomplete)}
        <span class="meta reasons">
          {#if scope.list_incomplete}
            <span>Incomplete GitHub file list</span>
          {:else}
            {@const gap = scope.total - scope.reviewed}
            <span>
              {scope.reviewed} of {scope.total} files reviewed{gap > 0
                ? ' · ' + gap + (gap === 1 ? ' needs' : ' need') + ' manual review'
                : ''}
            </span>
          {/if}
          {#if scope.skip_reasons && !expanded.has(r.id)}
            <span>
              {Object.entries(scope.skip_reasons)
                .map(([reason, count]) => reason + ' (' + count + ')')
                .join(' · ')}
            </span>
          {/if}
        </span>
      {/if}
    </summary>
    {#if earlier}
      <p>
        This review covers an earlier revision of PR #{r.number} · {r.result.title} · {verdict(
          r,
        )[0]}
      </p>
    {/if}
    {#if historyRequest}
      {#await historyRequest}
        <p role="status" aria-busy="true" aria-label="Loading review">Loading review…</p>
      {:then data}
        {@const history = data.reviews.slice(1)}
        {@render evidence(data.reviews[0], r.result.comment_id, !earlier)}
        {#if history.length}
          <div class="history">
            <h3>Previous reviews</h3>
            {#each history as h (h.id)}<details>
                <summary>
                  <code>{h.head.slice(0, 8)}</code> · {when(h.created)} · {verdict(h)[0]}
                </summary>{@render evidence(h, h.result.comment_id)}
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
{/snippet}

{#snippet report(label: string, pass: Report | undefined)}
  {#if pass}
    <section class="axis">
      <h3>{label}</h3>
      {#each pass.findings as issue, i (i)}
        <div class="finding" data-level={issue.severity}>
          <div class="row">
            {#if issue.severity}<span
                class={'pana-badge pana-badge--' + severityColors[issue.severity]}
              >
                {issue.severity}
              </span>{/if}
            <code>{issue.path}</code>
          </div>
          <p>{issue.evidence}</p>
          <p class="meta regression">
            <Icon name="tick-double-02" /><span>
              <strong>Regression check</strong> · {issue.test}
            </span>
          </p>
        </div>
      {/each}
      {#if pass.findings.length}
        <details>
          <summary class="meta">Assessment summary</summary>
          <p class="assessment">{pass.summary}</p>
        </details>
      {:else}
        <p class="assessment">{pass.summary}</p>
      {/if}
    </section>
  {/if}
{/snippet}
{#snippet evidence(r: Review, commentId: number | undefined, current = false)}
  {@const assessments = [
    { label: 'Code & standards', pass: r.result.standards },
    { label: 'Ticket requirements', pass: r.result.requirements },
    { label: 'Security practices', pass: r.result.security },
    { label: 'Performance', pass: r.result.performance },
    { label: 'Test coverage', pass: r.result.coverage },
    { label: 'Visual design & UX', pass: r.result.ux },
  ]}
  {@const remaining = assessments.filter(({ pass }) => pass && !pass.findings.length)}
  <div class="evidence">
    {#if r.result.scope?.incomplete || r.result.status === 'partial'}
      <div class="pana-banner-frame">
        <div class="pana-banner pana-banner--warning">
          <div class="pana-banner__icon-wrap" aria-hidden="true">
            <span class="pana-banner__icon"><Icon name="alert-02" /></span>
          </div>
          <div class="pana-banner__content">
            <div class="pana-banner__title">Manual review needed</div>
            <div class="pana-banner__description">
              {#if r.result.scope?.reviewed === 0 && r.result.status === 'partial'}
                Ship skipped Claude.
              {/if}
              Ship cannot mark this PR ready until all included changes are reviewed.
              <a
                class="pana-link"
                href={'https://github.com/' + project.repository + '/pull/' + r.number + '/files'}
                target="_blank"
                rel="noopener noreferrer"
              >
                View changed files on GitHub
              </a>
            </div>
          </div>
        </div>
      </div>
    {/if}
    {#if r.result.reason}<p>{r.result.reason}</p>{/if}
    {#each assessments as { label, pass } (label)}
      {#if pass?.findings.length}{@render report(label, pass)}{/if}
    {/each}
    {#if remaining.length}
      <details class="remaining">
        <summary>Assessments without findings · {remaining.length}</summary>
        {#each remaining as { label, pass } (label)}
          {@render report(label, pass)}
        {/each}
      </details>
    {/if}
    {#if r.result.scope || r.result.ci}
      <div class="verification">
        {#if r.result.scope}
          {@const scope = r.result.scope}
          <section class="axis">
            <h3 class="stat"><Icon name="file-01" />Review scope</h3>
            {#if scope.total}
              <p>
                Reviewed {scope.reviewed} of {scope.total}
                {scope.total === 1 ? 'file' : 'files'}
              </p>
            {/if}
            {#if scope.chunks && scope.chunks > 1}
              <p class="meta">{scope.completed_chunks} of {scope.chunks} chunks completed</p>
            {/if}
            {#if scope.excluded}
              <p class="meta">
                {scope.excluded} other {scope.excluded === 1 ? 'file' : 'files'} excluded
              </p>
            {/if}
            {#if scope.list_incomplete || scope.reviewed + (scope.skipped?.length ?? 0) !== scope.total}
              <p>GitHub returned an incomplete file list.</p>
            {/if}
            {#each skippedGroups(scope.skipped) as group (group.reason)}
              <details class="skipped">
                <summary>{group.label} · {group.reason}</summary>
                <ul>
                  {#each group.paths as path, i (i)}
                    <li><code>{path}</code></li>
                  {/each}
                </ul>
              </details>
            {/each}
            {#each scope.recovered ?? [] as path, i (i)}
              <p>Compared full revisions of <code>{path}</code></p>
            {/each}
            {#if scope.indexed !== undefined}
              <details>
                <summary class="meta">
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
                {#each scope.limitations ?? [] as limit, i (i)}<p class="meta">{limit}</p>{/each}
              </details>
            {/if}
          </section>
        {/if}
        {#if r.result.ci}
          {@const ci = r.result.ci}
          <section class="axis">
            <div class="row spread">
              <h3 class="stat"><Icon name="security-check" />GitHub checks</h3>
              <span class={'pana-badge pana-badge--' + checkStates[ci.state].status}>
                {ci.state}
              </span>
            </div>
            <p>{ci.summary}</p>
            {#if ci.checked}<p class="meta">CI checked · {when(ci.checked)}</p>{/if}
            <details>
              <summary class="meta">Check results · {ci.checks?.length ?? 0} reported</summary>
              {#each ci.checks ?? [] as check, i (i)}
                <div class="row spread">
                  <span>{check.name}</span><strong>{check.state}</strong>
                </div>
              {/each}
              {#each ciKinds as group (group.kind)}
                {#if !ci.checks?.some((c) => c.kind === group.kind)}
                  <p class="meta">{group.label} · Not reported</p>
                {/if}
              {/each}
            </details>
            {#if current && r.current && ['ci', 'ready', 'findings', 'suggestions'].includes(r.result.status)}
              <div class="row">
                <button
                  class="pana-button pana-button--secondary pana-button--sm"
                  type="button"
                  disabled={busy}
                  onclick={() => store.act(() => api.ciRefreshed({ review: r.id }))}
                >
                  Recheck CI
                </button>
                <span class="meta">Updates Ship only · No Claude credits</span>
              </div>
            {/if}
          </section>
        {/if}
      </div>
    {/if}
    <div class="review-footer meta">
      <div class="meta branch">
        <code>{r.result.branch}</code> · {when(r.created)}{r.result.model
          ? ' · ' + r.result.model
          : ''}
      </div>
      <div class="row">
        <a
          class="pana-link"
          target="_blank"
          rel="noopener noreferrer"
          href={'https://github.com/' + project.repository + '/commit/' + r.head}
        >
          View commit {r.head.slice(0, 8)} ↗
        </a>
        {#if commentId}
          <a
            class="pana-link"
            href={'https://github.com/' +
              project.repository +
              '/pull/' +
              r.number +
              '#issuecomment-' +
              commentId}
            target="_blank"
            rel="noopener noreferrer"
          >
            View PR comment ↗
          </a>
        {/if}
      </div>
    </div>
  </div>
{/snippet}

<main class="page">
  <header class="row spread">
    <div>
      <h1>Open PRs{openCount === undefined ? '' : ' · ' + openCount}</h1>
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
          <div class="pana-banner__icon-wrap" aria-hidden="true">
            <span class="pana-banner__icon"><Icon name="alert-02" /></span>
          </div>
          <div class="pana-banner__content">
            <div class="pana-banner__description">
              {store.stale
                ? 'Dashboard refresh failed. Showing previous data.'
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
                  aria-disabled={!!currentList?.merging}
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
              Refresh PRs
            </button>
          {/if}
        </div>
        {#key JSON.stringify([project.id, project.repository])}
          <details open={!project.repository}>
            <summary class="settings">Repository settings</summary>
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
                    value={project.repository}
                  />
                </div>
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
            {phaseLabel(running)} · {running.repository}{running.active_pr
              ? ' #' + running.active_pr
              : ''}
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
              {#if data.pulls.length}
                <details class="help meta">
                  <summary>How reviews and Ask Paco work</summary>
                  <p id="review-info">
                    Review reuses a matching review. To start over, select Retry review in the
                    Review dialog. New reviews post a verdict on GitHub and use Claude credits.
                  </p>
                  <p>
                    Ask Paco requires a posted review with Medium or higher findings. Pana asks you
                    to confirm before sending anything to Slack.
                  </p>
                </details>
                <div class="queue">
                  {#each data.pulls as pr (pr.number)}
                    {@const saved = reviews.find((r) => r.number === pr.number)}
                    {@const progress =
                      project.run && project.active_pr === pr.number && project.phase
                        ? phaseLabel(project)
                        : ''}
                    {@const current = saved && !outdated(saved, pr) ? saved : undefined}
                    {@const needsReview =
                      !current || !canRetry(current) || current.result.status === 'blocked'}
                    {@const changed = saved && !current}
                    {@const restriction = changed
                      ? previousReview(saved, pr, verdict(saved)[0])
                      : pacoRestriction(current)}
                    {@const mustWait =
                      reviewWait && (needsReview || (current?.paco === 'pending' && project.run))}
                    {@const disabledReason = mustWait
                      ? reviewWait + ' ' + restriction
                      : restriction || pacoWait}
                    {@const hint =
                      changed && saved.head !== pr.head
                        ? 'This PR changed. Review the latest revision first.'
                        : disabledReason}
                    {@const noteId = 'next-' + pr.number}
                    <article class="pull panel" aria-labelledby={'pr-title-' + pr.number}>
                      <div class="identity">
                        <div class="references meta">
                          <a
                            class="pana-link stat"
                            href={'https://github.com/' + data.repository + '/pull/' + pr.number}
                            aria-label="Open PR #{pr.number} on GitHub"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            #{pr.number}<Icon
                              name="link-square-02"
                              class="pana-icon pana-icon--xsm"
                            />
                          </a>
                          <span>{pr.ticket || 'No ticket'}</span>
                          {#if pr.draft}<span class="pana-badge">Draft</span>{/if}
                          {#if saved && saved.head === pr.head}
                            <span class="sha" title={saved.head}>
                              {saved.result.status === 'blocked' ? 'Attempted' : 'Reviewed'}
                              {saved.head.slice(0, 8)}
                            </span>
                          {/if}
                        </div>
                        <h2 id={'pr-title-' + pr.number}>{pr.title}</h2>
                      </div>
                      {#if saved}
                        {#key saved.id}
                          {@render savedReview(saved, pr, progress)}
                        {/key}
                      {:else if progress}
                        <div class="summary">
                          <span class="pana-badge pana-badge--info">{progress}</span>
                        </div>
                      {/if}
                      {#if !progress}
                        <p
                          class="request-note"
                          id={noteId}
                          aria-live={current?.paco ? 'polite' : 'off'}
                        >
                          {#if disabledReason}
                            {disabledReason}
                            {#if current?.result.status === 'ci' && current.result.ci && !current.paco}
                              Open Review details to recheck CI without using Claude credits.
                            {/if}
                          {:else}
                            Choose Ask Paco to draft a request. Confirm the Slack draft in Pana.
                          {/if}
                        </p>
                      {/if}
                      <div
                        class="pull-actions"
                        role="group"
                        aria-label="Actions for PR #{pr.number}"
                      >
                        <button
                          class="pana-button pana-button--sm {needsReview
                            ? 'pana-button--primary'
                            : 'pana-button--secondary'}"
                          type="button"
                          disabled={busy || currentList.loading}
                          aria-describedby="review-info"
                          aria-label="Review PR #{pr.number}"
                          onclick={() =>
                            ask({
                              kind: 'review',
                              title: pr.title,
                              retry:
                                current && canRetry(current) && !store.stale && !currentList.failed
                                  ? { id: current.id, head: current.head }
                                  : undefined,
                              request: {
                                project: project.id,
                                repository: project.repository,
                                number: pr.number,
                                refresh: !!saved,
                              },
                            })}
                        >
                          Review
                        </button>
                        {#key hint}
                          <button
                            type="button"
                            class="pana-button pana-button--sm {disabledReason
                              ? 'pana-button--secondary'
                              : 'pana-button--primary'}"
                            aria-label="Ask Paco about PR #{pr.number} via Slack"
                            aria-disabled={!!disabledReason}
                            aria-describedby={progress ? undefined : noteId}
                            data-pana-tooltip={hint || undefined}
                            data-placement="above"
                            use:pana={['PanaTooltip', hint]}
                            onclick={() => {
                              if (disabledReason || !current) return;
                              void store.act(() => api.pacoRequestPrepared({ review: current.id }));
                            }}
                          >
                            <Icon name="message-01" />Ask Paco
                          </button>
                        {/key}
                        <button
                          type="button"
                          class="pana-button pana-button--ghost merge pana-button--sm"
                          aria-label="Merge PR #{pr.number}"
                          aria-busy={currentList.merging === pr.number}
                          disabled={busy ||
                            store.stale ||
                            currentList.loading ||
                            currentList.failed ||
                            !!currentList.mergeError ||
                            pr.draft}
                          onclick={() => askMerge(pr, saved)}
                        >
                          Merge
                        </button>
                      </div>
                    </article>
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
                    disabled={page === 1 || currentList.loading || store.busy}
                    onclick={() => listPulls(page - 1)}
                  >
                    Previous
                  </button>
                  <span class="meta">Page {page}</span>
                  <button
                    type="button"
                    class="pana-button pana-button--secondary pana-button--sm"
                    disabled={!data.more || currentList.loading || store.busy}
                    onclick={() => listPulls(page + 1)}
                  >
                    Next
                  </button>
                </div>
              {/if}
            </section>
          {/if}
        {/if}
      {/if}
    {/if}
  {/if}
</main>

<dialog
  bind:this={dialog}
  onclose={confirmAction}
  class="pana-dialog pana-dialog--alert"
  id="review-confirm"
  role="alertdialog"
  aria-labelledby="review-title"
  aria-describedby="review-description"
  style="--pana-dialog-width:400px"
>
  <form method="dialog" class="pana-dialog__form">
    <div class="pana-dialog__header">
      <div class="pana-dialog__titles">
        <h2 class="pana-dialog__title" id="review-title">
          {labels.title} PR #{pending?.request.number}?
        </h2>
      </div>
    </div>
    <div class="pana-dialog__content">
      <div id="review-description">
        {#if pending}
          <strong>{pending.request.repository} #{pending.request.number}</strong> · {pending.title}
          <br /><br />
        {/if}
        {#if pending?.kind === 'merge'}
          This will combine all changes at <code>{pending.request.head.slice(0, 12)}</code> into one
          commit on <strong>release/next</strong> and close the PR.
          <br /><br />
          Review status · {pending.verdict}
        {:else}
          {#if pending?.kind === 'review' && pending.retry}
            <div class="pana-checkbox-input">
              <label class="pana-checkbox-input__row">
                <input
                  type="checkbox"
                  class="pana-checkbox"
                  aria-labelledby="retry-label"
                  aria-describedby="retry-description"
                  bind:checked={retrySelected}
                />
                <span class="pana-checkbox-input__labels">
                  <span class="pana-checkbox-input__label" id="retry-label">Retry review</span>
                  <span class="pana-checkbox-input__description" id="retry-description">
                    Review <code>{pending.retry.head.slice(0, 12)}</code> from scratch and post a new
                    comment even if nothing changed.
                  </span>
                </span>
              </label>
            </div>
            {#if retrySelected && retryUnavailable}
              <p role="alert">Ship can no longer verify this review. Cancel and refresh PRs.</p>
            {:else if retrySelected}
              <p>Ship keeps the previous review. Some files may still need manual review.</p>
            {:else}
              <p>
                By default, Ship reuses the saved review and comment if the inputs are unchanged.
              </p>
            {/if}
          {:else}
            Ship checks the latest changes. Each new review adds a new comment on GitHub.
            {#if pending?.request.refresh}
              If the inputs are unchanged, Ship reuses the saved review and any confirmed comment.
            {/if}
          {/if}
          <br />
          For a new review, Ship sends code and ticket details to Claude. Each chunk uses two calls billed
          to your Claude credits. Anyone who can read the PR can see the verdict, findings, ticket assessment
          and CI results.
        {/if}
      </div>
    </div>
    <div class="pana-dialog__footer">
      <!-- svelte-ignore a11y_autofocus -->
      <button class="pana-button pana-button--secondary" value="cancel" autofocus>Cancel</button>
      <button
        class="pana-button {pending?.kind === 'merge'
          ? 'pana-button--destructive'
          : 'pana-button--primary'}"
        value="confirm"
        disabled={!pending || busy || (retrySelected && retryUnavailable)}
      >
        {labels.confirm}
      </button>
    </div>
  </form>
</dialog>
