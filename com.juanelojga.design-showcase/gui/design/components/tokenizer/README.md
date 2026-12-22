# Tokenizer

Gallery: [gallery/tokenizer.html](../../gallery/tokenizer.html)

## Description

A field that turns typed entries into individual, removable chips, such as email recipients or new tags.

## When to use and when not

### Use when

Use it to enter several email recipients, create new tags, or collect other short values that should each be removable.

### Use another component when

| Need | Use instead |
| --- | --- |
| Values from a fixed list. | [MultiSelector](../multiselector/README.md) |
| One search query with suggestions. | [Typeahead](../typeahead/README.md) |
| One value. | [TextInput](../textinput/README.md) |

## Dependencies

- CSS: `components/tokenizer/tokenizer.css` (imports `components/textinput/textinput.css` and `components/token/token.css`); `components/icon/icon.css` for the remove icon.
- JS: `components/tokenizer/tokenizer.js`.

## Example

```html
<div class="pana-field">
  <label class="pana-field__label" for="to">To</label>
  <div class="pana-tokenizer" data-pana-tokenizer role="group" aria-label="Recipients">
    <span class="pana-token"><span class="pana-token__label">ana@x.io</span>
      <button type="button" class="pana-token__remove" aria-label="Remove ana@x.io"><svg class="pana-icon pana-icon--xsm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button></span>
    <input class="pana-tokenizer__input" id="to">
  </div>
</div>

<script>
  document.querySelector('.pana-tokenizer').addEventListener('pana-tokens', (e) => console.log(e.detail.values));
</script>
```

## Variants and states

- Label: static, above the box: `pana-field__labels` > `<label class="pana-field__label" for="…">`.
- Status and disabled through the Field, as TextInput.
- Script: `PanaTokenizer.add(el, value)`, `PanaTokenizer.values(el)`.

## Behavior and accessibility

- Enter, comma or Tab adds the typed text as a token; Backspace in an empty input removes the last one; each × removes its token. Fires `pana-tokens` with `detail.values`.
- Clicking the box focuses the input. The box is `role="group"` with an `aria-label`; each remove button is labelled.
