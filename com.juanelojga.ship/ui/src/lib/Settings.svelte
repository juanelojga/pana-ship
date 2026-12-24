<script lang="ts">
  import { tick, untrack } from 'svelte';
  import FieldError from './FieldError.svelte';
  import { invalid, settingsProblem } from './validation';
  import { HandlerError, type Api, type Project } from './api';
  import {
    type Configuration,
    type Workflow,
    type Skill,
    projectWorkflow,
    providerName,
  } from './settings';
  import Connections from './Connections.svelte';
  import PolicyFields from './PolicyFields.svelte';
  import WorkflowEditor from './WorkflowEditor.svelte';
  import Icon from './Icon.svelte';
  import Confirm from './Confirm.svelte';
  let confirmation = $state<Confirm>();
  let connections: Connections;
  let editingConnection = $state(false);
  function focusHeading(node: HTMLElement) {
    node.focus();
  }
  let saveRow = $state<HTMLElement>();
  function keepFocusVisible(event: FocusEvent) {
    const field = event.target;
    if (!(field instanceof HTMLElement) || !saveRow || saveRow.contains(field)) return;
    // Let the browser scroll first, then account for the actual (possibly wrapped) bar.
    requestAnimationFrame(() => {
      if (field !== document.activeElement || !saveRow) return;
      const { top, bottom } = field.getBoundingClientRect();
      const limit = Math.min(window.innerHeight, saveRow.getBoundingClientRect().top);
      if (top < 4 || bottom > limit - 4) field.scrollIntoView?.({ block: 'center' });
    });
  }
  let {
    api,
    initial,
    active,
    projects,
    close,
    updated,
  }: {
    api: Api;
    initial: Configuration;
    active: boolean;
    projects: Project[];
    close: () => void;
    updated: (config: Configuration) => void;
  } = $props();
  const tabs = ['Defaults', 'Models', 'Skills', 'Workflows', 'Projects'] as const;
  let tab = $state<(typeof tabs)[number]>('Defaults');
  function clone<T>(data: T): T {
    return JSON.parse(JSON.stringify(data));
  }
  // svelte-ignore state_referenced_locally
  let current = $state(clone(initial));
  let draft = $state(untrack(() => clone(current.settings)));
  let skillId = $state(untrack(() => draft.skills[0].id));
  let workflowId = $state(untrack(() => draft.workflow));
  let skill = $derived(draft.skills.find((s) => s.id === skillId) ?? draft.skills[0]);
  let workflow = $derived(draft.workflows.find((w) => w.id === workflowId) ?? draft.workflows[0]);
  let original = $derived(current.factory.skills.find((s) => s.id === skill.id));
  let uses = $derived(draft.workflows.filter((w) => w.steps.some((s) => s.skill === skill.id)));
  let impacted = $derived(
    projects.filter((p) => uses.some((w) => w.id === projectWorkflow(draft, p.id))),
  );
  let dirty = $derived(JSON.stringify(draft) !== JSON.stringify(current.settings));
  let attempted = $state(false);
  const problem = $derived(attempted ? settingsProblem(draft) : undefined);
  const issue = $derived(
    problem?.section === tab &&
      (!problem.record || problem.record === (tab === 'Skills' ? skillId : workflowId))
      ? problem
      : undefined,
  );
  async function revealProblem() {
    if (!problem) return;
    tab = problem.section;
    if (problem.record) {
      if (tab === 'Skills') skillId = problem.record;
      else workflowId = problem.record;
    }
    await tick();
    const control = document.getElementById(problem.field);
    const step = control?.closest('details');
    if (step) step.open = true;
    control?.focus();
    control?.scrollIntoView?.({ block: 'center' });
  }
  let connectionBusy = $state(false);
  let saving = $state(false);
  let reloading = $state(false);
  let message = $state('');
  let error = $state('');
  let pendingReload = $state('');
  const busy = $derived(saving || connectionBusy || reloading);
  const changedElsewhere = $derived(initial.revision > current.revision);

  export function updating() {
    return busy || !!pendingReload;
  }

  function replace(data: Configuration) {
    attempted = false;
    current = clone(data);
    draft = clone(current.settings);
    if (!draft.skills.some((s) => s.id === skillId)) skillId = draft.skills[0].id;
    if (!draft.workflows.some((w) => w.id === workflowId)) workflowId = draft.workflow;
    error = '';
    pendingReload = '';
  }
  $effect(() => {
    if (changedElsewhere && !updating() && !dirty && !editingConnection) {
      untrack(() => replace(initial));
    }
  });

  // A confirmed write must never be retried just because the following read failed.
  async function reload(text: string, afterWrite = true) {
    if (reloading) return;
    reloading = true;
    message = error = '';
    try {
      const next = await api.configuration();
      if (afterWrite && next.revision <= current.revision) {
        pendingReload = text;
        return;
      }
      if (!afterWrite) connections.cancel();
      replace(next);
      updated(next);
      message = text;
    } catch {
      if (afterWrite) pendingReload = text;
      else error = 'Could not reload settings. Your edits are still here.';
    } finally {
      reloading = false;
    }
  }
  async function discardAndReload() {
    if (busy || pendingReload) return;
    if (
      await confirmation?.ask(
        'Reload settings?',
        'Any unsaved edits will be lost.',
        'Discard and reload',
        true,
      )
    )
      await reload('Settings reloaded.', false);
  }
  async function save() {
    if (updating()) return;
    message = error = '';
    attempted = true;
    if (problem) return revealProblem();
    saving = true;
    try {
      const settings = clone(draft);
      for (const policy of [settings.defaults, ...settings.workflows.map((w) => w.overrides)]) {
        if (policy.exclusions)
          policy.exclusions = policy.exclusions.map((s) => s.trim()).filter(Boolean);
      }
      await api.settingsSaved({ revision: current.revision, settings: JSON.stringify(settings) });
      await reload('Settings saved.');
    } catch (e) {
      error =
        e instanceof HandlerError
          ? e.message
          : 'Could not confirm the save. Check the connection and reload settings to check the result.';
    } finally {
      saving = false;
    }
  }
  function select(section: (typeof tabs)[number]) {
    tab = section;
    message = '';
  }
  function addSkill(source?: Skill) {
    skillId = crypto.randomUUID();
    draft.skills.push({
      id: skillId,
      name: source ? source.name + ' copy' : 'New skill',
      instructions: source?.instructions ?? '',
      ticket: source?.ticket ?? false,
    });
  }
  function addWorkflow(source?: Workflow) {
    workflowId = crypto.randomUUID();
    draft.workflows.push({
      ...clone(source ?? current.factory.workflows[0]),
      id: workflowId,
      name: source ? source.name + ' copy' : 'New workflow',
    });
  }
  async function discard(leave = false) {
    if (
      (dirty || editingConnection) &&
      !(await confirmation?.ask(
        'Discard unsaved settings?',
        'You will lose changes in all settings sections.',
        'Discard',
        true,
      ))
    )
      return;
    connections.cancel();
    replace(initial);
    message = error = '';
    if (leave) close();
  }
  async function reset() {
    if (
      !(await confirmation?.ask(
        'Reset configuration?',
        'Saving will remove custom skills, workflows and assignments and restore the default review policy.',
        'Reset',
        true,
      ))
    )
      return;
    draft = clone(current.factory);
    draft.provider = current.settings.provider;
    workflowId = draft.workflow;
    skillId = draft.skills[0].id;
  }
</script>

{#if active}
  <Confirm bind:this={confirmation} />

  <header class="row spread">
    <div>
      <h1 tabindex="-1" use:focusHeading>Settings</h1>
      <p class="meta">Ship · Review configuration</p>
    </div>
    <button
      type="button"
      class="pana-button pana-button--secondary"
      disabled={busy}
      onclick={() => (pendingReload ? close() : discard(true))}
    >
      <Icon name="arrow-left-01" />Open PRs
    </button>
  </header>
  <nav class="row settings-nav" aria-label="Settings sections">
    {#each tabs as section (section)}
      <button
        type="button"
        class="pana-button pana-button--sm {tab === section
          ? 'pana-button--primary'
          : 'pana-button--secondary'}"
        aria-pressed={tab === section}
        disabled={busy || !!pendingReload}
        onclick={() => select(section)}
      >
        {section}
      </button>
    {/each}
  </nav>
  {#if pendingReload}
    <div class="stack panel" role="alert">
      <p>{pendingReload} Ship could not reload settings. Reload to see the saved changes.</p>
      <button
        class="pana-button pana-button--primary"
        type="button"
        disabled={busy}
        aria-busy={reloading}
        onclick={() => reload(pendingReload)}
      >
        {reloading ? 'Reloading settings…' : 'Reload settings'}
      </button>
    </div>
  {:else if error || problem || changedElsewhere}
    <div role="alert" class="row">
      {#if problem}
        <span>{problem.section} · {problem.message}</span>
        <button type="button" class="pana-button pana-button--secondary" onclick={revealProblem}>
          Go to field
        </button>
      {:else}{error ||
          'Settings changed elsewhere. Your edits are still here. Reload before saving.'}{/if}
      <button
        type="button"
        class="pana-button pana-button--secondary"
        disabled={busy}
        onclick={() => discardAndReload()}
      >
        Discard and reload
      </button>
    </div>
  {:else if message && !dirty}<p role="status">{message}</p>
  {/if}
{/if}
<Connections
  bind:this={connections}
  bind:editing={editingConnection}
  bind:busy={connectionBusy}
  active={active && !pendingReload && tab === 'Models' && !dirty}
  {api}
  providers={current.providers}
  revision={current.revision}
  stale={changedElsewhere}
  changed={reload}
/>
{#if active && !pendingReload && (tab !== 'Models' || dirty)}
  <fieldset
    class="stack"
    disabled={busy}
    aria-label={tab}
    aria-busy={busy}
    onfocusin={keepFocusVisible}
  >
    {#if tab === 'Defaults'}
      <section class="panel stack">
        <h2>Review defaults</h2>
        {#if !draft.provider}<p role="status">
            Choose a provider before your next review. Connect an API key in Models or select Pana
            AI here.
          </p>{/if}
        <label class="setting-field">
          Default provider<select bind:value={draft.provider}>
            {#if !draft.provider}<option value="">Choose provider</option>{/if}
            <option value="pana">Pana AI</option>
            {#each current.providers as p (p.id)}<option value={p.id}>
                {providerName(p)}
              </option>{/each}
          </select>
        </label>
        <label class="setting-field">
          Default workflow<select bind:value={draft.workflow}>
            {#each draft.workflows as w (w.id)}<option value={w.id}>{w.name}</option>{/each}
          </select>
        </label>
        <p class="meta">
          All reviews require a Board ticket. Workflows can override these defaults.
        </p>
      </section>
      <section class="panel stack">
        <div class="row spread">
          <h2>Review policy</h2>
          <button
            type="button"
            class="pana-button pana-button--secondary pana-button--sm"
            onclick={() => (draft.defaults = clone(current.factory.defaults))}
          >
            Reset policy
          </button>
        </div>
        <PolicyFields {issue} values={draft.defaults} />
        <p class="meta">The blocking severity also determines which findings Ask Paco includes.</p>
      </section>
      <details class="panel">
        <summary>Restore defaults</summary>
        <div class="stack">
          <p>
            This resets policy, skills, workflows and project assignments when saved. Connections,
            default provider, repository mappings and review history stay intact.
          </p>
          <button type="button" class="pana-button pana-button--destructive" onclick={reset}>
            Reset configuration
          </button>
        </div>
      </details>
    {:else if tab === 'Models'}
      <p>Save or discard your changes before editing connections.</p>
    {:else if tab === 'Skills'}
      <div class="row spread">
        <h2>Skill library</h2>
        <button type="button" class="pana-button pana-button--secondary" onclick={() => addSkill()}>
          + New skill
        </button>
      </div>
      <section class="panel stack">
        <label class="setting-field">
          Skill<select bind:value={skillId}>
            {#each draft.skills as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
          </select>
        </label>
        <div class="row">
          <button
            type="button"
            class="pana-button pana-button--secondary pana-button--sm"
            onclick={() => addSkill(skill)}
          >
            Duplicate
          </button>
          {#if original}<button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              onclick={() => {
                if (original) Object.assign(skill, clone(original));
              }}
            >
              Restore built-in
            </button>
          {:else}<button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              disabled={uses.length > 0}
              onclick={() => {
                draft.skills = draft.skills.filter((s) => s.id !== skillId);
                skillId = draft.skills[0].id;
              }}
            >
              Remove skill
            </button>{/if}
        </div>
        <div class="pana-field setting-field">
          <div class="pana-field__labels">
            <label class="pana-field__label" for="ship-skill-name">Skill name</label>
          </div>
          <div class="pana-field__control">
            <div class="pana-text-input">
              <input
                id="ship-skill-name"
                {...invalid(issue, 'ship-skill-name')}
                class="pana-text-input__input"
                maxlength="80"
                bind:value={skill.name}
              />
            </div>
            <FieldError error={issue} field="ship-skill-name" />
          </div>
        </div>
        <div class="pana-field setting-field">
          <div class="pana-field__labels">
            <label class="pana-field__label" for="ship-review-instructions">
              Review instructions
            </label>
          </div>
          <div class="pana-field__control">
            <div class="pana-text-area">
              <textarea
                id="ship-review-instructions"
                {...invalid(issue, 'ship-review-instructions')}
                rows="7"
                maxlength="12000"
                class="pana-text-area__control"
                bind:value={skill.instructions}
                placeholder="Describe what to inspect and what evidence to report."></textarea>
            </div>
            <FieldError error={issue} field="ship-review-instructions" />
          </div>
        </div>
        <div class="pana-checkbox-input">
          <label class="pana-checkbox-input__row">
            <input type="checkbox" class="pana-checkbox" bind:checked={skill.ticket} /><span
              class="pana-checkbox-input__labels"
            >
              <span class="pana-checkbox-input__label">Include Board ticket content</span>
            </span>
          </label>
        </div>
        <p class="meta">Ship enforces the report format and privacy rules for every skill.</p>
        <strong>Used by {uses.map((w) => w.name).join(', ') || 'no workflows'}</strong>
        <p class="meta">
          Future reviews · {impacted.map((p) => p.prefix).join(', ') || 'No assigned projects'}.
          Duplicate the skill to make an independent copy.
        </p>
      </section>
    {:else if tab === 'Workflows'}
      <div class="row spread">
        <h2>Workflows</h2>
        <button
          type="button"
          class="pana-button pana-button--secondary"
          onclick={() => addWorkflow()}
        >
          + New workflow
        </button>
      </div>
      <div class="panel stack">
        <label class="setting-field">
          Saved workflow<select bind:value={workflowId}>
            {#each draft.workflows as w (w.id)}<option value={w.id}>{w.name}</option>{/each}
          </select>
        </label>
        <div class="row">
          <button
            type="button"
            class="pana-button pana-button--secondary pana-button--sm"
            onclick={() => addWorkflow(workflow)}
          >
            Duplicate
          </button>
          {#if workflow.id === 'standard'}<button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              onclick={() => Object.assign(workflow, clone(current.factory.workflows[0]))}
            >
              Restore Standard
            </button>
          {:else}<button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              disabled={workflow.id === draft.workflow ||
                Object.values(draft.projects).includes(workflow.id)}
              onclick={() => {
                draft.workflows = draft.workflows.filter((w) => w.id !== workflowId);
                workflowId = draft.workflow;
              }}
            >
              Remove workflow
            </button>{/if}
        </div>
        <WorkflowEditor {issue} settings={draft} {workflow} providers={current.providers} />
      </div>
    {:else}
      <h2>Project assignments</h2>
      {#each projects as p (p.id)}
        <div class="panel stack">
          <h3>{p.prefix}</h3>
          <p class="meta">{p.repository || 'Set a repository on Open PRs'}</p>
          <label class="setting-field">
            Workflow for {p.prefix}<select
              value={draft.projects[p.id] ?? ''}
              onchange={(e) => {
                const id = e.currentTarget.value;
                if (id) draft.projects[p.id] = id;
                else delete draft.projects[p.id];
              }}
            >
              <option value="">
                Global · {draft.workflows.find((w) => w.id === draft.workflow)?.name}
              </option>{#each draft.workflows as w (w.id)}<option value={w.id}>
                  {w.name}
                </option>{/each}
            </select>
          </label>
        </div>
      {:else}<p>Sync Board from Open PRs to assign a workflow.</p>{/each}
    {/if}
    {#if dirty}<div class="row save-row" bind:this={saveRow}>
        <button
          type="button"
          class="pana-button pana-button--primary"
          disabled={!dirty || !draft.provider}
          onclick={save}
        >
          {busy ? 'Saving…' : 'Save settings'}
        </button>
        <button type="button" class="pana-button pana-button--secondary" onclick={() => discard()}>
          Discard
        </button>
        {#if !draft.provider}<p>Choose a provider in Defaults first.</p>{/if}
      </div>{/if}
  </fieldset>
{/if}
