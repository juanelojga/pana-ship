<script lang="ts">
  import FieldError from './FieldError.svelte';
  import { invalid, type FieldError as Issue } from './validation';
  import { untrack } from 'svelte';
  import type { Provider } from './settings';

  let {
    provider,
    value = $bindable(),
    id,
    issue,
  }: { provider: Provider; value: string; id: string; issue?: Issue } = $props();
  const models = $derived(provider.models ?? [provider.model]);
  let custom = $state(untrack(() => !!value && !models.includes(value)));
</script>

<div class="stack">
  <label class="setting-field">
    Model override
    <select
      value={custom ? 'custom' : value ? String(models.indexOf(value)) : ''}
      onchange={(event) => {
        const selection = event.currentTarget.value;
        custom = selection === 'custom';
        value = selection && !custom ? models[Number(selection)] : '';
      }}
    >
      <option value="">Connection default · {provider.model}</option>
      {#each models as model, index (model)}
        <option value={String(index)}>{model}</option>
      {/each}
      <option value="custom">Custom model ID</option>
    </select>
  </label>
  {#if custom}
    <div class="pana-field setting-field">
      <div class="pana-field__labels">
        <label class="pana-field__label" for={id}> Custom model ID </label>
      </div>
      <div class="pana-field__control">
        <div class="pana-text-input">
          <input
            {id}
            {...invalid(issue, id)}
            class="pana-text-input__input"
            maxlength="180"
            bind:value
            placeholder={provider.model}
          />
        </div>
        <FieldError error={issue} field={id} />
      </div>
    </div>
  {/if}
</div>
