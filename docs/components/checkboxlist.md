# CheckboxList

A labelled group of checkboxes for picking several options.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![checkboxlist light](../screenshots/checkboxlist-light.png) | ![checkboxlist dark](../screenshots/checkboxlist-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/checkboxlist/checkboxlist.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/checkboxlist/checkboxlist.css) |
| Requires | [Checkbox](checkbox.md), [TextInput](textinput.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/checkboxlist.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/checkboxlist.html) |

## Spec

### Description

A labelled set of visible choices where the person can select more than one option.

### When to use and when not

#### Use when

Use it for a visible set of choices that can be combined, such as preferred contact methods, included report sections, or several filter categories.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Exactly one option. | [RadioList](radiolist.md) |
| Many options, or too little room, so they live in a dropdown. | [MultiSelector](multiselector.md) |
| A single option. | [Checkbox](checkbox.md) |
| Multi-select formatting-style buttons in a toolbar. | [ToggleButtonGroup](togglebuttongroup.md) |

### Dependencies

- CSS: `components/checkboxlist/checkboxlist.css`, `components/checkbox/checkbox.css`, `components/textinput/textinput.css` (Field). No JS.

### Example

```html
<div class="pana-field pana-checkbox-list">
  <span class="pana-field__label" id="notify-l">Notify me about</span>
  <ul class="pana-checkbox-list__items" role="group" aria-labelledby="notify-l">
    <li class="pana-checkbox-list__item">
      <label class="pana-checkbox-input__row">
        <input type="checkbox" class="pana-checkbox" checked>
        <span class="pana-checkbox-input__labels">
          <span class="pana-checkbox-input__label">Mentions</span>
          <span class="pana-checkbox-input__description">When someone @s you</span>
        </span>
      </label>
    </li>
    <li class="pana-checkbox-list__item">
      <label class="pana-checkbox-input__row">
        <input type="checkbox" class="pana-checkbox">
        <span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Replies</span></span>
      </label>
    </li>
  </ul>
</div>
```

### Variants and states

- `pana-checkbox-list--divided`: separators between rows.
- `pana-checkbox-list--compact`: tighter rows (space-1 block padding).
- Group description and status come from Field (`pana-field__description`, `pana-field__status--detached`).
- Disabled row: `aria-disabled="true"` on its input (stays focusable); the label goes text-disabled.

### Behavior and accessibility

- Native checkboxes: Tab moves between them, Space toggles.
- Keep `role="group"` with `aria-labelledby` pointing at the field label.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### CheckboxList

#### Basic

```html

<div style="max-width:420px"><div class="pana-field pana-checkbox-list"><span class="pana-field__label" id="l1">Notify me about</span><ul class="pana-checkbox-list__items" role="group" aria-labelledby="l1"><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Mentions</span></span></label></li><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Replies</span><span class="pana-checkbox-input__description">Threads you started or joined</span></span></label></li><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Assigned to me</span></span></label></li><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" aria-disabled="true" onclick="return false"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Weekly digest</span><span class="pana-checkbox-input__description">Paused by your admin</span></span></label></li></ul></div></div>
```

#### Divided, with description and optional marker

```html

<div style="max-width:420px"><div class="pana-field pana-checkbox-list pana-checkbox-list--divided"><div class="pana-field__labels"><span class="pana-field__label" id="l2">Channels <span class="pana-field__marker">Optional</span></span><span class="pana-field__description" id="l2d">Pick where alerts go.</span></div><ul class="pana-checkbox-list__items" role="group" aria-labelledby="l2" aria-describedby="l2d"><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Email</span></span></label></li><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Push</span></span></label></li><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">SMS</span></span></label></li><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Slack</span></span></label></li></ul></div></div>
```

#### Compact, error status

```html

<div style="max-width:420px"><div class="pana-field pana-checkbox-list pana-checkbox-list--compact"><span class="pana-field__label" id="l3">Regions</span><ul class="pana-checkbox-list__items" role="group" aria-labelledby="l3" aria-describedby="l3s" aria-invalid="true"><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Americas</span></span></label></li><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">EMEA</span></span></label></li><li class="pana-checkbox-list__item"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">APAC</span></span></label></li></ul><div class="pana-field__status pana-field__status--detached pana-field__status--error" id="l3s">Pick at least one region.</div></div></div>
```
