<script lang="ts">
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { onMount, tick } from 'svelte';
  import Confirm from './lib/Confirm.svelte';
  import type { Api, Review, Report, OpenPullsReply, Pull, Project } from './lib/api';
  import {
    canRetry,
    directPaco,
    outdated,
    previousReview,
    pacoRestriction,
    skippedGroups,
  } from './lib/review';
  import Settings from './lib/Settings.svelte';
  import Status from './lib/Status.svelte';
  import { type Configuration, preview, projectWorkflow, severityLabels } from './lib/settings';
  import { Queue, type PullTarget } from './lib/queue.svelte';
  import { cycleDialogFocus, pana, projectSelector } from './lib/design';
  import Icon from './lib/Icon.svelte';
  let confirmation: Confirm;
  let { api }: { api: Api } = $props();
  // svelte-ignore state_referenced_locally
  const store = new Queue(api);
  let config = $state<Configuration>();
  let settingsView = $state<Settings>();
  let configuring = $state(false);
  let configError = $state(false);
  let loadingConfig = $state(false);
  let savedList: { scroll: number; project: string; opener: string } | undefined;
  async function loadConfig() {
    if (loadingConfig) return;
    loadingConfig = true;
    configError = false;
    try {
      const next = await api.configuration();
      if (!config || next.revision >= config.revision) config = next;
    } catch {
      configError = true;
    } finally {
      loadingConfig = false;
    }
  }
  $effect(() => {
    if (
      !settingsView?.updating() &&
      !pending &&
      !configError &&
      config &&
      (store.revision ?? 0) > config.revision
    )
      void loadConfig();
  });

  function focusHeading(node: HTMLElement) {
    node.focus();
  }
  function openSettings(opener: string) {
    syncCount = undefined;
    savedList = { scroll: window.scrollY, project: project?.id ?? selected, opener };
    history.replaceState({ ...history.state, shipSettings: false, ...savedList }, '');
    history.pushState({ shipSettings: true }, '');
    configuring = true;
    if (!config || configError) void loadConfig();
    document.documentElement.scrollTop = 0;
  }

  function restoreView() {
    configuring = !!history.state?.shipSettings;
    if (configuring) {
      if (!config || configError) void loadConfig();
      document.documentElement.scrollTop = 0;
      return;
    }
    selected = history.state?.project ?? selected;
    void tick().then(() => {
      if (configuring) return;
      const trigger = document.getElementById(history.state?.opener ?? 'ship-settings');
      const target =
        trigger && !trigger.matches(':disabled')
          ? trigger
          : document.getElementById('ship-settings');
      document.documentElement.scrollTop = history.state?.scroll ?? 0;
      target?.focus({ preventScroll: true });
      const rect = target?.getBoundingClientRect();
      if (rect && (rect.top < 0 || rect.bottom > window.innerHeight))
        target?.scrollIntoView?.({ block: 'center' });
    });
  }
  function closeSettings() {
    const nav = (window as Window & { navigation?: { canGoBack: boolean; back: () => void } })
      .navigation;
    if (nav?.canGoBack && history.state?.shipSettings) nav.back();
    else {
      history.replaceState({ shipSettings: false, ...savedList }, '');
      restoreView();
    }
  }
  function targetFor(number: number): PullTarget {
    return { project: project.id, repository: project.repository, number };
  }
  // Two projects can show the same PR number while a request is in flight.
  function onProject(target?: PullTarget) {
    if (target && target.project === project?.id && target.repository === project.repository)
      return target.number;
  }
  const activeNumber = $derived(onProject(store.target));
  function actionFor(number: number) {
    return activeNumber === number ? store.action : undefined;
  }
  function commentFailure(number: number) {
    return store.failure?.action === 'comment' && onProject(store.failure.target) === number;
  }
  function clearCommentFailure(number: number) {
    if (commentFailure(number)) store.failure = undefined;
  }
  async function publish(row: Review, publish: boolean, body: string) {
    const { id: review, number } = row;
    const target = targetFor(number);
    const details = histories.get(review);
    const { draft_revision, draft_body } = details?.data?.[0]?.result ?? {};
    if (busy || !draft_revision || !draft_body || !details || details.loading || details.failed)
      return;
    const invalid = (message: string) => {
      comments.set(review, { text: body, original: draft_body, error: message });
      void tick().then(() => document.getElementById('ship-github-comment-' + review)?.focus());
    };
    if (publish && !body.trim()) return invalid('Enter a GitHub comment.');
    if (publish && new TextEncoder().encode(body).length > 60_000)
      return invalid('Shorten the comment to 60 KB or less.');
    if (
      !(await confirmation.ask(
        publish ? 'Publish GitHub comment?' : 'Keep this review private?',
        target.repository +
          ' #' +
          number +
          ' · ' +
          (publish
            ? 'Everyone who can read the pull request will see the edited GitHub comment.'
            : 'Ship will discard this draft and keep the original assessment in history.'),
        publish ? 'Publish comment' : 'Keep private',
        !publish,
      ))
    )
      return;
    if (
      !onProject(target) ||
      histories.get(review) !== details ||
      !reviews.some((r) => r.id === review && r.result.publication === 'pending')
    ) {
      store.failure = {
        action: 'comment',
        target,
        message: 'The review changed. Check the latest draft before deciding again.',
      };
      return;
    }
    await store.act(
      publish ? 'comment' : 'private',
      async () => {
        try {
          await api.publicationDecided({ review, publish, body, draft_revision });
          comments.delete(review);
        } finally {
          await loadReview(review);
        }
      },
      target,
    );
    // Link the handler's explanation to this editor without guessing whether
    // a failed request means the text itself was invalid.
    if (commentFailure(number)) {
      await tick();
      document.getElementById('ship-github-comment-' + review)?.focus();
    }
  }
  onMount(() => {
    void loadConfig();
    void store.refresh();
    history.scrollRestoration = 'manual';
    if (history.state?.shipSettings) configuring = true;
    window.addEventListener('popstate', restoreView);
    return () => window.removeEventListener('popstate', restoreView);
  });
  // A card Pana sends opens one PR. It selects once, starts nothing and is then forgotten.
  // Read both names literally: Pana's validator compares them with `links` in the manifest.
  const linked = {
    project: new URLSearchParams(location.search).get('project') ?? '',
    pr: Number(new URLSearchParams(location.search).get('pr')),
  };
  let link = $state(linked.project ? linked : null);
  let badLink = $state(false);
  let notOpen = $state<number>();
  let selected = $state(linked.project);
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
  let busy = $derived(store.busy || store.stale || !!running);
  let listing = $state<{
    project: string;
    repository: string;
    page: number;
    data?: OpenPullsReply;
    loading: boolean;
    failed: boolean;
    mergeError?: string;
    merging?: number;
    conflictCount?: number;
  } | null>(null);
  let currentList = $derived(
    listing && listing.project === project?.id && listing.repository === project?.repository
      ? listing
      : null,
  );

  const requestedConflictDrafts = new SvelteSet<string>();
  async function draftConflict(pr: Pull) {
    if (pacoWait || pr.conflict_confirmed || !pr.conflicts) return;
    const target = targetFor(pr.number);
    const input = { project: target.project, number: String(pr.number), approval: pr.approval };
    if (await store.act('conflict', () => api.pacoConflictDraft(input), target))
      requestedConflictDrafts.add(input.approval);
  }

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
    else if (
      !currentList.loading &&
      !store.busy &&
      currentList.conflictCount !== project.conflict_count &&
      currentList.data?.pulls.some((p) => p.conflicts && !p.conflict_confirmed)
    )
      void listPulls(currentList.page);
  });

  async function listPulls(page: number) {
    if (currentList?.loading) return;
    listing = {
      project: project.id,
      repository: project.repository,
      page: currentList?.page ?? 1,
      conflictCount: project.conflict_count,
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
      if (request === currentList && store.failure?.action === 'conflict')
        store.failure = undefined;
      request.page = page;
      const focused = document.activeElement;
      const row = focused?.closest('.conflict-request')?.closest('article');
      request.data = data;
      if (row && focused) {
        await tick();
        if (
          !focused.isConnected &&
          request === currentList &&
          document.activeElement === document.body
        ) {
          const next = row.isConnected
            ? row
            : document.querySelector<HTMLElement>('.pull, #empty-prs');
          next?.focus({ preventScroll: true });
        }
      }
    } catch {
      request.failed = true;
    } finally {
      request.loading = false;
    }
  }
  $effect(() => {
    if (!link || !project) return;
    const { pr } = link;
    if (project.id !== link.project || !project.repository || !Number.isInteger(pr) || pr < 1) {
      link = null;
      badLink = true;
      return;
    }
    if (!currentList?.data || currentList.loading || currentList.failed) return;
    const { data, page } = currentList;
    if (data.pulls.some((p) => p.number === pr)) {
      link = null;
      void reveal(pr);
    } else if (data.more) void listPulls(page + 1);
    else {
      link = null;
      notOpen = pr;
      if (page > 1) void listPulls(1);
    }
  });

  async function reveal(pr: number) {
    const saved = reviews.find((r) => r.number === pr);
    if (saved) {
      loadReview(saved.id);
      expanded.add(saved.id);
    }
    await tick();
    const row = document.getElementById('pr-' + pr);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'start' });
  }
  const error = $derived(store.failure?.action === 'sync' ? store.failure.message : project?.error);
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
  type History = {
    checked?: number;
    data?: Review[];
    loading: boolean;
    failed: boolean;
  };
  const histories = new SvelteMap<number, History>();
  const comments = new SvelteMap<number, { original: string; text: string; error?: string }>();
  const expanded = new SvelteSet<number>();
  $effect(() => {
    for (const r of reviews) {
      const details = histories.get(r.id);
      if (details && !details.loading && details.checked !== r.result.ci?.checked)
        void loadReview(r.id);
      if (r.result.publication !== 'pending') comments.delete(r.id);
    }
  });
  async function loadReview(id: number) {
    const previous = histories.get(id);
    if (previous?.loading) return;
    const checked = reviews.find((r) => r.id === id)?.result.ci?.checked;
    // Keep the editor and the active selection mounted during background CI refreshes.
    histories.set(id, { checked, data: previous?.data, loading: true, failed: false });
    try {
      const data = await api.reviewHistory({ review: String(id) });
      histories.set(id, { checked, data: data.reviews, loading: false, failed: false });
    } catch {
      histories.set(id, { checked, data: previous?.data, loading: false, failed: true });
    }
  }
  function choose(value: string) {
    merged = null;
    link = null;
    notOpen = undefined;
    badLink = false;
    selected = value;
  }
  // A detached worker can reject the approval after the start event has returned.
  // Only refresh the GitHub list for this attempt, never on routine polls.
  let requestedReview = $state('');
  $effect(() => {
    if (!requestedReview || store.busy || store.stale || running) return;
    if (project?.id === requestedReview && project.error && currentList) {
      if (currentList.loading) return;
      void listPulls(currentList.page);
    }
    requestedReview = '';
  });
  let dialog: HTMLDialogElement;
  type MergeRequest = Parameters<Api['prSquashMerged']>[0];
  type Pending =
    | {
        kind: 'review';
        title: string;
        pull: Pull;
        request: PullTarget;
        retry?: Pick<Review, 'id' | 'head'>;
      }
    | { kind: 'merge'; request: MergeRequest; title: string; verdict: string };
  const dialogLabels = {
    merge: { title: 'Squash and merge', confirm: 'Squash and merge' },
    review: { title: 'Review', confirm: 'Review and post' },
    retry: { title: 'Retry review for', confirm: 'Retry and post' },
  };
  let pending = $state<Pending | null>(null);
  let choice = $derived(
    pending?.kind === 'review' && config
      ? projectWorkflow(config.settings, pending.request.project)
      : '',
  );
  const plan = $derived(config && !configError && !loadingConfig ? preview(config, choice) : null);
  let retrySelected = $state(false);
  const labels = $derived(dialogLabels[retrySelected ? 'retry' : (pending?.kind ?? 'review')]);
  const retryUnavailable = $derived(
    store.stale ||
      !currentList ||
      currentList.loading ||
      currentList.failed ||
      !reviews.some((r) => pending?.kind === 'review' && r.id === pending.retry?.id && canRetry(r)),
  );
  let merged = $state<{ repository: string; number: number; sha: string; target?: number } | null>(
    null,
  );

  let estimate = $state<number>();
  $effect(() => {
    estimate = undefined;
    if (!pending || pending.kind === 'merge' || !plan) return;
    let valid = true;
    void api
      .reviewEstimate({
        project: pending.request.project,
        repository: pending.request.repository,
        number: String(pending.request.number),
        workflow: choice,
      })
      .then((data) => {
        if (valid && data.revision === config?.revision) estimate = data.calls;
      })
      .catch(() => {});
    return () => {
      valid = false;
    };
  });
  let opener: HTMLButtonElement;
  function ask(action: Pending, trigger: HTMLButtonElement) {
    if (pending) return;
    syncCount = undefined;
    opener = trigger;
    retrySelected = false;
    pending = action;
    dialog.returnValue = '';
    void tick().then(() => {
      dialog.showModal();
      dialog.querySelector('.pana-dialog__content')!.scrollTop = 0;
    });
  }

  function askMerge(trigger: HTMLButtonElement, pr: Pull, saved?: Review) {
    const { number, head, base, title } = pr;
    ask(
      {
        kind: 'merge',
        request: { project: project.id, repository: project.repository, number, head, base },
        title,
        verdict: !saved
          ? 'No Ship review'
          : outdated(saved, pr)
            ? 'Ship reviewed an earlier revision'
            : verdict(saved)[0],
      },
      trigger,
    );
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
      pr.conflicts ||
      pr.head !== request.head ||
      pr.base !== request.base
    )
      throw new Error('Refresh PRs and confirm the merge again.');
    merged = null;
    const index = list.data.pulls.indexOf(pr);
    list.merging = request.number;
    try {
      const { sha } = await api.prSquashMerged(request);
      list.data.pulls = list.data.pulls.filter((p) => p.number !== request.number);
      if (currentList === list) await listPulls(list.page);
      if (currentList?.project !== request.project || currentList.repository !== request.repository)
        return;
      const pulls = currentList.data?.pulls ?? [];
      const target = (pulls[index] ?? pulls.at(-1))?.number;
      merged = { repository: request.repository, number: request.number, sha, target };
    } catch {
      list.mergeError =
        'Could not confirm the merge of PR #' +
        request.number +
        '. Check GitHub and refresh PRs before trying again.';
      return;
    } finally {
      list.merging = undefined;
    }
    await tick();
    const next = document.getElementById(merged.target ? 'pr-' + merged.target : 'empty-prs');
    next?.focus({ preventScroll: true });
    next?.scrollIntoView?.({ block: 'start' });
  }

  function confirmAction() {
    const action = pending;
    const retry = retrySelected;
    const unavailable = retryUnavailable;
    const workflow = plan?.workflow.id;
    pending = null;
    if (action?.kind === 'review' && dialog.returnValue === 'settings') {
      openSettings(opener.id);
      return;
    }
    if (dialog.returnValue !== 'confirm' || !action || busy) {
      opener?.focus();
      return;
    }
    if (action.kind === 'merge')
      void store.act('merge', () => squash(action.request), action.request);
    else if (config && workflow) {
      if (retry && (!action.retry || unavailable)) return;
      const request = {
        project: action.request.project,
        repository: action.request.repository,
        number: action.request.number,
        approval: action.pull.approval,
        workflow,
        revision: config.revision,
        retry: retry && action.retry ? action.retry.id : 0,
      };
      void store.act(
        'review',
        async () => {
          try {
            await api.workflowStarted(request);
            requestedReview = request.project;
          } catch (error) {
            void loadConfig();
            throw error;
          }
        },
        action.request,
      );
    }
  }

  let syncCount = $state<number>();
  const syncing = $derived(store.action === 'sync');
  function syncBoard() {
    if (busy) return;
    syncCount = undefined;
    void store.act('sync', async () => {
      const result = await api.projectsSynced();
      syncCount = result.count;
    });
  }

  type RepositoryEdit = { open: boolean; value?: string; error?: string };
  const repositories = new SvelteMap<string, RepositoryEdit>();
  const repositoryEdit = $derived(repositories.get(project?.id));
  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (store.busy || store.stale || project.run) return;
    const id = project.id;
    const value = repositoryEdit?.value ?? project.repository;
    const repository = value.trim();
    const invalid =
      !/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/i.test(repository) || /\/\.{1,2}$/.test(repository);
    let message = 'Enter a GitHub repository as owner/name.';
    if (!invalid) {
      repositories.set(id, { open: true, value });
      const saved = await store.act('repository', () =>
        api.projectSaved({ project: id, repository }),
      );
      // A reply must not replace text typed while the save was pending.
      const latest = repositories.get(id);
      if (latest?.value !== undefined && latest.value !== value) return;
      if (saved) {
        repositories.set(id, {
          open: latest?.open ?? true,
          value: store.stale ? repository : undefined,
        });
        return;
      }
      message = store.failure?.message ?? message;
    }
    repositories.set(id, { open: true, value, error: message });
    await tick();
    if (project?.id === id && !configuring) document.getElementById('repo')?.focus();
  }
</script>

{#snippet mergeResult()}
  {#if merged}
    <p role="status" id="merge-result">
      Squash merged PR #{merged.number} into <code>release/next</code> ·
      <code>{merged.sha.slice(0, 8)}</code>
    </p>
  {/if}
{/snippet}

{#snippet savedReview(r: Review, pr: Pull, progress: string)}
  {@const earlier = outdated(r, pr)}
  {@const details = histories.get(r.id)}
  {@const scope = r.result.scope}
  <details
    class="review"
    open={expanded.has(r.id)}
    ontoggle={(event) => {
      if (event.currentTarget.open) {
        expanded.add(r.id);
        if (!details) void loadReview(r.id);
      } else expanded.delete(r.id);
    }}
  >
    <summary>
      <span class="summary">
        {#if r.result.publication === 'pending'}<span class="pana-badge pana-badge--warning">
            Awaiting publication
          </span>
        {:else if r.result.publication === 'private'}<span class="pana-badge pana-badge--info">
            Private
          </span>
        {:else if r.result.publication === 'unconfirmed' || r.result.publication === 'sending'}<span
            class="pana-badge pana-badge--warning"
          >
            Check GitHub
          </span>{/if}
        {#if r.result.warnings?.length}<span class="pana-badge pana-badge--warning">
            Step warnings · {r.result.warnings.length}
          </span>{/if}
        {#if r.result.status === 'ci' && r.result.policy?.ci === 'strict'}<strong>
            NOT PASS · Passing CI required
          </strong>{/if}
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
    {#if details?.loading && !details.data}
      <p role="status" aria-busy="true" aria-label="Loading review">Loading review…</p>
    {/if}
    {#if details?.data}
      {@const [latest, ...history] = details.data}
      {@const generated = latest.result.draft_body}
      {#if !earlier && r.result.publication === 'pending' && generated}
        {@const draft = comments.get(r.id)}
        {@const conflict = draft && draft.original !== generated}
        {@const locked = busy || details.loading || details.failed}
        {@const action = actionFor(r.number)}
        <form
          novalidate
          class="stack panel"
          onsubmit={(e) => {
            e.preventDefault();
            if (!locked && !conflict) void publish(r, true, draft?.text ?? generated);
          }}
        >
          <h3>Publish on {project.repository} #{r.number}</h3>
          <div class="pana-field setting-field">
            <div class="pana-field__labels">
              <label class="pana-field__label" for="ship-github-comment-{r.id}">
                GitHub comment
              </label>
            </div>
            <div class="pana-field__control">
              <div class="pana-text-area">
                <textarea
                  id="ship-github-comment-{r.id}"
                  class="pana-text-area__control"
                  rows="10"
                  name="body"
                  required
                  readonly={action === 'comment' || action === 'private'}
                  aria-invalid={draft?.error ? true : undefined}
                  aria-describedby={draft?.error
                    ? 'comment-error-' + r.id
                    : commentFailure(r.number)
                      ? 'action-error-' + r.number
                      : undefined}
                  value={draft?.text ?? generated}
                  oninput={(event) => {
                    clearCommentFailure(r.number);
                    const text = event.currentTarget.value;
                    if (text === generated) comments.delete(r.id);
                    else comments.set(r.id, { text, original: draft?.original ?? generated });
                  }}></textarea>
              </div>
            </div>
            {#if draft?.error}
              <div
                class="pana-field__status pana-field__status--error"
                role="alert"
                id="comment-error-{r.id}"
              >
                {draft.error}
              </div>
            {/if}
          </div>
          {#if conflict}
            <p role="alert">
              The generated comment changed. Compare it with your edits before publishing.
            </p>
            <details open>
              <summary>Updated comment</summary>
              <p class="assessment">{generated}</p>
            </details>
            <div class="row">
              <button
                type="button"
                class="pana-button pana-button--secondary"
                disabled={locked}
                onclick={() => {
                  clearCommentFailure(r.number);
                  comments.set(r.id, { text: draft.text, original: generated });
                }}
              >
                Keep my edits
              </button>
              <button
                type="button"
                class="pana-button pana-button--secondary"
                disabled={locked}
                onclick={() => {
                  clearCommentFailure(r.number);
                  comments.delete(r.id);
                }}
              >
                Use updated comment
              </button>
            </div>
          {/if}
          <p class="meta">
            Everyone with PR access can see this comment. Edits leave the original findings and
            verdict in Ship unchanged.
          </p>
          <div class="row">
            <button
              class="pana-button pana-button--primary"
              disabled={locked || !!conflict}
              aria-busy={action === 'comment'}
              type="submit"
            >
              {action === 'comment' ? 'Publishing…' : 'Publish comment'}
            </button><button
              type="button"
              class="pana-button pana-button--secondary"
              disabled={locked}
              aria-busy={action === 'private'}
              onclick={() => publish(r, false, '')}
            >
              {action === 'private' ? 'Keeping private…' : 'Keep private'}
            </button>
          </div>
        </form>
      {/if}
      {@render evidence(latest, r.result.comment_id, !earlier)}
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
    {/if}
    {#if details?.failed}
      <p role="alert">
        Could not load this review.{details.data ? ' Showing the previous details.' : ''}
      </p>
      <button
        type="button"
        class="pana-button pana-button--secondary"
        onclick={() => loadReview(r.id)}
      >
        Try again
      </button>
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
    ...(r.result.extra ?? []).map((pass, i) => ({ label: i + 1 + '. ' + pass.label, pass })),
  ]}
  {@const remaining = assessments.filter(({ pass }) => pass && !pass.findings.length)}
  <div class="evidence">
    {#each r.result.warnings ?? [] as warning, i (i)}<p role="status">
        Optional step failed · {warning}
      </p>{/each}
    {#if r.result.policy}
      <details>
        <summary>
          {r.result.workflow} · Blocks at {severityLabels[r.result.policy.severity]} or higher
        </summary>
        {#each r.result.snapshot ?? [] as item, i (i)}
          <div class="axis">
            <strong>{item.skill.name} · {item.required ? 'Required' : 'Optional'}</strong>
            <p class="meta">
              {item.provider} · {item.model} · {item.phase === 'chunk' ? 'Per chunk' : 'Once'}
            </p>
            <p>{item.skill.instructions}</p>
          </div>
        {/each}
        {#each r.result.executions ?? [] as execution, i (i)}
          <p class="meta">
            {execution.name}
            {execution.chunk ? execution.chunk.number + '/' + execution.chunk.total : ''} · {execution.status}
          </p>
        {/each}
      </details>
    {/if}
    {#if r.result.audit?.length}
      <details>
        <summary>Validation history · {r.result.audit.length}</summary>
        {#each r.result.audit as entry, i (i)}
          <div class="axis">
            <strong>
              {entry.validator} · {entry.action} · {entry.original.severity} → {entry.severity}
            </strong>
            <p>{entry.original.path} · {entry.original.evidence}</p>
            <p>{entry.reason}</p>
          </div>
        {/each}
      </details>
    {/if}
    {#if r.result.published_body}<details>
        <summary>Published wording</summary>
        <p style="white-space:pre-wrap">{r.result.published_body}</p>
      </details>{/if}
    {#if r.result.scope?.incomplete || r.result.status === 'partial'}
      <div class="pana-banner-frame">
        <div class="pana-banner pana-banner--neutral">
          <div class="pana-banner__icon-wrap" aria-hidden="true">
            <span class="pana-banner__icon"><Icon name="alert-02" /></span>
          </div>
          <div class="pana-banner__content">
            <div class="pana-banner__title">Manual review needed</div>
            <div class="pana-banner__description">
              {#if r.result.scope?.reviewed === 0 && r.result.status === 'partial'}
                Ship skipped AI review.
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
                  aria-busy={actionFor(r.number) === 'ci'}
                  onclick={() =>
                    store.act('ci', () => api.ciRefreshed({ review: r.id }), targetFor(r.number))}
                >
                  {actionFor(r.number) === 'ci' ? 'Checking CI…' : 'Recheck CI'}
                </button>
                <span class="meta">Updates Ship only · No AI calls</span>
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

<Confirm bind:this={confirmation} />
<main class="page">
  {#if configuring}
    <header class="row spread">
      <div>
        <h1 tabindex="-1" use:focusHeading>Settings</h1>
        <p class="meta">Ship · Review configuration</p>
      </div>
      <button
        type="button"
        class="pana-button pana-button--secondary"
        disabled={settingsView?.isBusy()}
        onclick={async () => {
          if (!settingsView || (await settingsView.discard())) closeSettings();
        }}
      >
        <Icon name="arrow-left-01" />Open PRs
      </button>
    </header>
  {/if}
  {#if config}
    <!-- Keep editor state in memory across history navigation. Only the active view renders. -->
    <Settings
      bind:this={settingsView}
      {api}
      active={configuring}
      projects={store.projects}
      initial={config}
      updated={(data) => (config = data)}
    />
  {/if}
  {#if configuring}
    {#if configError}
      <div role="alert">
        Could not load settings. <button
          class="pana-button pana-button--secondary"
          onclick={loadConfig}
        >
          Try again
        </button>
      </div>
    {:else if !config}
      <div class="stack" role="status" aria-busy="true" aria-label="Loading settings">
        Loading settings…
        {#each [1, 2, 3] as item (item)}
          <div
            class="pana-skeleton"
            aria-hidden="true"
            style="--pana-skeleton-height: 44px; --pana-skeleton-index: {item}"
          ></div>
        {/each}
      </div>
    {/if}
  {:else}
    <header class="row spread">
      <div>
        <h1>Open PRs{openCount === undefined ? '' : ' · ' + openCount}</h1>
        <p class="meta">Targeting <code>release/next</code></p>
      </div>
      <div class="row">
        <button
          class="pana-button pana-button--secondary"
          id="ship-settings"
          type="button"
          onclick={(e) => openSettings(e.currentTarget.id)}
        >
          <Icon name="settings-01" />Settings
        </button>
        <!-- Reserve the action's width so loading the queue cannot move Settings mid-click. -->
        <button
          class="pana-button pana-button--secondary"
          class:reserve-space={!project}
          type="button"
          disabled={!project || busy}
          aria-hidden={!project}
          aria-busy={syncing}
          aria-label={syncing ? 'Syncing Board…' : undefined}
          onclick={syncBoard}
        >
          <Icon name="refresh-01" />Sync Board
        </button>
      </div>
    </header>
    <Status
      message={syncCount !== undefined && !syncing
        ? 'Board synced · ' + syncCount + (syncCount === 1 ? ' project' : ' projects')
        : ''}
    />
    {#if configError}<p role="alert">
        Could not load configuration. <button
          class="pana-button pana-button--secondary"
          onclick={loadConfig}
        >
          Reload settings
        </button>
      </p>
    {:else if config && !config.settings.provider}
      <div class="panel stack">
        <h2>Choose a review provider</h2>
        <p>
          Your saved reviews are available. Select Pana AI or connect an API key to start a new
          review.
        </p>
        <div>
          <button
            id="ship-provider"
            class="pana-button pana-button--primary"
            type="button"
            onclick={(e) => openSettings(e.currentTarget.id)}
          >
            Configure provider
          </button>
        </div>
      </div>
    {/if}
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
                {#if store.stale && error}<p>{error}</p>{/if}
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
              aria-busy={syncing}
              onclick={syncBoard}
            >
              {syncing ? 'Syncing Board…' : 'Sync Board'}
            </button>
          </div>
        </div>
      {:else if project}
        {#if badLink}<p role="status">Ship could not find the PR in that link.</p>{/if}
        <div class="panel stack">
          <div class="toolbar">
            {#key JSON.stringify(options)}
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
                    aria-describedby="project-value"
                    title={project.repository || project.prefix}
                    use:projectSelector={{ options, value: project.id, choose }}
                  >
                    <span id="project-value">
                      {options.find((o) => o.value === project.id)?.label}
                    </span>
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
          {#key project.id}
            {@const id = project.id}
            <details
              bind:open={
                () => repositoryEdit?.open ?? !project.repository,
                (open) => repositories.set(id, { ...repositories.get(id), open })
              }
            >
              <summary class="settings">Repository settings</summary>
              <form class="stack" onsubmit={save} novalidate>
                <div class="pana-field">
                  <div class="pana-field__labels">
                    <label class="pana-field__label" for="repo">GitHub repository</label>
                  </div>
                  <div
                    class="pana-text-input"
                    class:pana-text-input--error={!!repositoryEdit?.error}
                  >
                    <input
                      class="pana-text-input__input"
                      id="repo"
                      aria-invalid={repositoryEdit?.error ? 'true' : undefined}
                      aria-describedby={repositoryEdit?.error ? 'repo-error' : undefined}
                      name="repo"
                      required
                      placeholder="owner/repository"
                      value={repositoryEdit?.value ?? project.repository}
                      oninput={(e) =>
                        repositories.set(id, { open: true, value: e.currentTarget.value })}
                    />
                  </div>
                  {#if repositoryEdit?.error}
                    <div
                      id="repo-error"
                      class="pana-field__status pana-field__status--error"
                      role="alert"
                    >
                      {repositoryEdit.error}
                    </div>
                  {/if}
                </div>
                <div class="row">
                  <button
                    class="pana-button pana-button--secondary"
                    type="submit"
                    disabled={store.busy || store.stale || !!project.run}
                    aria-busy={store.action === 'repository'}
                  >
                    {store.action === 'repository' ? 'Saving…' : 'Save settings'}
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
          {#if notOpen && !currentList?.data?.pulls.some((p) => p.number === notOpen)}
            <p role="status">
              PR #{notOpen} is not open on <code>release/next</code> in {project.repository}. Ask
              Pana for its saved review.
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
                Could not load open PRs. {currentList.data
                  ? 'Showing the previous list. '
                  : ''}Choose Refresh PRs to retry.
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
                      Review dialog. Check the workflow and publishing policy before starting.
                    </p>
                    <p>
                      Ask Paco requires a posted review with blocking findings. For Area-CDMX with
                      an ARE ticket and a standing rule in Pana, the button requests one Slack
                      message to @Paco in #internal-squad-are. For other projects, confirm the draft
                      in Pana.
                    </p>
                    <p>
                      Merge conflicts have a separate Slack draft. Confirm it in Pana even for
                      Area-CDMX. No review is required.
                    </p>
                  </details>
                  <div class="queue">
                    {#each data.pulls as pr (pr.number)}
                      {@const saved = reviews.find((r) => r.number === pr.number)}
                      {@const action = actionFor(pr.number)}
                      {@const progress =
                        project.run && project.active_pr === pr.number && project.phase
                          ? phaseLabel(project)
                          : ''}
                      {@const current = saved && !outdated(saved, pr) ? saved : undefined}
                      {@const direct = current && directPaco(project, current)}
                      {@const needsReview =
                        !current || !canRetry(current) || current.result.status === 'blocked'}
                      {@const changed = saved && !current}
                      {@const restriction = changed
                        ? previousReview(saved, pr, verdict(saved)[0])
                        : pacoRestriction(current)}
                      {@const showFixes = !pr.conflicts || !restriction || current?.paco}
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
                      {@const resultHere =
                        merged?.repository === project.repository && merged.target === pr.number}
                      <article
                        class="pull panel"
                        aria-describedby={resultHere ? 'merge-result' : undefined}
                        id={'pr-' + pr.number}
                        tabindex="-1"
                        aria-labelledby={'pr-title-' + pr.number}
                      >
                        <div class="identity">
                          {#if resultHere}{@render mergeResult()}{/if}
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
                            {#if pr.conflicts}
                              <span class="pana-badge pana-badge--red">Merge conflicts</span>
                            {:else if pr.conflicts === null}
                              <span>Conflict status unknown. Refresh PRs to check again.</span>
                            {/if}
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
                        {#if pr.conflicts}
                          <div class="request-note conflict-request">
                            <p id="conflict-{pr.number}" role="status">
                              {#if pr.conflict_confirmed}
                                Conflict request confirmed. Check Pana chat for delivery and refresh
                                PRs after the fix.
                              {:else if requestedConflictDrafts.has(pr.approval)}
                                Check Pana chat to confirm the Slack message. If no draft appears,
                                ask Pana for the conflict draft for PR #{pr.number}.
                              {:else}
                                Resolve conflicts with release/next before merging. Confirm the
                                separate Slack draft in Pana.
                              {/if}
                              {#if pacoWait && !pr.conflict_confirmed}{pacoWait}{/if}
                            </p>
                            {#if !pr.conflict_confirmed}
                              <button
                                type="button"
                                class="pana-button pana-button--primary pana-button--sm"
                                aria-label="Ask Paco to resolve conflicts on PR #{pr.number}"
                                aria-describedby="conflict-{pr.number}"
                                aria-disabled={!!pacoWait}
                                aria-busy={action === 'conflict'}
                                onclick={() => void draftConflict(pr)}
                              >
                                {action === 'conflict'
                                  ? 'Opening draft…'
                                  : 'Ask Paco to resolve conflicts'}
                              </button>
                            {/if}
                          </div>
                        {/if}
                        {#if !progress && showFixes}
                          <p
                            class="request-note"
                            id={noteId}
                            aria-live={current?.paco ? 'polite' : 'off'}
                          >
                            {#if disabledReason}
                              {disabledReason}
                              {#if current?.result.status === 'ci' && current.result.ci && !current.paco}
                                Open Review details to recheck CI without using AI credits.
                              {/if}
                            {:else if direct}
                              {pr.conflicts ? 'Ask Paco for fixes' : 'Ask Paco'} tells Pana to message
                              @Paco in #internal-squad-are without asking again.
                            {:else}
                              Choose {pr.conflicts ? 'Ask Paco for fixes' : 'Ask Paco'} to draft a request.
                              Confirm the Slack draft in Pana.
                            {/if}
                          </p>
                        {/if}
                        {#if store.failure && onProject(store.failure.target) === pr.number}
                          <p role="alert" id="action-error-{pr.number}" class="request-note">
                            {store.failure.message}
                          </p>
                        {/if}
                        <div
                          class="pull-actions"
                          role="group"
                          aria-label="Actions for PR #{pr.number}"
                        >
                          <button
                            class="pana-button pana-button--sm {needsReview && !pr.conflicts
                              ? 'pana-button--primary'
                              : 'pana-button--secondary'}"
                            type="button"
                            disabled={busy || currentList.loading || currentList.failed}
                            aria-describedby="review-info"
                            id="review-pr-{pr.number}"
                            aria-busy={action === 'review'}
                            aria-label="Review PR #{pr.number}"
                            onclick={(event) =>
                              ask(
                                {
                                  kind: 'review',
                                  pull: { ...pr },
                                  title: pr.title,
                                  retry:
                                    current &&
                                    canRetry(current) &&
                                    !store.stale &&
                                    !currentList.failed
                                      ? { id: current.id, head: current.head }
                                      : undefined,
                                  request: targetFor(pr.number),
                                },
                                event.currentTarget,
                              )}
                          >
                            {action === 'review' ? 'Starting…' : 'Review'}
                          </button>
                          {#if showFixes}
                            {#key hint}
                              <button
                                type="button"
                                class="pana-button pana-button--sm {disabledReason || pr.conflicts
                                  ? 'pana-button--secondary'
                                  : 'pana-button--primary'}"
                                aria-label="Ask Paco {pr.conflicts
                                  ? 'for fixes on'
                                  : 'about'} PR #{pr.number} via Slack"
                                aria-busy={action === 'paco'}
                                aria-disabled={!!disabledReason}
                                aria-describedby={progress ? undefined : noteId}
                                data-pana-tooltip={hint || undefined}
                                data-placement="above"
                                use:pana={['PanaTooltip', hint]}
                                onclick={() => {
                                  if (disabledReason || !current) return;
                                  void store.act(
                                    'paco',
                                    () =>
                                      direct
                                        ? api.pacoSendRequested({ review: current.id })
                                        : api.pacoRequestPrepared({ review: current.id }),
                                    targetFor(pr.number),
                                  );
                                }}
                              >
                                <Icon name="message-01" />{action === 'paco'
                                  ? 'Requesting…'
                                  : pr.conflicts
                                    ? 'Ask Paco for fixes'
                                    : 'Ask Paco'}
                              </button>
                            {/key}
                          {/if}
                          <button
                            type="button"
                            class="pana-button pana-button--ghost merge pana-button--sm"
                            aria-label="Merge PR #{pr.number}"
                            aria-busy={action === 'merge'}
                            disabled={busy ||
                              store.stale ||
                              currentList.loading ||
                              currentList.failed ||
                              !!currentList.mergeError ||
                              !!pr.conflicts ||
                              pr.draft}
                            onclick={(event) => askMerge(event.currentTarget, pr, saved)}
                          >
                            {action === 'merge' ? 'Merging…' : 'Merge'}
                          </button>
                        </div>
                      </article>
                    {/each}
                  </div>
                {:else}
                  <div class="pana-empty-state" role="status">
                    <div class="pana-empty-state__text">
                      {#if merged?.repository === project.repository}{@render mergeResult()}{/if}
                      <h3
                        class="pana-empty-state__title"
                        id="empty-prs"
                        tabindex="-1"
                        aria-describedby={merged?.repository === project.repository
                          ? 'merge-result'
                          : undefined}
                      >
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
  {/if}
</main>

<dialog
  bind:this={dialog}
  onclose={confirmAction}
  use:cycleDialogFocus
  class="pana-dialog"
  class:pana-dialog--alert={pending?.kind === 'merge'}
  id="review-confirm"
  data-purpose={pending?.kind === 'review' ? 'form' : undefined}
  role={pending?.kind === 'merge' ? 'alertdialog' : undefined}
  aria-labelledby="review-title"
  aria-describedby={pending?.kind === 'merge' ? 'review-description' : undefined}
  style="--pana-dialog-width:480px"
>
  <form method="dialog" class="pana-dialog__form">
    <div class="pana-dialog__header">
      <div class="pana-dialog__titles">
        <h2 class="pana-dialog__title" id="review-title">
          {labels.title} PR #{pending?.request.number}?
        </h2>
      </div>
    </div>
    <!-- A keyboard user needs to be able to scroll the terms even without a retry control. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class="pana-dialog__content"
      role="region"
      aria-label={pending?.kind === 'merge' ? 'Merge details' : 'Review details and estimated cost'}
      tabindex="0"
    >
      <div class="stack" id="review-description">
        {#if pending}
          <span>
            <strong>{pending.request.repository} #{pending.request.number}</strong> · {pending.title}
          </span>
        {/if}
        {#if pending?.kind === 'merge'}
          <span>
            This will combine all changes at <code>{pending.request.head.slice(0, 12)}</code> into
            one commit on <strong>release/next</strong> and close the PR.
          </span>
          <span>Review status · {pending.verdict}</span>
        {:else}
          {#if configError}
            <p role="alert">Could not load review settings.</p>
          {:else if !config || loadingConfig}
            <p role="status" aria-busy="true" aria-label="Loading settings">Loading settings…</p>
          {:else if !config.settings.provider}
            <p>Choose a default provider in Settings before reviewing this PR.</p>
          {:else if pending && config && plan}
            <span>
              {pending.pull.ticket || 'No ticket'} · {pending.pull.draft ? 'Draft · ' : ''}<code>
                {pending.pull.head.slice(0, 12)}
              </code>
              into release/next at <code>{pending.pull.base.slice(0, 12)}</code>
            </span>
            <label class="setting-field">
              Workflow for this review
              <select bind:value={choice}>
                {#each config.settings.workflows as w (w.id)}<option value={w.id}>
                    {w.name}
                  </option>{/each}
              </select>
            </label>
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
                      <span aria-hidden="true">{retrySelected ? 'On' : 'Off'} · </span>
                      Run a fresh review of <code>{pending.retry.head.slice(0, 12)}</code> even if nothing
                      changed.
                    </span>
                  </span>
                </label>
              </div>
              {#if retrySelected && retryUnavailable}
                <p role="alert">Ship can no longer verify this review. Cancel and refresh PRs.</p>
              {:else if retrySelected}
                <p>Ship keeps the previous review. Some files may still need manual review.</p>
              {/if}
            {/if}
            {#if plan.policy.posting === 'always'}
              <span>
                A new review posts a new comment. Anyone who can read the PR can see the verdict,
                findings, ticket assessment and CI results.
              </span>
            {:else if plan.policy.posting === 'ask'}<span>
                Preview and edit the comment before deciding whether to publish.
              </span>
            {:else}<span>The report stays private in Ship.</span>{/if}
            {#if !retrySelected}<span class="meta">
                If inputs are unchanged, Ship can reuse the report with no AI calls.
              </span>{/if}
            <span>
              Estimated AI calls · {estimate === undefined
                ? ''
                : estimate + ' total · '}{plan.estimate}
            </span>
            <span class="meta">Changes, source context and selected ticket details go to</span>
            {#each plan.targets as target (target)}<strong>{target}</strong>{/each}
            {#if plan.targets.includes('Pana AI')}<span class="meta">
                Pana AI needs a configured provider. Each step uses a Pana agent session with tools
                enabled.
              </span>{/if}
            {#if plan.workflow.steps.some((s) => s.enabled && s.previous)}<span>
                Earlier findings may be shared across providers.
              </span>{/if}
          {/if}
        {/if}
      </div>
    </div>
    <div class="pana-dialog__footer">
      <!-- svelte-ignore a11y_autofocus -->
      <button class="pana-button pana-button--secondary" value="cancel" autofocus>Cancel</button>
      {#if pending?.kind === 'review' && !plan}
        {#if configError}
          <button type="button" class="pana-button pana-button--primary" onclick={loadConfig}>
            Reload settings
          </button>
        {:else if config && !loadingConfig}
          <button class="pana-button pana-button--primary" value="settings">
            Configure provider
          </button>
        {/if}
      {:else}
        <button
          class="pana-button {pending?.kind === 'merge'
            ? 'pana-button--destructive'
            : 'pana-button--primary'}"
          value="confirm"
          disabled={!pending || busy || (retrySelected && retryUnavailable)}
        >
          {pending?.kind !== 'merge' && plan?.policy.posting !== 'always'
            ? retrySelected
              ? 'Retry review'
              : 'Start review'
            : labels.confirm}
        </button>
      {/if}
    </div>
  </form>
</dialog>
