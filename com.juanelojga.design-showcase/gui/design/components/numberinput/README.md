# NumberInput

Gallery: [gallery/numberinput.html](../../gallery/numberinput.html)

## Description

A form input for numeric values with built-in validation, min/max constraints, and step controls.

## When to use and when not

### Use when

Use NumberInput for quantities, measurements, percentages, and similar inputs.

### Use another component when

| Need | Use instead |
| --- | --- |
| An approximate value or range where dragging is natural. | [Slider](../slider/README.md) |
| Numbers that are identifiers, not quantities (phone, ZIP, card). | [TextInput](../textinput/README.md) |
| Times and dates. | [TimeInput](../timeinput/README.md) / [DateInput](../dateinput/README.md) |

## Dependencies

- CSS: `components/numberinput/numberinput.css`, `components/textinput/textinput.css`.
- JS: `components/numberinput/numberinput.js`.

## Example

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

## Variants and states

- Sizes, status and disabled come from the TextInput box: `pana-text-input--sm` / `--lg`; `--error`, `--warning`, `--success`; `--disabled`.
- `data-step` on the input (default 1; decimals keep their places).
- `pana-number-input__unit`: optional suffix; link it with `aria-describedby`.
- Digits are tabular so values do not jitter while stepping.

## Behavior and accessibility

- ArrowUp/ArrowDown step (Shift ×10), clamped to `aria-valuemin` / `aria-valuemax`.
- Blur parses the text, clamps, restores the last value if it is not a number, and updates `aria-valuenow`; fires `change`.
- `role="spinbutton"` with `aria-valuenow` kept in sync; label it with a `<label for>`.
