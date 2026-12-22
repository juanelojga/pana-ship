<script lang="ts">
  import { onMount } from 'svelte';
  import type { Api, Note } from './lib/api';
  import { NotesStore } from './lib/notes.svelte';
  import { pana, toast } from './lib/design';
  import Icon from './lib/Icon.svelte';

  let { api }: { api: Api } = $props();

  // The api never changes for the life of the page, so read it once.
  // svelte-ignore state_referenced_locally
  const store = new NotesStore(api);
  onMount(() => {
    void store.refresh();
    return store.watch();
  });

  // Removing is destructive: confirm that exact note first (docs/frontend.md §4).
  let dialog: HTMLDialogElement;
  let pending = $state<Note | null>(null);
  let removing = $state<number | null>(null);

  const short = (text: string) => (text.length > 40 ? `${text.slice(0, 39)}…` : text);

  function askRemove(note: Note) {
    pending = note;
    // returnValue outlives a close: Escape would otherwise reuse the last 'confirm'.
    dialog.returnValue = '';
    dialog.showModal();
  }

  async function onDialogClose() {
    const note = pending;
    pending = null;
    if (dialog.returnValue !== 'confirm' || !note) return;
    removing = note.id;
    try {
      await store.remove(note.id);
      toast(`Removed "${short(note.text)}"`);
    } catch (error) {
      console.error('note_removed failed', error);
      toast("Couldn't remove that note. Try again");
    } finally {
      removing = null;
    }
  }
</script>

<div class="page">
  {#if store.status === 'loading'}
    <div class="loading" aria-busy="true" aria-label="Loading your notes">
      {#each [0, 1, 2, 3] as i (i)}
        <div
          class="pana-skeleton"
          aria-hidden="true"
          style="--pana-skeleton-height: 20px; --pana-skeleton-index: {i}"
        ></div>
      {/each}
    </div>
  {:else if store.status === 'error'}
    <div class="pana-empty-state" role="alert">
      <div class="pana-empty-state__icon" aria-hidden="true">
        <Icon name="alert-02" class="pana-icon pana-icon--lg pana-icon--secondary" />
      </div>
      <div class="pana-empty-state__text">
        <h2 class="pana-empty-state__title">Couldn't load your notes</h2>
        <p class="pana-empty-state__description">Check your connection, then try again.</p>
      </div>
      <div class="pana-empty-state__actions">
        <button type="button" class="pana-button pana-button--primary" onclick={store.retry}>
          Try again
        </button>
      </div>
    </div>
  {:else if store.items.length === 0}
    <div class="pana-empty-state" role="status">
      <div class="pana-empty-state__icon" aria-hidden="true">
        <Icon name="inbox" class="pana-icon pana-icon--lg pana-icon--secondary" />
      </div>
      <div class="pana-empty-state__text">
        <h2 class="pana-empty-state__title">No notes yet</h2>
        <p class="pana-empty-state__description">
          Ask Pana: "Note that the plumber comes on Friday."
        </p>
      </div>
    </div>
  {:else}
    {#if store.stale}
      <div class="pana-banner-frame" role="status">
        <div class="pana-banner pana-banner--warning">
          <div class="pana-banner__content">
            <div class="pana-banner__description">
              Couldn't refresh your notes. These may be out of date.
            </div>
          </div>
          <div class="pana-banner__end">
            <button
              type="button"
              class="pana-button pana-button--secondary pana-button--sm"
              onclick={store.retry}
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    {/if}

    <ul class="pana-list pana-list--divided pana-list--wrap" role="list" aria-label="Notes">
      {#each store.items as note (note.id)}
        <li class="pana-list__item">
          <span class="pana-list__content">
            <span class="pana-list__title">{note.text}</span>
          </span>
          <span class="pana-list__end">
            <button
              type="button"
              class="pana-button pana-button--ghost pana-icon-button"
              aria-label="Remove note"
              aria-disabled={removing === note.id}
              aria-busy={removing === note.id}
              use:pana={['PanaTooltip', 'Remove note']}
              onclick={() => removing === null && askRemove(note)}
            >
              <Icon name="delete-02" />
            </button>
          </span>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<dialog
  bind:this={dialog}
  onclose={onDialogClose}
  class="pana-dialog pana-dialog--alert"
  id="confirm-remove"
  role="alertdialog"
  aria-labelledby="confirm-remove-title"
  aria-describedby="confirm-remove-text"
  style="--pana-dialog-width: 400px"
>
  <form method="dialog" class="pana-dialog__form">
    <div class="pana-dialog__header">
      <div class="pana-dialog__titles">
        <h2 class="pana-dialog__title" id="confirm-remove-title">
          Remove "{short(pending?.text ?? '')}"?
        </h2>
      </div>
    </div>
    <div class="pana-dialog__content">
      <span id="confirm-remove-text">Pana will no longer see it either.</span>
    </div>
    <div class="pana-dialog__footer">
      <!-- AlertDialog puts autofocus on the least destructive button. -->
      <!-- svelte-ignore a11y_autofocus -->
      <button class="pana-button pana-button--secondary" value="cancel" autofocus>Cancel</button>
      <button class="pana-button pana-button--destructive" value="confirm" data-pana-haptic="press">
        Remove
      </button>
    </div>
  </form>
</dialog>
