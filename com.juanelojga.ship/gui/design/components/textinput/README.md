# TextInput

Gallery: [gallery/textinput.html](../../gallery/textinput.html)

## Description

TextInput collects short-form text like names, emails, or search queries.

## When to use and when not

### Use when

Use it for single-line values where the expected input is brief. Pair it with validation status to guide users through required or formatted fields.

### Use another component when

| Need | Use instead |
| --- | --- |
| Multi-line text. | [TextArea](../textarea/README.md) |
| A numeric quantity, calendar date, or time needs specialized input behavior. | [NumberInput](../numberinput/README.md), [DateInput](../dateinput/README.md), [TimeInput](../timeinput/README.md) |
| Search with suggestions. | [Typeahead](../typeahead/README.md) |
| Several entries that become chips. | [Tokenizer](../tokenizer/README.md) |
| A value from a fixed list. | [Selector](../selector/README.md) |

## Dependencies

- CSS: `components/textinput/textinput.css`; `components/icon/icon.css` for icons, `components/button/button.css` + `components/iconbutton/iconbutton.css` for the clear button.
- JS: `components/textinput/textinput.js` (click-to-focus and clear); `components/tooltip/tooltip.js` for the info tip.

## Example

```html
<div class="pana-field">
  <div class="pana-field__labels"><label class="pana-field__label" for="email">Email</label></div>
  <div class="pana-text-input pana-text-input--error">
    <input class="pana-text-input__input" id="email" type="email" placeholder=" " aria-invalid="true" aria-describedby="email-s">
  </div>
  <div class="pana-field__status pana-field__status--error" id="email-s">Please enter a valid email address.</div>
</div>

<div class="pana-field">
  <div class="pana-field__labels">
    <label class="pana-field__label" for="q">Search <span class="pana-field__marker">Optional</span></label>
    <span class="pana-field__description" id="q-d">Matches titles and notes.</span>
  </div>
  <div class="pana-field__control">
    <div class="pana-text-input">
      <svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="search-01"><path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
      <input class="pana-text-input__input" id="q" aria-describedby="q-d">
      <button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button pana-text-input__clear" aria-label="Clear Search field"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
    </div>
  </div>
</div>
```

## Variants and states

- Label: static, above the field (`pana-field__labels` > `__label`, `__description`, `__marker`). `pana-field__label--hidden` keeps it for screen readers only. The same static label is used by TextArea, Tokenizer, Selector, Typeahead and the date/time inputs.
- Sizes: `pana-text-input--sm` (36px), default md (40px), `--lg` (44px).
- Status: `pana-text-input--error | --warning | --success` plus `pana-field__status--<type>`; add `pana-field__status--detached` for the floating message.
- Start icon: a `pana-icon pana-icon--sm pana-icon--secondary` before the input. Clear: `pana-text-input__clear` after it.
- Disabled: `pana-text-input--disabled` on the box, `pana-field--disabled` on the field, `aria-disabled="true" readonly` on the input.
- Loading: `aria-busy="true"` on the input and a `pana-text-input__spinner` svg after it.

## Behavior and accessibility

- Clicking anywhere in the box focuses the input; the clear button empties it (firing a real `input` event) and hides while empty; `aria-disabled` inputs ignore typing. Auto-attaches; `PanaTextInput.attach(el)` for added content.
- Disabled fields stay in the tab order (`aria-disabled` + `readonly`).
- Tie description and status to the input with `aria-describedby`; set `aria-invalid="true"` on error. The clear button needs an `aria-label`.
