# Checkbox

The shared checkbox.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![checkbox light](../screenshots/checkbox-light.png) | ![checkbox dark](../screenshots/checkbox-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/checkbox/checkbox.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/checkbox/checkbox.css) |
| Requires | nothing |
| Used by | [CheckboxList](checkboxlist.md), [Table](table.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/checkbox.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/checkbox.html) |

## Spec

### Description

A checked or unchecked choice, used for form values or selecting rows. It uses a native checkbox and can include a label, description, and status.

### When to use and when not

#### Use when

Use it for accepting terms, opting into a form choice, or selecting individual rows for a bulk action. For multiple checkboxes in a group, use CheckboxList instead.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A labelled group of several checkboxes. | [CheckboxList](checkboxlist.md) |
| An on/off setting that takes effect immediately. | [Switch](switch.md) |
| An on/off action in a toolbar. | [ToggleButton](togglebutton.md) |

### Dependencies

- CSS: `components/checkbox/checkbox.css`; add `components/textinput/textinput.css` for the status message. No JS.

### Example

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

### Variants and states

- Sizes: md (24px box, default), `pana-checkbox--sm` (20px; used for Table selection).
- Indeterminate: set `input.indeterminate = true` in JS.
- Disabled: `aria-disabled="true"` (stays focusable) or `disabled`; the label goes text-disabled.
- Status: a `pana-field__status pana-field__status--detached pana-field__status--error` element after the row (from TextInput).
- `pana-checkbox-input--label-hidden`: the label is kept for screen readers only.

### Behavior and accessibility

- Native input: Space toggles, forms and screen readers work. Hover covers the whole row.
- A bare box needs `aria-label`; descriptions link with `aria-describedby`.
- With `aria-disabled`, block changes yourself (cancel `click`).

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Checkbox

#### Showcase

```html

<div style="display:flex;flex-direction:column;gap:8px"><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Checked</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Unchecked</span></span></label></div></div>
```

#### Basic

```html

<div style="display:flex;flex-direction:column;gap:16px"><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked="" aria-describedby="cd3"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Checked</span><span class="pana-checkbox-input__description" id="cd3">This checkbox is currently on.</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" aria-describedby="cd4"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Unchecked</span><span class="pana-checkbox-input__description" id="cd4">This checkbox is currently off.</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" aria-disabled="true" aria-describedby="cd5"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Disabled</span><span class="pana-checkbox-input__description" id="cd5">This checkbox cannot be changed.</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" data-indeterminate="" aria-describedby="cd6"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Indeterminate</span><span class="pana-checkbox-input__description" id="cd6">This checkbox represents a partial selection.</span></span></label></div></div>
```

#### Indeterminate state (select all)

```html

<div id="notif"><div style="display:flex;flex-direction:column;gap:12px"><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" data-indeterminate="" aria-describedby="cd7"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Select all notifications</span><span class="pana-checkbox-input__description" id="cd7">2 of 4 enabled</span></span></label></div><hr><div style="display:flex;flex-direction:column;gap:12px"><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Email notifications</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Push notifications</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">SMS alerts</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Slack messages</span></span></label></div></div></div></div>
```

#### Status variations

```html

<div style="display:flex;flex-direction:column;gap:16px"><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" aria-describedby="cd12 cs12" aria-invalid="true"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Error</span><span class="pana-checkbox-input__description" id="cd12">Required field that has not been accepted.</span></span></label><div class="pana-field__status pana-field__status--detached pana-field__status--error" id="cs12">You must accept the terms to continue</div></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked="" aria-describedby="cd13 cs13"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Warning</span><span class="pana-checkbox-input__description" id="cd13">Enabled setting with a side effect to be aware of.</span></span></label><div class="pana-field__status pana-field__status--detached pana-field__status--warning" id="cs13">This data may be shared with partners</div></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked="" aria-describedby="cd14 cs14"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Success</span><span class="pana-checkbox-input__description" id="cd14">Confirmed setting that has been verified.</span></span></label><div class="pana-field__status pana-field__status--detached pana-field__status--success" id="cs14">Your email has been verified</div></div></div>
```

#### Sizes (sm 20px, md 24px) and states

```html

<div class="gallery-row" style="gap:16px;align-items:center"><input type="checkbox" class="pana-checkbox" aria-label="demo"><input type="checkbox" class="pana-checkbox" checked="" aria-label="demo"><input type="checkbox" class="pana-checkbox" data-indeterminate="" aria-label="demo"><input type="checkbox" class="pana-checkbox" aria-disabled="true" aria-label="demo"><input type="checkbox" class="pana-checkbox" aria-disabled="true" checked="" aria-label="demo"><input type="checkbox" class="pana-checkbox pana-checkbox--sm" aria-label="demo"><input type="checkbox" class="pana-checkbox pana-checkbox--sm" checked="" aria-label="demo"><input type="checkbox" class="pana-checkbox pana-checkbox--sm" data-indeterminate="" aria-label="demo"><input type="checkbox" class="pana-checkbox pana-checkbox--sm" aria-disabled="true" aria-label="demo"><input type="checkbox" class="pana-checkbox pana-checkbox--sm" aria-disabled="true" checked="" aria-label="demo"></div>
```

#### Hidden label

```html

<div class="pana-checkbox-input pana-checkbox-input--label-hidden"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox pana-checkbox--sm"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Select row</span></span></label></div>
```
