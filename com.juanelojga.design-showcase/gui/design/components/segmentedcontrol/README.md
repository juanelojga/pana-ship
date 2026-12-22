# SegmentedControl

Gallery: [gallery/segmentedcontrol.html](../../gallery/segmentedcontrol.html)

## Description

A segmented button group that allows users to make a single selection from a small set of mutually exclusive options.

## When to use and when not

### Use when

Use it for switching how the same content is displayed, such as Board, List, or Calendar. One option stays selected.

### Use another component when

| Need | Use instead |
| --- | --- |
| Navigating between different content panels or pages. | [Tabs](../tabs/README.md) |
| A form value submitted later. | [RadioList](../radiolist/README.md) |
| Formatting-style toggles, possibly multi-select. | [ToggleButtonGroup](../togglebuttongroup/README.md) |
| More options than fit comfortably in a compact segmented control. | [Selector](../selector/README.md) |

## Dependencies

- CSS: `components/segmentedcontrol/segmentedcontrol.css`; `components/icon/icon.css` for icons.
- JS: `components/segmentedcontrol/segmentedcontrol.js`.

## Example

```html
<div class="pana-segmented" role="radiogroup" aria-label="View">
  <button type="button" role="radio" class="pana-segmented__item" aria-checked="true" tabindex="0" data-value="board">Board</button>
  <button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1" data-value="list">List</button>
  <button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1" data-value="calendar">Calendar</button>
</div>

<script>
  document.querySelector('.pana-segmented').addEventListener('change', (e) => console.log(e.detail.value));
</script>
```

## Variants and states

- Sizes: `pana-segmented--sm` (24px items), md (28px), `--lg` (32px).
- `pana-segmented--fill`: segments share the full width equally.
- Icons: a `pana-icon` inside an item (14/16/18px by size); icon-only items need `aria-label`.
- Disabled items: `disabled` or `aria-disabled="true"`; skipped by the keys.
- Selected: `aria-checked="true"`; the JS adds a `pana-segmented__thumb` that glides between options.

## Behavior and accessibility

- Click, Arrow keys (RTL aware), Home/End move the selection with roving `tabindex`; fires `change` on the group with `detail.value` (`data-value` or the text).
- Groups added later: `PanaSegmented.bind(el)`.
- Reduced motion snaps the thumb; forced colors hides it and relies on the selected styling.
