<script lang="ts">
  import { HandlerError, type Api } from './api';
  import type { Provider } from './settings';
  import Confirm from './Confirm.svelte';
  let confirmation: Confirm;
  let {
    api,
    revision,
    providers,
    changed,
  }: {
    api: Api;
    revision: number;
    providers: Provider[];
    changed: (message: string) => Promise<void>;
  } = $props();
  const presets = [
    { name: 'OpenAI', base: 'https://api.openai.com/v1', format: 'openai' },
    { name: 'Anthropic', base: 'https://api.anthropic.com/v1', format: 'anthropic' },
    { name: 'OpenAI-compatible', base: '', format: 'openai' },
    { name: 'Anthropic-compatible', base: '', format: 'anthropic' },
  ] as const;
  let edit = $state<Provider | null>(null);
  let preset = $state(0);
  let key = $state('');
  let models = $state<string[]>([]);
  let selected = $state<string[]>([]);
  let custom = $state('');
  const model = $derived(selected.length ? edit?.model : custom.trim());
  const needsAdd = $derived(selected.length > 0 && !!custom.trim());
  let busy = $state(false);
  let message = $state('');
  let failed = $state(false);
  function open(p?: Provider, index = 0) {
    preset = p
      ? presets.findIndex((t) => t.format === p.format && (t.base === p.base || !t.base))
      : index;
    const t = presets[preset];
    edit = p
      ? { id: p.id, name: p.name, format: p.format, base: p.base, model: p.model }
      : { id: '', name: t.base ? t.name : '', format: t.format, base: t.base, model: '' };
    resetModels(p);
    key = '';
    message = '';
    failed = false;
  }
  function resetModels(p?: Provider) {
    custom = '';
    models = p ? (p.models ?? [p.model]) : [];
    selectModels([...models]);
  }
  function selectModels(ids: string[]) {
    selected = ids;
    if (edit && !ids.includes(edit.model)) edit.model = ids[0] ?? '';
  }
  function addModel() {
    const id = custom.trim();
    if (!id) return;
    if (!models.includes(id)) models = [...models, id];
    if (!selected.includes(id)) selectModels([...selected, id]);
    custom = '';
  }
  function cancel() {
    key = '';
    edit = null;
    message = '';
    failed = false;
  }
  async function run(action: 'test' | 'save' | 'remove' | 'discover') {
    if (!edit || busy) return;
    const approved =
      action === 'remove'
        ? await confirmation.ask(
            'Remove ' + edit.name + '?',
            'The saved key for ' + edit.base + ' will be deleted.',
            'Remove',
            true,
          )
        : await confirmation.ask(
            'Connect to ' + edit.base + '?',
            action === 'discover'
              ? 'Ship sends your API key to this endpoint to list models.'
              : 'Ship sends your API key and a sample request to ' +
                  model +
                  '. This may use credits.' +
                  (selected.length > 1 ? ' Only the default model is tested.' : '') +
                  (action === 'save' ? ' Ship saves the connection after verification.' : ''),
            action === 'discover' ? 'Find models' : action === 'test' ? 'Test' : 'Verify and save',
          );
    if (!approved) return;
    failed = false;
    busy = true;
    message = '';
    try {
      if (action === 'remove') {
        await api.providerRemoved({ provider: edit.id, revision });
      } else {
        const result = await api.providerSaved({
          revision,
          provider: JSON.stringify({
            ...edit,
            model: action === 'discover' ? '' : model,
            models: action === 'save' ? selected : undefined,
          }),
          key,
          test: action !== 'save',
        });
        if (action === 'discover') {
          const found = result.models ?? [];
          models = [...new Set([...selected, ...found])];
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
      failed = true;
      message =
        e instanceof HandlerError
          ? e.message
          : 'Could not reach the service. Check the connection and try again.';
    } finally {
      busy = false;
    }
  }
</script>

<Confirm bind:this={confirmation} />

<div class="stack">
  <div class="row spread">
    <h2>Models &amp; providers</h2>
    {#if !edit}<button
        type="button"
        class="pana-button pana-button--primary"
        onclick={() => open()}
      >
        Add connection
      </button>{/if}
  </div>
  {#if edit}
    <fieldset class="panel stack" disabled={busy} aria-label="Connection details" aria-busy={busy}>
      <h3>{edit.id ? 'Edit connection' : 'New connection'}</h3>
      <label class="setting-field">
        API format
        <select
          value={preset}
          onchange={(e) => {
            const i = Number(e.currentTarget.value);
            if (edit?.id) {
              preset = i;
              edit.format = presets[i].format;
              edit.base = presets[i].base;
              key = '';
              resetModels();
            } else open(undefined, i);
          }}
        >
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
              bind:value={edit.name}
            />
          </div>
        </div>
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
              placeholder="https://api.example.com/v1"
              readonly={!!presets[preset].base}
              bind:value={edit.base}
              oninput={() => {
                key = '';
                resetModels();
              }}
            />
          </div>
        </div>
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
              placeholder={edit.id
                ? 'Leave blank to reuse at the same endpoint'
                : 'Paste a key for this endpoint'}
              bind:value={key}
            />
          </div>
        </div>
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
                class="pana-text-input__input"
                maxlength="180"
                placeholder="Enter a model ID"
                bind:value={custom}
              />
            </div>
          </div>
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
            onclick={() => run('discover')}
          >
            Find models
          </button>
        </div>
      </div>
      {#if models.length}
        <div class="pana-field pana-checkbox-list">
          <span class="pana-field__label" id="ship-models-label">
            Available models · {selected.length} of {models.length} selected
          </span>
          <div class="model-list">
            <ul class="pana-checkbox-list__items" role="group" aria-labelledby="ship-models-label">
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
                    </span>
                  </label>
                </li>
              {/each}
            </ul>
          </div>
        </div>
        {#if selected.length}
          <label class="setting-field">
            Default model<select bind:value={edit.model}>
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
      {#if failed}<p role="alert">{message}</p>{:else if message || busy}<p role="status">
          {busy ? 'Checking connection…' : message}
        </p>{/if}
      <div class="row connection-actions">
        <button
          type="button"
          class="pana-button pana-button--primary"
          disabled={!model || needsAdd}
          onclick={() => run('save')}
        >
          Verify and save
        </button>
        <button
          type="button"
          class="pana-button pana-button--secondary"
          disabled={!model || needsAdd}
          onclick={() => run('test')}
        >
          Test
        </button>
        <button type="button" class="pana-button pana-button--secondary" onclick={cancel}>
          Cancel
        </button>
        {#if edit.id}<button
            type="button"
            class="pana-button pana-button--destructive"
            onclick={() => run('remove')}
          >
            Remove
          </button>{/if}
      </div>
    </fieldset>
  {:else}
    <section class="pana-group" aria-labelledby="saved-models">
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
