# CheckboxList

Gallery: [gallery/checkboxlist.html](../../gallery/checkboxlist.html)

## Description

A labelled set of visible choices where the person can select more than one option.

## When to use and when not

### Use when

Use it for a visible set of choices that can be combined, such as preferred contact methods, included report sections, or several filter categories.

### Use another component when

| Need | Use instead |
| --- | --- |
| Exactly one option. | [RadioList](../radiolist/README.md) |
| Many options, or too little room, so they live in a dropdown. | [MultiSelector](../multiselector/README.md) |
| A single option. | [Checkbox](../checkbox/README.md) |
| Multi-select formatting-style buttons in a toolbar. | [ToggleButtonGroup](../togglebuttongroup/README.md) |

## Dependencies

- CSS: `components/checkboxlist/checkboxlist.css`, `components/checkbox/checkbox.css`, `components/textinput/textinput.css` (Field). No JS.

## Example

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

## Variants and states

- `pana-checkbox-list--divided`: separators between rows.
- `pana-checkbox-list--compact`: tighter rows (space-1 block padding).
- Group description and status come from Field (`pana-field__description`, `pana-field__status--detached`).
- Disabled row: `aria-disabled="true"` on its input (stays focusable); the label goes text-disabled.

## Behavior and accessibility

- Native checkboxes: Tab moves between them, Space toggles.
- Keep `role="group"` with `aria-labelledby` pointing at the field label.
