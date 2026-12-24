<script lang="ts">
  import type { Provider, Step } from './settings';

  let { provider, step }: { provider: Provider; step: Step } = $props();
  const id = $props.id();
  const models = $derived(provider.models ?? [provider.model]);
  let manual = $state(false);
  const custom = $derived(manual || (!!step.model && !models.includes(step.model)));
</script>

<div class="stack">
  <label class="setting-field">
    Model override
    <select
      value={custom ? 'custom' : step.model ? String(models.indexOf(step.model)) : ''}
      onchange={(event) => {
        const value = event.currentTarget.value;
        manual = value === 'custom';
        step.model = value && !manual ? models[Number(value)] : '';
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
            class="pana-text-input__input"
            maxlength="180"
            bind:value={step.model}
            placeholder={provider.model}
          />
        </div>
      </div>
    </div>
  {/if}
</div>
