# NumberInput

A numeric field.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![numberinput light](../screenshots/numberinput-light.png) | ![numberinput dark](../screenshots/numberinput-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/numberinput/numberinput.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/numberinput/numberinput.css), [`components/numberinput/numberinput.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/numberinput/numberinput.js) |
| Requires | [TextInput](textinput.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/numberinput.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/numberinput.html) |

## Spec

### Description

A form input for numeric values with built-in validation, min/max constraints, and step controls.

### When to use and when not

#### Use when

Use NumberInput for quantities, measurements, percentages, and similar inputs.

#### Use another component when

| Need | Use instead |
| --- | --- |
| An approximate value or range where dragging is natural. | [Slider](slider.md) |
| Numbers that are identifiers, not quantities (phone, ZIP, card). | [TextInput](textinput.md) |
| Times and dates. | [TimeInput](timeinput.md) / [DateInput](dateinput.md) |

### Dependencies

- CSS: `components/numberinput/numberinput.css`, `components/textinput/textinput.css`.
- JS: `components/numberinput/numberinput.js`.

### Example

```html
<div class="pana-field">
  <div class="pana-field__labels"><label class="pana-field__label" for="price">Price</label></div>
  <div class="pana-field__control">
    <div class="pana-text-input pana-number-input">
      <input class="pana-text-input__input pana-number-input__input" id="price" type="text" inputmode="decimal"
             role="spinbutton" aria-valuemin="0" aria-valuenow="12" value="12" aria-describedby="price-u">
      <span class="pana-number-input__unit" id="price-u">USD</span>
    </div>
  </div>
</div>
```

### Variants and states

- Sizes, status and disabled come from the TextInput box: `pana-text-input--sm` / `--lg`; `--error`, `--warning`, `--success`; `--disabled`.
- `data-step` on the input (default 1; decimals keep their places).
- `pana-number-input__unit`: optional suffix; link it with `aria-describedby`.
- Digits are tabular so values do not jitter while stepping.

### Behavior and accessibility

- ArrowUp/ArrowDown step (Shift ×10), clamped to `aria-valuemin` / `aria-valuemax`.
- Blur parses the text, clamps, restores the last value if it is not a number, and updates `aria-valuenow`; fires `change`.
- `role="spinbutton"` with `aria-valuenow` kept in sync; label it with a `<label for>`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### NumberInput

#### Basic (ArrowUp/Down step, Shift x10, clamped 0 to 10)

```html

<div style="display:flex;flex-direction:column;gap:16px;max-width:240px">
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="n1">Quantity</label></div><div class="pana-field__control"><div class="pana-text-input pana-number-input"><input class="pana-text-input__input pana-number-input__input" id="n1" type="text" inputmode="decimal" role="spinbutton" aria-valuemin="0" aria-valuemax="10" aria-valuenow="3" value="3"></div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="n2">Price</label></div><div class="pana-field__control"><div class="pana-text-input pana-number-input"><input class="pana-text-input__input pana-number-input__input" id="n2" type="text" inputmode="decimal" role="spinbutton" aria-valuemin="0" aria-valuenow="12.50" value="12.50" data-step="0.25" aria-describedby="n2u"><span class="pana-number-input__unit" id="n2u">USD</span></div></div></div>
</div>
```

#### Sizes (sm, md, lg)

```html

<div class="gallery-row" style="gap:12px;align-items:center">
  <div class="pana-text-input pana-text-input--sm pana-number-input" style="width:120px"><input class="pana-text-input__input pana-number-input__input" type="text" inputmode="decimal" role="spinbutton" aria-label="sm" aria-valuenow="4" value="4"></div>
  <div class="pana-text-input pana-number-input" style="width:120px"><input class="pana-text-input__input pana-number-input__input" type="text" inputmode="decimal" role="spinbutton" aria-label="md" aria-valuenow="4" value="4"></div>
  <div class="pana-text-input pana-text-input--lg pana-number-input" style="width:120px"><input class="pana-text-input__input pana-number-input__input" type="text" inputmode="decimal" role="spinbutton" aria-label="lg" aria-valuenow="4" value="4"></div>
</div>
```

#### Error and disabled

```html

<div style="display:flex;flex-direction:column;gap:16px;max-width:240px">
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="n3">Seats</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--error pana-number-input"><input class="pana-text-input__input pana-number-input__input" id="n3" type="text" inputmode="decimal" role="spinbutton" aria-invalid="true" aria-describedby="n3s" aria-valuenow="0" value="0"></div><div class="pana-field__status pana-field__status--error" id="n3s">At least one seat is required.</div></div></div>
  <div class="pana-field pana-field--disabled"><div class="pana-field__labels"><label class="pana-field__label" for="n4">Retries</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--disabled pana-number-input"><input class="pana-text-input__input pana-number-input__input" id="n4" type="text" role="spinbutton" aria-disabled="true" readonly="" aria-valuenow="3" value="3"><span class="pana-number-input__unit">times</span></div></div></div>
</div>
```
