<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { cycleDialogFocus } from './design';
  const id = $props.id();
  let dialog = $state<HTMLDialogElement>();
  let decision = $state<{
    title: string;
    description: string;
    action: string;
    destructive: boolean;
    resolve: (ok: boolean) => void;
  }>();
  onDestroy(() => decision?.resolve(false));
  export function ask(title: string, description: string, action: string, destructive = false) {
    if (decision) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      decision = { title, description, action, destructive, resolve };
      void tick().then(() => dialog?.showModal());
    });
  }
</script>

{#if decision}
  <dialog
    bind:this={dialog}
    use:cycleDialogFocus
    onclose={() => {
      decision?.resolve(dialog?.returnValue === 'confirm');
      decision = undefined;
    }}
    class="pana-dialog pana-dialog--alert"
    {id}
    role="alertdialog"
    aria-labelledby="{id}-title"
    aria-describedby="{id}-description"
    style="--pana-dialog-width:400px"
  >
    <form method="dialog" class="pana-dialog__form">
      <div class="pana-dialog__header">
        <div class="pana-dialog__titles">
          <h2 class="pana-dialog__title" id="{id}-title">{decision.title}</h2>
        </div>
      </div>
      <!-- Long addresses and model IDs must remain readable without a pointer. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class="pana-dialog__content confirmation-details"
        role="region"
        aria-labelledby="{id}-title"
        tabindex="0"
        id="{id}-description"
      >
        {decision.description}
      </div>
      <div class="pana-dialog__footer">
        <!-- svelte-ignore a11y_autofocus -->
        <button type="submit" class="pana-button pana-button--secondary" value="cancel" autofocus>
          Cancel
        </button>
        <button
          type="submit"
          class="pana-button {decision.destructive
            ? 'pana-button--destructive'
            : 'pana-button--primary'}"
          value="confirm"
        >
          {decision.action}
        </button>
      </div>
    </form>
  </dialog>
{/if}
