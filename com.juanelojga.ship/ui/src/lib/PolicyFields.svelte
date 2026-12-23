<script lang="ts">
  import { severityLabels, postingLabels, ciLabels, type Policy } from './settings';
  let { values, defaults }: { values: Partial<Policy>; defaults?: Policy } = $props();
  const fields = [
    { key: 'severity', label: 'Blocking severity', options: severityLabels },
    { key: 'posting', label: 'GitHub comments', options: postingLabels },
    { key: 'ci', label: 'CI requirements', options: ciLabels },
  ] as const;
  function update(key: keyof Policy, value: string | string[]) {
    if (value === '') delete values[key];
    else Object.assign(values, { [key]: value });
  }
</script>

<div class="policy-fields">
  {#each fields as field (field.key)}
    {@const options = field.options as Record<string, string>}
    <label class="setting-field">
      {field.label}
      <select
        value={values[field.key] ?? ''}
        onchange={(e) => update(field.key, e.currentTarget.value)}
      >
        {#if defaults}<option value="">Global · {options[defaults[field.key]]}</option>{/if}
        {#each Object.entries(options) as [value, label] (value)}<option {value}>
            {label}
          </option>{/each}
      </select>
    </label>
  {/each}
  <label class="setting-field">
    Review language
    <span class="pana-text-input">
      <input
        class="pana-text-input__input"
        maxlength="80"
        placeholder={defaults ? 'Global · ' + defaults.language : 'Auto, English, Español…'}
        value={values.language ?? ''}
        oninput={(e) => update('language', e.currentTarget.value)}
      />
    </span>
  </label>
</div>
{#if defaults}
  <label class="pana-switch-field">
    <input
      type="checkbox"
      role="switch"
      class="pana-switch"
      checked={!!values.exclusions}
      onchange={(e) => {
        if (e.currentTarget.checked) values.exclusions = [...defaults.exclusions];
        else delete values.exclusions;
      }}
    />
    <span class="pana-switch-field__labels">
      <span class="pana-switch-field__label">Override global file exclusions</span>
    </span>
  </label>
{/if}
{#if values.exclusions}
  <label class="setting-field">
    Additional file exclusions
    <span class="pana-text-area">
      <textarea
        class="pana-text-area__control"
        rows="3"
        placeholder="generated/*"
        value={values.exclusions.join('\n')}
        onchange={(e) =>
          (values.exclusions = e.currentTarget.value
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean))}></textarea>
    </span>
  </label>
  <p class="meta">
    One case-sensitive path pattern per line. * matches across folders. Sensitive files stay
    protected.
  </p>
{:else}
  <p class="meta">Global exclusions · {defaults?.exclusions.join(', ') || 'None'}</p>
{/if}
