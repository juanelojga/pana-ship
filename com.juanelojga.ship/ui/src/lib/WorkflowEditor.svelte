<script lang="ts">
  import FieldError from './FieldError.svelte';
  import { invalid, type FieldError as Issue } from './validation';
  import { type Provider, type Settings, type Step, type Workflow, providerName } from './settings';
  import PolicyFields from './PolicyFields.svelte';
  import Icon from './Icon.svelte';
  import StepModel from './StepModel.svelte';
  let {
    settings,
    issue,
    workflow,
    providers,
  }: { settings: Settings; issue?: Issue; workflow: Workflow; providers: Provider[] } = $props();
  const flags = [
    ['enabled', 'Enabled'],
    ['required', 'Required'],
    ['previous', 'Include previous findings'],
    ['validation', 'Validation step'],
  ] as const;
  function add(phase: Step['phase']) {
    const steps = workflow.steps;
    const next = steps.findIndex((s) => s.phase === 'once');
    steps.splice(phase === 'chunk' && next >= 0 ? next : steps.length, 0, {
      phase,
      skill: 'technical',
      previous: false,
      validation: false,
      enabled: true,
      required: true,
      provider: '',
      model: '',
    });
  }
  let drag = -1;
  function move(from: number, to: number) {
    const steps = workflow.steps;
    if (!steps[from] || !steps[to] || steps[from].phase !== steps[to].phase) return;
    const [step] = steps.splice(from, 1);
    steps.splice(to, 0, step);
  }
  function changePhase(i: number, phase: Step['phase']) {
    const [item] = workflow.steps.splice(i, 1);
    item.phase = phase;
    workflow.steps.push(item);
    workflow.steps.sort((a, b) => a.phase.localeCompare(b.phase));
  }
  function toggle(step: Step, key: (typeof flags)[number][0]) {
    step[key] = !step[key];
    if (step.validation) step.previous = true;
  }
</script>

<div class="pana-field setting-field">
  <div class="pana-field__labels">
    <label class="pana-field__label" for="ship-workflow-name">Workflow name</label>
  </div>
  <div class="pana-field__control">
    <div class="pana-text-input">
      <input
        id="ship-workflow-name"
        {...invalid(issue, 'ship-workflow-name')}
        class="pana-text-input__input"
        maxlength="80"
        bind:value={workflow.name}
      />
    </div>
    <FieldError error={issue} field="ship-workflow-name" />
  </div>
</div>
{#each ['chunk', 'once'] as phase (phase)}
  {@const timing = phase === 'once' ? 'once' : 'chunk'}
  <div class="row spread">
    <h3>{timing === 'chunk' ? 'Per chunk' : 'Once per review'}</h3>
    <button
      type="button"
      class="pana-button pana-button--secondary pana-button--sm"
      id={timing === 'chunk' ? 'ship-add-step' : undefined}
      {...invalid(issue, timing === 'chunk' ? 'ship-add-step' : '')}
      onclick={() => add(timing)}
    >
      + Add step
    </button>
  </div>
  {#if timing === 'chunk'}<FieldError error={issue} field="ship-add-step" />{/if}
  {#each workflow.steps as step, i (step)}
    {#if step.phase === timing}
      {@const skill = settings.skills.find((s) => s.id === step.skill)}
      {@const provider = providers.find((p) => p.id === (step.provider || settings.provider))}
      <details
        class="step"
        draggable="true"
        ondragstart={() => (drag = i)}
        ondragend={() => (drag = -1)}
        ondragover={(e) => e.preventDefault()}
        ondrop={(e) => {
          e.preventDefault();
          move(drag, i);
          drag = -1;
        }}
      >
        <summary>
          <span>{i + 1}. {skill?.name || 'Select a skill'}</span>
          <span class="meta">
            {step.enabled ? (step.required ? 'Required' : 'Optional') : 'Off'} · {provider
              ? provider.name + ' / ' + (step.model || provider.model)
              : 'Pana AI'}{step.validation ? ' · Validator' : ''}
          </span>
        </summary>
        <div class="stack">
          <label class="setting-field">
            Skill<select bind:value={step.skill}>
              {#each settings.skills as item (item.id)}<option value={item.id}>
                  {item.name}
                </option>{/each}
            </select>
          </label>
          <p class="meta">{skill?.instructions}</p>
          <div class="policy-fields">
            <label class="setting-field">
              Connection<select bind:value={step.provider} onchange={() => (step.model = '')}>
                <option value="">Global default</option><option value="pana">Pana AI</option>
                {#each providers as p (p.id)}<option value={p.id}>{providerName(p)}</option>{/each}
              </select>
            </label>
            {#if step.provider && provider}
              {#key step.provider}
                <StepModel {issue} id="ship-step-{i}-model" {provider} bind:value={step.model} />
              {/key}
            {/if}
          </div>
          <div class="policy-fields">
            {#each flags as [key, label] (key)}
              {@const id = 'ship-step-' + i + '-' + key}
              <div class="pana-checkbox-input">
                <label class="pana-checkbox-input__row">
                  <input
                    type="checkbox"
                    {id}
                    {...invalid(issue, id)}
                    class="pana-checkbox"
                    checked={step[key]}
                    disabled={key === 'previous' && step.validation}
                    onchange={() => toggle(step, key)}
                  />
                  <span class="pana-checkbox-input__labels">
                    <span class="pana-checkbox-input__label">{label}</span>
                  </span>
                </label>
                <FieldError error={issue} field={id} />
              </div>
            {/each}
          </div>
          {#if step.previous}<p class="meta">
              This step can see earlier findings, including those from other providers. {step.validation
                ? 'It can revise findings with an explanation.'
                : ''}
            </p>{/if}
          <div class="row">
            <button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              disabled={workflow.steps[i - 1]?.phase !== timing}
              onclick={() => move(i, i - 1)}
            >
              Move up
            </button>
            <button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              disabled={workflow.steps[i + 1]?.phase !== timing}
              onclick={() => move(i, i + 1)}
            >
              Move down
            </button>
            <button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              onclick={() => changePhase(i, timing === 'chunk' ? 'once' : 'chunk')}
            >
              {timing === 'chunk' ? 'Run once' : 'Run per chunk'}
            </button>
            <button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              onclick={() => workflow.steps.splice(i, 1)}
            >
              <Icon name="delete-02" />Remove
            </button>
          </div>
        </div>
      </details>
    {/if}
  {/each}
  {#if !workflow.steps.some((s) => s.phase === timing)}<p class="meta">
      {timing === 'once'
        ? 'Add a final review or validate earlier findings.'
        : 'Add a step for each chunk of changes.'}
    </p>{/if}
{/each}
<p class="meta">
  Drag steps within a phase or use Move up and Move down. Optional failures produce warnings. All
  active findings count.
</p>
<div class="row spread">
  <h3>Workflow overrides</h3>
  <button
    type="button"
    class="pana-button pana-button--secondary pana-button--sm"
    onclick={() => (workflow.overrides = {})}
  >
    Use global defaults
  </button>
</div>
<PolicyFields {issue} values={workflow.overrides} defaults={settings.defaults} />
