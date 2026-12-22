# Selector

A field that picks one value from a short list, like the sprint on a board.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![selector light](../screenshots/selector-light.png) | ![selector dark](../screenshots/selector-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/selector/selector.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/selector/selector.css), [`components/selector/selector.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/selector/selector.js) |
| Requires | [Icon](icon.md) |
| Used by | [FilterOverflow](filteroverflow.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/selector.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/selector.html) |

## Spec

### Description

A field for choosing one value from a short, predefined list. The trigger shows the selected value; opening it reveals the available options.

### When to use and when not

#### Use when

Use it for choosing a sprint, priority, timezone shortlist, or other single value from a short set of known options.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A long or searchable list; the person types to find. | [Typeahead](typeahead.md) |
| Several values. | [MultiSelector](multiselector.md) |
| Few options that should stay visible. | [RadioList](radiolist.md) |
| Switching a view immediately. | [SegmentedControl](segmentedcontrol.md) |
| Actions, not a value. | [Dropdown](dropdown.md) |

#### Usage notes

- Native `<select>` is acceptable in plain forms where styling does not matter; prefer Selector inside Pana UIs.

### Dependencies

- CSS: `components/selector/selector.css`, `components/icon/icon.css`; `components/textinput/textinput.css` for a Field label.
- JS: `components/selector/selector.js`.

### Example

```html
<label class="pana-selector-label" for="sprint">Sprint</label>
<div class="pana-selector" style="width:200px">
  <button id="sprint" class="pana-selector__value" type="button" role="combobox"><span>Sprint 003</span></button>
  <svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
</div>

<script>
  PanaSelector.attach(document.getElementById('sprint'), [
    {value: '003', label: 'Sprint 003'},
    {value: '002', label: 'Sprint 002'},
    {value: '001', label: 'Sprint 001'}
  ], '003', function (value, option) { console.log(value); });
</script>
```

Declarative alternative: `data-pana-options='[...]'` on the button plus `PanaSelector.init(document)`; the current value is the option whose label matches the button text.

### Variants and states

- Sizes: md (32px, default), `pana-selector--sm` (28px field and rows).
- Disabled: `aria-disabled="true"` on the combobox button.
- Label: `pana-selector-label` is visually hidden (screen readers only); for a visible label use a static Field label above (`pana-field__labels` > `pana-field__label`, from TextInput).
- Options: `{value, label, disabled?}`. The selected row is medium weight with a check.

### Behavior and accessibility

- `PanaSelector.attach(combobox, options, value, onChange)` returns `{open, close, setValue, value, el}`. `onChange(value, option)` runs only on change; the button also fires a bubbling `pana:change` with `{value, option}`.
- Click, Enter, Space, ArrowDown or ArrowUp opens. Focus stays on the button; the highlighted row is `aria-activedescendant`.
- Arrows move (no wrap), Home/End and PageUp/PageDown jump, typing jumps by first letters (and picks directly while closed). Enter or Space picks, Escape closes, Tab closes and moves on, an outside click closes.
- Keep a `<label for>` pointing at the button.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Selector

```html

<div class="gallery-row" style="gap:var(--pana-space-3); align-items:center">
    <div style="width:200px"><label class="pana-field__label" for="sel-sprint">Sprint</label><div class="pana-selector"><button id="sel-sprint" class="pana-selector__value" type="button" role="combobox"><span>Sprint 003</span></button><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div></div>
    <div style="width:200px"><label class="pana-field__label" for="sel-visible">Visible label</label><div class="pana-selector"><button id="sel-visible" class="pana-selector__value" type="button" role="combobox"><span>Sprint 002</span></button><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div></div>
    <div style="width:160px"><label class="pana-field__label" for="sel-small">Small</label><div class="pana-selector pana-selector--sm"><button id="sel-small" class="pana-selector__value" type="button" role="combobox"><span>Sprint 001</span></button><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div></div>
    <div style="width:160px"><label class="pana-field__label" for="sel-disabled">Disabled</label><div class="pana-selector"><button id="sel-disabled" class="pana-selector__value" type="button" role="combobox" aria-disabled="true"><span>Sprint 003</span></button><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div></div>
</div>

<div class="gallery-row" style="margin-top:var(--pana-space-2)">
  <button type="button" class="gallery-pin" id="pin">Open selector</button>
</div>
```

> 
