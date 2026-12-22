# ToggleButtonGroup

Gallery: [gallery/togglebuttongroup.html](../../gallery/togglebuttongroup.html)

## Description

Connected buttons that keep their selected state. They can allow multiple selections, or one selection that can also be cleared.

## When to use and when not

### Use when

Use it for related toolbar choices such as Bold / Italic / Underline, or a set of filters that can be turned on and off independently.

### Use another component when

| Need | Use instead |
| --- | --- |
| One view or mode must always be selected; it is a radio group, not toggles. | [SegmentedControl](../segmentedcontrol/README.md) |
| Connected actions that do not stay on. | [ButtonGroup](../buttongroup/README.md) |
| Form choices. | [CheckboxList](../checkboxlist/README.md) / [RadioList](../radiolist/README.md) |

## Dependencies

- CSS: `components/togglebuttongroup/togglebuttongroup.css` (imports `components/buttongroup/buttongroup.css` and `components/togglebutton/togglebutton.css`); `components/icon/icon.css` and `components/iconbutton/iconbutton.css` for icon members.
- JS: `components/buttongroup/buttongroup.js` (roving focus), `components/togglebuttongroup/togglebuttongroup.js`.

## Example

```html
<div class="pana-button-group pana-toggle-button-group" role="group" aria-label="View" data-type="single">
  <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="list">
    <span class="pana-toggle-button__label" data-label="List">List</span></button>
  <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="board">
    <span class="pana-toggle-button__label" data-label="Board">Board</span></button>
</div>

<script>
  document.querySelector('.pana-toggle-button-group').addEventListener('pana-change', (e) => console.log(e.detail.value));
</script>
```

## Variants and states

- `data-type="single"` (default) or `"multiple"`.
- `pana-button-group--vertical`, `--elevated` and `aria-disabled="true"` on the group, as ButtonGroup.
- Members: any ToggleButton, text or icon-only.

## Behavior and accessibility

- Manages `aria-pressed` across members and fires `pana-change` on the group with `{detail: {value}}` (`string | null` for single, `string[]` for multiple; from each button's `value`).
- Auto-attaches to `.pana-toggle-button-group`, or `PanaToggleButtonGroup.attach(el)`.
- With buttongroup.js the group is one tab stop with arrow-key roving. Keep `role="group"` and an `aria-label`.
