<script lang="ts">
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { onMount } from 'svelte';
  import type { Api, Review, Report, OpenPullsReply, Pull } from './lib/api';
  import { skippedGroups } from './lib/review';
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
    lastReviewId: number;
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

  // A follow-up can finish while this list still shows the pre-push head.
  $effect(() => {
    const list = currentList;
    if (!list?.data || list.loading || list.merging || list.mergeError || project.run) return;
    if (
      reviews.some(
        (r) =>
          r.id > list.lastReviewId &&
          r.pushes?.length &&
          list.data?.pulls.some((pr) => pr.number === r.number && pr.head !== r.head),
      )
    ) {
      void listPulls(list.page);
    }
  });

  async function listPulls(page: number) {
    if (currentList?.loading) return;
    listing = {
      project: project.id,
      repository: project.repository,
      page: currentList?.page ?? 1,
      lastReviewId: reviews.reduce((id, r) => Math.max(id, r.id), 0),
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
    ready: ['Ready for review', 'success'],
    ci: ['CI unverified', 'warning'],
    blocked: ['Blocked', 'warning'],
    partial: ['Partial review', 'warning'],
    no_code: ['No reviewable changes', 'info'],
    findings: ['Needs fixes', 'error'],
    fixed: ['Fix pushed', 'info'],
  };
  const phases = {
    reviewing: 'Reviewing changes',
    requirements: 'Checking ticket requirements',
    preparing: 'Preparing fix',
    verifying: 'Verifying fix',
    pushing: 'Pushing fix',
    follow_up: 'Reviewing pushed fix',
    ci: 'Checking CI',
  };
  function pushLabel(count: number) {
    return count === 1 ? 'Fix pushed' : count + ' fixes pushed';
  }
  function verdict(r: Review) {
    const status = r.result.status;
    const count = r.pushes?.length ?? 0;
    if (!count || status === 'fixed') return states[status][0];
    const action = pushLabel(count);
    if (status === 'findings') return action + ' · findings remain';
    if (status === 'ci') return action + ' · CI ' + (r.result.ci?.state ?? 'unknown');
    return action + ' · ' + states[status][0].toLowerCase();
  }
  const ciKinds = [
    { kind: 'security', label: 'Security' },
    { kind: 'coverage', label: 'Coverage' },
    { kind: 'browser', label: 'Browser tests' },
    { kind: 'visual', label: 'Visual regression' },
  ];
  const severityColors = { critical: 'error', high: 'error', medium: 'warning', low: 'info' };
  let histories = $state<Partial<Record<number, Promise<{ reviews: Review[] }>>>>({});
  const expanded = new SvelteSet<number>();
  const sourceFix = new SvelteMap<number, boolean>();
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
          : verdict(saved),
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
      fix_repository: project.repository,
    };
    void store.act(() => api.prReviewStarted(request));
  }

  function confirmMerge() {
    const selectedMerge = merge;
    merge = null;
    if (dialog.returnValue === 'confirm' && selectedMerge)
      void store.act(() => squash(selectedMerge.request));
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
  {@const pushes = r.pushes ?? []}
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
        {#if (progress || earlier) && pushes.length && pr.head === r.head}
          <span class="pana-badge pana-badge--info">{pushLabel(pushes.length)}</span>
        {/if}
        {#if progress}
          <span class="pana-badge pana-badge--info">{progress}</span>
        {:else if earlier}
          <strong>Earlier revision</strong>
        {:else}
          <span
            class={'pana-badge pana-badge--' +
              (pushes.length && r.result.status === 'findings'
                ? 'warning'
                : states[r.result.status][1])}
          >
            {verdict(r)}
          </span>
          {#if scope?.list_incomplete}
            <span>Incomplete GitHub file list</span>
          {:else if scope?.incomplete}
            {@const gap = scope.total - scope.reviewed}
            <span>
              {scope.reviewed} of {scope.total}
              files reviewed{gap > 0
                ? ' · ' + gap + (gap === 1 ? ' needs' : ' need') + ' manual review'
                : ''}
            </span>
          {/if}
          {#if r.result.severity && Object.keys(r.result.severity).length}
            <strong>
              {Object.entries(r.result.severity)
                .map(([level, count]) => count + ' ' + level)
                .join(' · ')}
            </strong>
          {/if}
          {#if pushes.length && r.result.ci && r.result.status !== 'ci' && r.result.ci.state !== 'passed'}
            <span class="meta">CI {r.result.ci.state}</span>
          {/if}
        {/if}
        <span class="disclosure">
          Review details for #{r.number}
          <Icon name="arrow-down-01" class="pana-icon pana-icon--sm pana-icon--secondary" />
        </span>
      </span>
      {#if !progress && !earlier && scope?.incomplete && scope.skip_reasons && !expanded.has(r.id)}
        <span class="meta reasons">
          {Object.entries(scope.skip_reasons)
            .map(([reason, count]) => reason + ' (' + count + ')')
            .join(' · ')}
        </span>
      {/if}
    </summary>
    {#if earlier}
      <p>
        This review covers an earlier revision of PR #{r.number} · {r.result.title} · {states[
          r.result.status
        ][0]}
      </p>
    {/if}
    {#if historyRequest}
      {#await historyRequest}
        <p role="status" aria-busy="true" aria-label="Loading review">Loading review…</p>
      {:then data}
        {@const history = data.reviews.slice(1)}
        {@const pushed = history.find((h) => h.result.fix === r.head)}
        {#if pushes.length}
          <div class="row">
            <strong>Ship commits</strong>
            {#each pushes as sha (sha)}
              <a
                class="pana-link"
                href={'https://github.com/' + project.repository + '/commit/' + sha}
                target="_blank"
                rel="noopener noreferrer"
              >
                <code>{sha.slice(0, 8)}</code>
              </a>
            {/each}
          </div>
        {/if}
        {#if pushed || r.push_verified !== undefined}
          {#if r.push_verified ?? pushed?.result.verification}
            <p>Ship pushed a verified fix in this revision.</p>
          {:else}
            <p>Ship pushed this fix without running tests. Check CI for this revision.</p>
            {#if pr.head === r.head && !pr.draft && ['ready', 'ci', 'findings'].includes(r.result.status)}
              <details>
                <summary>Report a failing Ship test</summary>
                <form
                  class="stack"
                  onsubmit={(event) => {
                    event.preventDefault();
                    const evidence = String(
                      new FormData(event.currentTarget).get('failure') ?? '',
                    ).trim();
                    if (evidence)
                      void store.act(() => api.testFailureReported({ review: r.id, evidence }));
                  }}
                >
                  <div class="pana-field">
                    <label class="pana-field__label" for="failure-{r.id}">Test failure</label>
                    <div class="pana-text-area">
                      <textarea
                        class="pana-text-area__control"
                        id="failure-{r.id}"
                        name="failure"
                        oninput={(event) =>
                          sourceFix.set(
                            r.id,
                            event.currentTarget.value.trimStart().startsWith('Fix source '),
                          )}
                        rows="4"
                        required
                        maxlength="2000"
                        aria-describedby="failure-info-{r.id}"></textarea>
                    </div>
                  </div>
                  <p class="meta" id="failure-info-{r.id}">
                    Describe the failure without secrets. To fix code, start with
                    <code>Fix source src/app.py</code> using the reviewed paths separated by spaces. Put
                    the failure on the next line. Otherwise Ship repairs test inputs and related notes.
                    Ship uses Claude credits, pushes one fix and reviews it again.
                  </p>
                  <button
                    type="submit"
                    disabled={busy}
                    class="pana-button pana-button--secondary pana-button--sm"
                  >
                    {sourceFix.get(r.id) ? 'Fix source and add test' : 'Repair test'}
                  </button>
                </form>
              </details>
            {/if}
          {/if}
        {/if}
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
{/snippet}

{#snippet report(label: string, pass: Report | undefined)}
  {#if pass}
    <section class="axis">
      <h3>{label}</h3>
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
          <p class="meta"><strong>Regression check</strong> · {issue.test}</p>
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
{#snippet evidence(r: Review)}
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
    <p class="meta">
      <code>{r.head.slice(0, 8)}</code> · {r.result.branch} · {when(r.created)}{r.result.model
        ? ' · ' + r.result.model
        : ''}
    </p>
    {#if r.result.scope?.incomplete || r.result.status === 'partial'}
      <div class="pana-banner-frame">
        <div class="pana-banner pana-banner--warning">
          <div class="pana-banner__icon-wrap" aria-hidden="true">
            <span class="pana-banner__icon"><Icon name="alert-02" /></span>
          </div>
          <div class="pana-banner__content">
            <div class="pana-banner__title">Manual review needed</div>
            <div class="pana-banner__description">
              {#if r.result.scope?.reviewed === 0}
                Ship skipped Claude and made no fixes.
              {:else if r.result.status === 'partial' && !r.result.reason}
                Ship can fix findings in reviewed files.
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
    {#if r.result.scope}
      {@const scope = r.result.scope}
      <section class="axis">
        {#if scope.total}
          <h3>
            Reviewed {scope.reviewed} of {scope.total}
            {scope.total === 1 ? 'file' : 'files'}
          </h3>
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
        <details>
          <summary class="meta">Check results · {ci.checks?.length ?? 0} reported</summary>
          {#each ci.checks ?? [] as check, i (i)}
            <div class="row spread"><span>{check.name}</span><strong>{check.state}</strong></div>
          {/each}
          {#each ciKinds as group (group.kind)}
            {#if !ci.checks?.some((c) => c.kind === group.kind)}
              <p class="meta">{group.label} · Not reported</p>
            {/if}
          {/each}
        </details>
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
            {running.phase ? phases[running.phase] : 'Review in progress'} · {running.repository}{running.active_pr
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
                <p class="meta" id="review-info">
                  Ship sends code, Markdown, TXT, paths and ticket details to Claude using your
                  credits. It can push one fix with a regression test and review the new commit.
                  Drafts stay read-only. A configured GitHub Actions verifier receives the files and
                  must pass. Otherwise Ship pushes without running tests.
                </p>
                <div class="panel queue">
                  {#each data.pulls as pr (pr.number)}
                    {@const saved = reviews.find((r) => r.number === pr.number)}
                    {@const reviewLabel = saved ? 'Review and fix again' : 'Review and fix'}
                    {@const progress =
                      project.run && project.active_pr === pr.number && project.phase
                        ? phases[project.phase]
                        : ''}
                    <article class="pull">
                      <div class="pull-top">
                        <div class="identity">
                          <span class="meta">
                            #{pr.number} · {pr.ticket || 'No ticket'}{pr.draft ? ' · Draft' : ''}
                          </span>
                          <h2>{pr.title}</h2>
                        </div>
                        <div class="pull-actions">
                          <button
                            class="pana-button pana-button--sm {saved
                              ? 'pana-button--secondary'
                              : 'pana-button--primary'}"
                            type="button"
                            disabled={busy || currentList.loading}
                            aria-describedby="review-info"
                            aria-label="{reviewLabel} PR #{pr.number}"
                            onclick={() => review(pr.number, !!saved)}
                          >
                            {reviewLabel}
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
                      {#if saved}
                        {#key saved.id}
                          {@render savedReview(saved, pr, progress)}
                        {/key}
                      {:else if progress}
                        <div class="summary">
                          <span class="pana-badge pana-badge--info">{progress}</span>
                        </div>
                      {/if}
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
        {/if}
      {/if}
    {/if}
  {/if}
</main>

<dialog
  bind:this={dialog}
  onclose={confirmMerge}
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
          {#if merge}Squash and merge PR #{merge.request.number}?{/if}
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
        {/if}
      </span>
    </div>
    <div class="pana-dialog__footer">
      <!-- svelte-ignore a11y_autofocus -->
      <button class="pana-button pana-button--secondary" value="cancel" autofocus>Cancel</button>
      <button
        class="pana-button pana-button--primary"
        value="confirm"
        disabled={!merge || store.busy || !!project?.run}
      >
        Squash and merge
      </button>
    </div>
  </form>
</dialog>
