# RadioList

Gallery: [gallery/radiolist.html](../../gallery/radiolist.html)

## Description

A labelled set of visible options where the person can select only one at a time.

## When to use and when not

### Use when

Use it for a small set of mutually exclusive form choices, such as delivery speed, billing frequency, or an export format that the person should compare side by side.

### Use another component when

| Need | Use instead |
| --- | --- |
| A short list needs a compact popup rather than visible options. | [Selector](../selector/README.md) |
| Switching a view or mode immediately, not a form value. | [SegmentedControl](../segmentedcontrol/README.md) |
| Several options can be on. | [CheckboxList](../checkboxlist/README.md) |
| Options that need rich content (plans with prices and features). | [Card](../card/README.md) with `pana-card--selectable` |
| Settings-style single choice that applies immediately. | [List](../list/README.md) choice rows |

## Dependencies

- CSS: `components/radiolist/radiolist.css`, `components/textinput/textinput.css` (Field label, description, status). No JS.

## Example

```html
<div class="pana-field" role="radiogroup" aria-labelledby="pl">
  <div class="pana-field__labels"><span class="pana-field__label" id="pl">Plan</span></div>
  <div class="pana-radio-list">
    <label class="pana-radio-list__item">
      <input type="radio" class="pana-radio" name="plan" value="free" checked>
      <span class="pana-radio-list__content">
        <span class="pana-radio-list__label">Free</span>
        <span class="pana-radio-list__description">Up to 3 projects</span>
      </span>
    </label>
    <label class="pana-radio-list__item">
      <input type="radio" class="pana-radio" name="plan" value="pro">
      <span class="pana-radio-list__content">
        <span class="pana-radio-list__label">Pro</span>
        <span class="pana-radio-list__description">Unlimited projects</span>
      </span>
    </label>
  </div>
</div>
```

## Variants and states

- Orientation: vertical (default), `pana-radio-list--horizontal`.
- Radio size: md 24px (default), `pana-radio--sm` 20px.
- End content: any element after `__content` inside the item (a price).
- Status: `pana-field__status pana-field__status--detached pana-field__status--error` after the list, with `aria-invalid` on the group.
- Disabled: `disabled` on the input (row content dims).

## Behavior and accessibility

- Native radios: Tab enters the group, arrow keys move and select. Hover tints the whole row.
- `role="radiogroup"` on the field with `aria-labelledby` the label; add `aria-required` when required.
