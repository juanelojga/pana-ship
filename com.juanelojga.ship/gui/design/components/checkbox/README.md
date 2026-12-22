# Checkbox

Gallery: [gallery/checkbox.html](../../gallery/checkbox.html)

## Description

A checked or unchecked choice, used for form values or selecting rows. It uses a native checkbox and can include a label, description, and status.

## When to use and when not

### Use when

Use it for accepting terms, opting into a form choice, or selecting individual rows for a bulk action. For multiple checkboxes in a group, use CheckboxList instead.

### Use another component when

| Need | Use instead |
| --- | --- |
| A labelled group of several checkboxes. | [CheckboxList](../checkboxlist/README.md) |
| An on/off setting that takes effect immediately. | [Switch](../switch/README.md) |
| An on/off action in a toolbar. | [ToggleButton](../togglebutton/README.md) |

## Dependencies

- CSS: `components/checkbox/checkbox.css`; add `components/textinput/textinput.css` for the status message. No JS.

## Example

```html
<input type="checkbox" class="pana-checkbox" aria-label="Select row">

<div class="pana-checkbox-input">
  <label class="pana-checkbox-input__row">
    <input type="checkbox" class="pana-checkbox" aria-describedby="d1">
    <span class="pana-checkbox-input__labels">
      <span class="pana-checkbox-input__label">Email me</span>
      <span class="pana-checkbox-input__description" id="d1">Weekly digest</span>
    </span>
  </label>
</div>
```

## Variants and states

- Sizes: md (24px box, default), `pana-checkbox--sm` (20px; used for Table selection).
- Indeterminate: set `input.indeterminate = true` in JS.
- Disabled: `aria-disabled="true"` (stays focusable) or `disabled`; the label goes text-disabled.
- Status: a `pana-field__status pana-field__status--detached pana-field__status--error` element after the row (from TextInput).
- `pana-checkbox-input--label-hidden`: the label is kept for screen readers only.

## Behavior and accessibility

- Native input: Space toggles, forms and screen readers work. Hover covers the whole row.
- A bare box needs `aria-label`; descriptions link with `aria-describedby`.
- With `aria-disabled`, block changes yourself (cancel `click`).
