# CommandPalette

Gallery: [gallery/commandpalette.html](../../gallery/commandpalette.html)

## Description

CommandPalette is a searchable dialog for quick access to commands, navigation, and actions.

## When to use and when not

### Use when

Use it as a keyboard-driven launcher powered by SearchSource for filtering and selection.

### Use another component when

| Need | Use instead |
| --- | --- |
| A search field in the page with suggestions. | [Typeahead](../typeahead/README.md) |
| A short menu of actions on one button. | [Dropdown](../dropdown/README.md) |

## Dependencies

- CSS: `components/commandpalette/commandpalette.css`, `components/dialog/dialog.css`; `components/button/button.css` for the opener.
- JS: `components/dialog/dialog.js`, `components/commandpalette/commandpalette.js`.

## Example

```html
<button type="button" class="pana-button pana-button--secondary" data-command-palette-open="cmdk">Commands <kbd class="pana-kbd">⌘K</kbd></button>

<dialog class="pana-dialog pana-command-palette" id="cmdk" aria-label="Commands" data-hotkey="k">
  <div class="pana-command-palette__input">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="search-01"><path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
    <input type="search" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list"
           aria-label="Search commands" placeholder="Search commands" autocomplete="off" autofocus>
  </div>
  <div class="pana-command-palette__list" id="cmdk-list" role="listbox" aria-label="Commands">
    <div class="pana-command-palette__group" role="group" aria-labelledby="cmdk-g1">
      <div class="pana-command-palette__heading" id="cmdk-g1">Actions</div>
      <div class="pana-command-palette__item" role="option" data-value="new" data-keywords="create add">
        <span class="pana-command-palette__icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></span>
        <span class="pana-command-palette__label">New card</span>
        <span class="pana-command-palette__shortcut"><kbd class="pana-kbd">⌘</kbd><kbd class="pana-kbd">N</kbd></span>
      </div>
    </div>
    <div class="pana-command-palette__empty" hidden>No results</div>
  </div>
  <div class="pana-command-palette__footer">
    <span class="pana-command-palette__hint"><kbd class="pana-kbd">↑</kbd><kbd class="pana-kbd">↓</kbd> Navigate</span>
    <span class="pana-command-palette__hint"><kbd class="pana-kbd">↵</kbd> Select</span>
    <span class="pana-command-palette__hint"><kbd class="pana-kbd">Esc</kbd> Close</span>
  </div>
</dialog>

<script>
  document.getElementById('cmdk').addEventListener('pana-command-select', (e) => run(e.detail.value));
</script>
```

## Variants and states

- `pana-dialog--inline pana-command-palette--inline`: rendered in the page, not modal.
- Item parts: `__icon`, `__label`, optional `__description`, right-aligned `__shortcut` with `pana-kbd` key caps.
- Item states: highlighted (hover or keyboard), `aria-selected="true"` (picker mode, accent-muted), `aria-disabled="true"` (0.5 opacity).
- `__empty` shows when nothing matches.

## Behavior and accessibility

- Open with `[data-command-palette-open="id"]`, `[data-dialog-open]` or `PanaCommandPalette.open(dialog)`; the query resets on open. `data-hotkey="k"` makes Cmd/Ctrl+K toggle it.
- Typing filters by label and `data-keywords` (every word must match); empty groups hide.
- Up/Down wrap, Home/End and PageUp/PageDown jump; the input tracks the highlight with `aria-activedescendant`. Enter or click picks, fires `pana-command-select` `{value, item}` and closes. Esc closes.
