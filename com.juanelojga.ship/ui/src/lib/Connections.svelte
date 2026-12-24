<script lang="ts">
  import { tick } from 'svelte';
  import Status from './Status.svelte';
  import FieldError from './FieldError.svelte';
  import { invalid, type FieldError as Issue } from './validation';
  import { canReuseKey, connectionProblem, modelProblem, providerError } from './connection';
  import { HandlerError, type Api } from './api';
  import type { Provider } from './settings';
  import Confirm from './Confirm.svelte';
  let confirmation = $state<Confirm>();
  let {
    api,
    active,
    editing = $bindable(false),
    requesting = $bindable(false),
    reloading,
    revision,
    stale,
    providers,
    changed,
  }: {
    api: Api;
    active: boolean;
    editing: boolean;
    requesting: boolean;
    reloading: boolean;
    revision: number;
    stale: boolean;
    providers: Provider[];
    changed: (message: string) => Promise<void>;
  } = $props();
  const busy = $derived(requesting || reloading);
  const presets = [
    { name: 'OpenAI', base: 'https://api.openai.com/v1', format: 'openai' },
    { name: 'Anthropic', base: 'https://api.anthropic.com/v1', format: 'anthropic' },
    { name: 'OpenAI-compatible', base: '', format: 'openai' },
    { name: 'Anthropic-compatible', base: '', format: 'anthropic' },
  ] as const;
  let edit = $state<Provider | null>(null);
  let preset = $state(0);
  let key = $state('');
  // Keep saved and manually added IDs separate from account-specific results.
  let manual = $state<string[]>([]);
  let models = $state<string[]>([]);
  let selected = $state<string[]>([]);
  let custom = $state('');
  const model = $derived(selected.length ? (edit?.model ?? '') : custom.trim());
  const needsAdd = $derived(selected.length > 0 && !!custom.trim());
  const saved = $derived(providers.find((p) => p.id === edit?.id));
  const reusable = $derived(edit && canReuseKey(edit, saved));
  let message = $state('');
  let failed = $state(false);
  let issue = $state<Issue>();
  let original = '';
  let keyEdit: 'typing' | { erasing: string } | undefined;
  const sensitiveModel = $derived(
    key.trim() ? models.find((id) => id.includes(key.trim())) : undefined,
  );
  const progress = {
    test: 'Testing model…',
    discover: 'Finding models…',
    save: 'Verifying and saving…',
    remove: 'Removing connection…',
  };
  let pending = $state<keyof typeof progress>();

  function changeFormat(index: number) {
    if (!edit) return;
    clearCopiesOfKey();
    const next = presets[index];
    if (!edit.id && (!edit.name || edit.name === presets[preset].name))
      edit.name = next.base ? next.name : '';
    preset = index;
    edit.format = next.format;
    edit.base = next.base;
    key = '';
    resetDiscovery();
  }
  function clearFeedback() {
    keyEdit = undefined;
    message = '';
    failed = false;
    issue = undefined;
  }
  // Remove any copies of the previous credential before changing accounts.
  function clearCopiesOfKey(secret = key.trim(), correcting = false) {
    if (secret && edit) {
      // When correcting a word in progress, "de" in "demo" is not a copy.
      const word = correcting && /^[a-z0-9]+$/i.test(secret);
      const copied = (value: string) =>
        word ? value.split(/[^a-z0-9]+/i).includes(secret) : value.includes(secret);
      if (copied(edit.name)) edit.name = '';
      if (!presets[preset].base && copied(edit.base)) edit.base = '';
      if (copied(custom)) custom = '';
      if (models.some(copied)) {
        manual = manual.filter((id) => !copied(id));
        models = models.filter((id) => !copied(id));
        selectModels(selected.filter((id) => !copied(id)));
      }
    }
  }
  function finishKeyEdit() {
    if (typeof keyEdit === 'object') clearCopiesOfKey(keyEdit.erasing);
    keyEdit = undefined;
  }
  function changeKey(value: string, inputType: string) {
    const typing =
      inputType === 'insertText' && value.length === key.length + 1 && value.startsWith(key);
    const deleting = inputType.startsWith('delete');
    // Defer a correction until typing resumes, the key is erased or replaced,
    // or the field loses focus. Never compare intermediate deletion fragments.
    const erasing = typeof keyEdit === 'object' ? keyEdit.erasing : undefined;
    const prior = erasing ?? key.trim();
    const continuing = !!keyEdit && deleting && !!value;
    if (!continuing && !(keyEdit === 'typing' && typing))
      clearCopiesOfKey(
        prior,
        (erasing !== undefined && typing) || (keyEdit === 'typing' && deleting),
      );
    key = value;
    resetDiscovery();
    if (deleting && value) keyEdit = { erasing: continuing ? prior : '' };
    else if (typing) keyEdit = 'typing';
  }
  async function showIssue(problem: Issue) {
    clearCopiesOfKey();
    clearFeedback();
    issue = problem;
    await tick();
    const field = document.getElementById(problem.field);
    field?.focus();
    field?.scrollIntoView?.({ block: 'center' });
  }
  function open(p?: Provider) {
    if (busy) return;
    editing = true;
    preset = p
      ? presets.findIndex((t) => t.format === p.format && (t.base === p.base || !t.base))
      : 0;
    const t = presets[preset];
    edit = p
      ? { id: p.id, name: p.name, format: p.format, base: p.base, model: p.model }
      : { id: '', name: t.base ? t.name : '', format: t.format, base: t.base, model: '' };
    resetModels(p);
    original = JSON.stringify([edit, selected]);
    key = '';
  }
  function resetModels(p?: Provider) {
    custom = '';
    manual = p ? [...(p.models ?? [p.model])] : [];
    models = [...manual];
    selectModels([...models]);
  }
  function resetDiscovery() {
    models = [...manual];
    selectModels(selected.filter((id) => manual.includes(id)));
  }
  function selectModels(ids: string[]) {
    clearFeedback();
    selected = ids;
    if (edit && !ids.includes(edit.model)) edit.model = ids[0] ?? '';
  }
  function addModel() {
    const id = custom.trim();
    const problem = modelProblem(id, key);
    if (problem) return showIssue(problem);
    clearFeedback();
    if (!manual.includes(id)) manual = [...manual, id];
    if (!models.includes(id)) models = [...models, id];
    if (!selected.includes(id)) selectModels([...selected, id]);
    custom = '';
  }
  export function cancel() {
    editing = false;
    original = '';
    key = '';
    resetModels();
    edit = null;
  }
  async function cancelEditing() {
    if (!edit || busy) return;
    if (key || custom || JSON.stringify([edit, selected]) !== original) {
      if (
        !(await confirmation?.ask(
          'Discard connection edits?',
          'Ship will clear the unsaved name, key and model choices. Saved connections stay unchanged.',
          'Discard',
          true,
        ))
      )
        return;
    }
    cancel();
  }
  async function run(action: keyof typeof progress) {
    if (!edit || busy || stale) return;
    const version = revision;
    const target = saved;
    if (action === 'remove' && !target) {
      failed = true;
      message = 'This connection has changed. Reload settings and check the saved connection.';
      return;
    }
    const input = { ...edit, model, models: [...selected] };
    if (action !== 'remove') {
      const problem =
        (sensitiveModel && modelProblem(sensitiveModel, key)) ||
        connectionProblem(input, providers, key, action === 'discover') ||
        (custom.trim() ? modelProblem(custom.trim(), key) : undefined);
      if (problem) return showIssue(problem);
    }
    const secret = key;
    const approved =
      action === 'remove' && target
        ? await confirmation?.ask(
            target.name.length <= 24 ? 'Remove ' + target.name + '?' : 'Remove connection?',
            'The saved key for ' +
              target.name +
              ' at ' +
              target.base +
              ' will be deleted. Any unsaved edits to this connection will be discarded.',
            'Remove',
            true,
          )
        : await confirmation?.ask(
            'Connect to provider?',
            'Ship sends your API key to ' +
              input.base +
              (action === 'discover'
                ? ' to list models.'
                : ' and sends a sample request to ' +
                  input.model +
                  '. This may use credits.' +
                  (selected.length > 1 ? ' Only the default model is tested.' : '') +
                  (action === 'save' ? ' Ship saves the connection after verification.' : '')),
            action === 'discover' ? 'Find models' : action === 'test' ? 'Test' : 'Verify and save',
          );
    if (!approved || busy || !active) return;
    if (
      !edit ||
      stale ||
      revision !== version ||
      saved !== target ||
      (target && target.id !== edit.id)
    ) {
      failed = true;
      message = 'This connection has changed. Reload settings and check the saved connection.';
      return;
    }
    clearFeedback();
    pending = action;
    requesting = true;
    try {
      if (action === 'remove' && target) {
        await api.providerRemoved({ provider: target.id, revision: version });
      } else {
        const result = await api.providerSaved({
          revision: version,
          provider: JSON.stringify({
            ...input,
            model: action === 'discover' ? '' : input.model,
            models: action === 'save' ? input.models : undefined,
          }),
          key: secret,
          test: action !== 'save',
        });
        if (action === 'discover') {
          const found = result.models ?? [];
          models = [...new Set([...manual, ...selected, ...found])];
          message = found.length ? '' : 'Enter a model ID manually.';
          return;
        }
        if (action === 'test') {
          message = 'Model returned valid JSON.';
          return;
        }
      }
      cancel();
      await changed(
        action === 'remove'
          ? 'Connection removed.'
          : 'Connection saved. Choose it in Defaults or in a workflow step.',
      );
    } catch (e) {
      const problem = e instanceof HandlerError && providerError(e.message);
      if (problem) {
        requesting = false;
        return showIssue(problem);
      }
      failed = true;
      message =
        e instanceof HandlerError && !(secret.trim() && e.message.includes(secret.trim()))
          ? e.message
          : 'Could not confirm the result. Check the connection and try again.';
    } finally {
      pending = undefined;
      requesting = false;
    }
  }
</script>

{#if active}
  <Confirm bind:this={confirmation} />

  <div class="stack">
    <div class="row spread">
      <h2>Models &amp; providers</h2>
      {#if !edit}<button
          type="button"
          class="pana-button pana-button--primary"
          disabled={busy}
          onclick={() => open()}
        >
          Add connection
        </button>{/if}
    </div>
    {#if edit}
      <fieldset
        class="panel stack"
        disabled={busy}
        aria-label="Connection details"
        aria-busy={busy}
      >
        <h3>{edit.id ? 'Edit connection' : 'New connection'}</h3>
        <label class="setting-field">
          API format
          <select value={preset} onchange={(e) => changeFormat(Number(e.currentTarget.value))}>
            {#each presets as p, i (p.name)}<option value={i}>{p.name}</option>{/each}
          </select>
        </label>
        <div class="pana-field setting-field">
          <div class="pana-field__labels">
            <label class="pana-field__label" for="ship-connection-name">Connection name</label>
          </div>
          <div class="pana-field__control">
            <div class="pana-text-input">
              <input
                id="ship-connection-name"
                class="pana-text-input__input"
                maxlength="80"
                required
                {...invalid(issue, 'ship-connection-name')}
                oninput={clearFeedback}
                bind:value={edit.name}
              />
            </div>
          </div>
          <FieldError error={issue} field="ship-connection-name" />
        </div>
        <div class="pana-field setting-field">
          <div class="pana-field__labels">
            <label class="pana-field__label" for="ship-https-base-url">HTTPS base URL</label>
          </div>
          <div class="pana-field__control">
            <div class="pana-text-input">
              <input
                id="ship-https-base-url"
                class="pana-text-input__input"
                type="url"
                required
                maxlength="512"
                {...invalid(issue, 'ship-https-base-url')}
                placeholder="https://api.example.com/v1"
                readonly={!!presets[preset].base}
                value={edit.base}
                oninput={(event) => {
                  if (!edit) return;
                  clearCopiesOfKey();
                  const url = event.currentTarget.value;
                  edit.base = key.trim() && url.includes(key.trim()) ? '' : url;
                  key = '';
                  resetDiscovery();
                }}
              />
            </div>
          </div>
          <FieldError error={issue} field="ship-https-base-url" />
        </div>
        <div class="pana-field setting-field">
          <div class="pana-field__labels">
            <label class="pana-field__label" for="ship-api-key">API key</label>
          </div>
          <div class="pana-field__control">
            <div class="pana-text-input">
              <input
                id="ship-api-key"
                class="pana-text-input__input"
                type="password"
                autocomplete="new-password"
                required={!reusable}
                placeholder={reusable
                  ? 'Leave blank to reuse at the same endpoint'
                  : 'Paste a key for this endpoint'}
                {...invalid(issue, 'ship-api-key')}
                value={key}
                oninput={(event) =>
                  changeKey(
                    event.currentTarget.value,
                    event instanceof InputEvent ? event.inputType : '',
                  )}
                onblur={finishKeyEdit}
              />
            </div>
          </div>
          <FieldError error={issue} field="ship-api-key" />
        </div>
        <p class="meta">
          Only use a trusted destination. Ship sends the key to this endpoint and never displays it
          again. A new URL requires a new key.
        </p>
        <div class="toolbar model-picker">
          <div class="pana-field picker setting-field">
            <div class="pana-field__labels">
              <label class="pana-field__label" for="ship-model-id">Model ID</label>
            </div>
            <div class="pana-field__control">
              <div class="pana-text-input">
                <input
                  id="ship-model-id"
                  aria-describedby={needsAdd ? 'ship-model-hint' : undefined}
                  {...invalid(issue, 'ship-model-id')}
                  oninput={clearFeedback}
                  class="pana-text-input__input"
                  maxlength="180"
                  placeholder="Enter a model ID"
                  bind:value={custom}
                />
              </div>
            </div>
            <FieldError error={issue} field="ship-model-id" />
          </div>
          <div class="row model-actions">
            <button
              type="button"
              class="pana-button pana-button--secondary"
              disabled={!custom.trim()}
              onclick={addModel}
            >
              Add model
            </button>
            <button
              type="button"
              class="pana-button pana-button--secondary"
              disabled={stale}
              aria-busy={pending === 'discover'}
              onclick={() => run('discover')}
            >
              {pending === 'discover' ? progress.discover : 'Find models'}
            </button>
          </div>
        </div>
        {#if models.length && !sensitiveModel}
          <div class="pana-field pana-checkbox-list">
            <span class="pana-field__label" id="ship-models-label">
              Available models · {selected.length} of {models.length} selected
            </span>
            <div class="model-list" role="group" aria-labelledby="ship-models-label">
              <ul class="pana-checkbox-list__items">
                <li class="pana-checkbox-list__item">
                  <label class="pana-checkbox-input__row">
                    <input
                      type="checkbox"
                      class="pana-checkbox"
                      checked={selected.length === models.length}
                      indeterminate={selected.length > 0 && selected.length < models.length}
                      onchange={(e) => selectModels(e.currentTarget.checked ? [...models] : [])}
                    />
                    <span class="pana-checkbox-input__labels">
                      <span class="pana-checkbox-input__label">Select all</span>
                      <span class="pana-checkbox-input__description" aria-hidden="true">
                        {selected.length === models.length
                          ? 'All selected'
                          : selected.length
                            ? 'Some selected'
                            : 'None selected'}
                      </span>
                    </span>
                  </label>
                </li>
                {#each models as id (id)}
                  <li class="pana-checkbox-list__item">
                    <label class="pana-checkbox-input__row">
                      <input
                        type="checkbox"
                        class="pana-checkbox"
                        checked={selected.includes(id)}
                        onchange={(e) =>
                          selectModels(
                            e.currentTarget.checked
                              ? [...selected, id]
                              : selected.filter((item) => item !== id),
                          )}
                      />
                      <span class="pana-checkbox-input__labels">
                        <span class="pana-checkbox-input__label">{id}</span>
                        <span class="pana-checkbox-input__description" aria-hidden="true">
                          {selected.includes(id) ? 'Selected' : 'Not selected'}
                        </span>
                      </span>
                    </label>
                  </li>
                {/each}
              </ul>
            </div>
          </div>
          {#if selected.length}
            <label class="setting-field">
              Default model<select bind:value={edit.model} onchange={clearFeedback}>
                {#each selected as id (id)}<option value={id}>{id}</option>{/each}
              </select>
            </label>
            <p class="meta">
              Each workflow step uses one model. You can choose another saved model in Workflows.
            </p>
          {/if}
        {/if}
        {#if needsAdd}<p id="ship-model-hint" role="status">
            Choose Add model or clear the Model ID field to continue.
          </p>{/if}
        <p class="meta">
          Testing and saving send a short sample request to the default model only. This may use
          credits. No PR data is sent.
        </p>
        {#if failed}<p role="alert">{message}</p>{/if}
        <Status message={failed ? '' : pending ? progress[pending] : message} />
        <div class="row connection-actions">
          <button
            type="button"
            class="pana-button pana-button--primary"
            disabled={busy || stale || needsAdd}
            aria-busy={pending === 'save'}
            onclick={() => run('save')}
          >
            {pending === 'save' ? progress.save : 'Verify and save'}
          </button>
          <button
            type="button"
            class="pana-button pana-button--secondary"
            disabled={busy || stale || needsAdd}
            aria-busy={pending === 'test'}
            onclick={() => run('test')}
          >
            {pending === 'test' ? progress.test : 'Test'}
          </button>
          <button type="button" class="pana-button pana-button--secondary" onclick={cancelEditing}>
            Cancel
          </button>
          {#if edit.id}<button
              type="button"
              class="pana-button pana-button--destructive"
              disabled={busy || stale}
              aria-busy={pending === 'remove'}
              onclick={() => run('remove')}
            >
              {pending === 'remove' ? progress.remove : 'Remove'}
            </button>{/if}
        </div>
      </fieldset>
    {:else}
      {#if busy}<p role="status">Reloading connections…</p>{/if}
      <section class="pana-group" aria-labelledby="saved-models" aria-busy={busy}>
        <h3 class="pana-group__label" id="saved-models">Available connections</h3>
        <div class="pana-group__card">
          <div class="pana-group__row">
            <div>
              <strong>Pana AI</strong>
              <p class="meta">
                Requires a provider in Pana. Ship waits up to 10 minutes for each reply. There is no
                automatic fallback.
              </p>
            </div>
            <span class="pana-group__value">Built-in</span>
          </div>
          {#each providers as p (p.id)}
            <div class="pana-group__row">
              <div>
                <strong>{p.name}</strong>
                <p class="meta">
                  {p.model}{#if p.models && p.models.length > 1}
                    + {p.models.length - 1} more{/if} · {p.available ? 'Key saved' : 'Key missing'}
                </p>
                <p class="meta">{p.base}</p>
              </div>
              <button
                type="button"
                class="pana-button pana-button--secondary pana-button--sm"
                disabled={busy}
                onclick={() => open(p)}
              >
                Edit
              </button>
            </div>
          {/each}
        </div>
      </section>
      <p class="meta">
        Connect OpenAI, Anthropic or a compatible service. Each workflow step can use a different
        connection.
      </p>
    {/if}
  </div>
{/if}
