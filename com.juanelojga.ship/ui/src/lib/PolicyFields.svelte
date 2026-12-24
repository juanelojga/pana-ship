<script lang="ts">
  import FieldError from './FieldError.svelte';
  import { invalid, type FieldError as Issue } from './validation';
  import { severityLabels, postingLabels, ciLabels, type Policy } from './settings';
  let { values, defaults, issue }: { values: Partial<Policy>; defaults?: Policy; issue?: Issue } =
    $props();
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
  <div class="pana-field setting-field">
    <div class="pana-field__labels">
      <label class="pana-field__label" for="ship-review-language">Review language</label>
    </div>
    <div class="pana-field__control">
      <div class="pana-text-input">
        <input
          id="ship-review-language"
          {...invalid(issue, 'ship-review-language')}
          class="pana-text-input__input"
          maxlength="80"
          placeholder={defaults ? 'Global · ' + defaults.language : 'Auto, English, Español…'}
          value={values.language ?? ''}
          oninput={(e) => update('language', e.currentTarget.value)}
        />
      </div>
      <FieldError error={issue} field="ship-review-language" />
    </div>
  </div>
</div>
{#if defaults}
  <div class="pana-checkbox-input">
    <label class="pana-checkbox-input__row">
      <input
        type="checkbox"
        class="pana-checkbox"
        checked={!!values.exclusions}
        onchange={(e) => {
          if (e.currentTarget.checked) values.exclusions = [...defaults.exclusions];
          else delete values.exclusions;
        }}
      />
      <span class="pana-checkbox-input__labels">
        <span class="pana-checkbox-input__label">Override global file exclusions</span>
      </span>
    </label>
  </div>
{/if}
{#if values.exclusions}
  <div class="pana-field setting-field">
    <div class="pana-field__labels">
      <label class="pana-field__label" for="ship-additional-file-exclusions">
        Additional file exclusions
      </label>
    </div>
    <div class="pana-field__control">
      <div class="pana-text-area">
        <textarea
          id="ship-additional-file-exclusions"
          {...invalid(issue, 'ship-additional-file-exclusions')}
          class="pana-text-area__control"
          rows="3"
          placeholder="generated/*"
          value={values.exclusions.join('\n')}
          oninput={(e) =>
            (values.exclusions = e.currentTarget.value ? e.currentTarget.value.split('\n') : [])}
        ></textarea>
      </div>
      <FieldError error={issue} field="ship-additional-file-exclusions" />
    </div>
  </div>
  <p class="meta">
    One case-sensitive path pattern per line. * matches across folders. Sensitive files stay
    protected.
  </p>
{:else}
  <p class="meta">Global exclusions · {defaults?.exclusions.join(', ') || 'None'}</p>
{/if}
