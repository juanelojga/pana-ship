# Tokenizer

A field that turns entries into removable tokens.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![tokenizer light](../screenshots/tokenizer-light.png) | ![tokenizer dark](../screenshots/tokenizer-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/tokenizer/tokenizer.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/tokenizer/tokenizer.css), [`components/tokenizer/tokenizer.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/tokenizer/tokenizer.js) |
| Requires | [TextInput](textinput.md), [Token](token.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/tokenizer.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/tokenizer.html) |

## Spec

### Description

A field that turns typed entries into individual, removable chips, such as email recipients or new tags.

### When to use and when not

#### Use when

Use it to enter several email recipients, create new tags, or collect other short values that should each be removable.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Values from a fixed list. | [MultiSelector](multiselector.md) |
| One search query with suggestions. | [Typeahead](typeahead.md) |
| One value. | [TextInput](textinput.md) |

### Dependencies

- CSS: `components/tokenizer/tokenizer.css` (imports `components/textinput/textinput.css` and `components/token/token.css`); `components/icon/icon.css` for the remove icon.
- JS: `components/tokenizer/tokenizer.js`.

### Example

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

### Variants and states

- Label: static, above the box: `pana-field__labels` > `<label class="pana-field__label" for="…">`.
- Status and disabled through the Field, as TextInput.
- Script: `PanaTokenizer.add(el, value)`, `PanaTokenizer.values(el)`.

### Behavior and accessibility

- Enter, comma or Tab adds the typed text as a token; Backspace in an empty input removes the last one; each × removes its token. Fires `pana-tokens` with `detail.values`.
- Clicking the box focuses the input. The box is `role="group"` with an `aria-label`; each remove button is labelled.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Tokenizer

#### Recipients

```html

<div class="pana-field" style="width:360px"><div class="pana-field__labels"><label class="pana-field__label" for="to">To</label></div><div class="pana-tokenizer" data-pana-tokenizer="" role="group" aria-label="Recipients"><span class="pana-token"><span class="pana-token__label">ana@example.com</span><button type="button" class="pana-token__remove" aria-label="Remove ana@example.com"><svg class="" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></span><input class="pana-tokenizer__input" id="to" placeholder="Add recipient"></div></div>
```
