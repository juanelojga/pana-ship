# MultiSelector

Gallery: [gallery/multiselector.html](../../gallery/multiselector.html)

## Description

A compact field for selecting several values from a predefined list. The popup can include search, sections, and a Select all option.

## When to use and when not

### Use when

Use it for assigning several technicians, choosing visible columns, or selecting tags from a fixed set when visible checkboxes would take too much space.

### Use another component when

| Need | Use instead |
| --- | --- |
| A few options that can stay visible. | [CheckboxList](../checkboxlist/README.md) |
| Exactly one value. | [Selector](../selector/README.md) |
| Free-text entries or an open set (emails, new tags). | [Tokenizer](../tokenizer/README.md) |

## Dependencies

- CSS: `components/multiselector/multiselector.css`, `components/icon/icon.css`, `components/textinput/textinput.css` (Field label and status); `components/badge/badge.css` for `data-display="badges"`.
- JS: `components/multiselector/multiselector.js`.

## Example

```html
<div class="pana-field" style="width: 300px">
  <label class="pana-field__label" for="cols">Columns</label>
  <div class="pana-field__control">
    <div class="pana-multi-selector">
      <button class="pana-multi-selector__trigger" id="cols" type="button"
              data-options='["Name","Email","Role"]' data-value='["Name"]'
              data-placeholder="Select columns..." data-select-all data-search></button>
    </div>
  </div>
</div>

<script>
  document.getElementById('cols').addEventListener('pana-change', (e) => console.log(e.detail.value));
</script>
```

## Variants and states

- Variants: input (default), `pana-multi-selector--secondary`, `--ghost` (hugs its content).
- Sizes: `--sm` (28px), md (32px), `--lg` (36px); list rows follow.
- `data-display`: `count` ("2 selected", default), `labels` ("A, B, +2", `data-max-labels`), `badges` (`data-max-badges`, default 3).
- List: `data-select-all` (`data-select-all-label`), `data-search` (`data-search-placeholder`), `data-empty-text`, `data-indicator="end"`. Options are strings, `{value, label, disabled}` or `{type: "section", title, options}`.
- Status: `pana-multi-selector--error | --warning | --success` plus a `pana-field__status` message.
- Disabled: `aria-disabled="true"` on the trigger. Hidden label: `pana-field__label--hidden`.

## Behavior and accessibility

- Auto-wired from `data-options`; or `PanaMultiSelector.attach(trigger, options?, value?)` returns `{open, close, value, setValue, el}`.
- Enter, Space, ArrowDown or ArrowUp open; arrows, Home, End move; Enter or Space toggles; Escape closes and returns focus; Tab closes and moves on.
- Focus stays on the trigger (or the search box) with `aria-activedescendant`. The list opens below, or above when there is no room.
- Each change fires a bubbling `pana-change` on the trigger with `{detail: {value}}`.
