# ButtonGroup

Gallery: [gallery/buttongroup.html](../../gallery/buttongroup.html)

## Description

ButtonGroup joins related actions into a single connected control.

## When to use and when not

### Use when

Use it when multiple buttons represent related choices or operations that belong together visually, such as Copy / Cut / Paste, Undo / Redo, or a primary action beside a menu of alternatives.

### Use another component when

| Need | Use instead |
| --- | --- |
| Connected buttons that stay on (formatting, single or multi choice). | [ToggleButtonGroup](../togglebuttongroup/README.md) |
| Pick one view or mode out of a few. | [SegmentedControl](../segmentedcontrol/README.md) |

## Dependencies

- CSS: `components/buttongroup/buttongroup.css` (imports `components/button/button.css`); add `components/iconbutton/iconbutton.css` and `components/icon/icon.css` for icon members.
- JS: `components/buttongroup/buttongroup.js` (optional, for one tab stop with arrow keys).

## Example

```html
<div class="pana-button-group" role="group" aria-label="Clipboard" data-pana-roving>
  <button type="button" class="pana-button pana-button--secondary">Copy</button>
  <button type="button" class="pana-button pana-button--secondary">Cut</button>
  <button type="button" class="pana-button pana-button--secondary">Paste</button>
</div>
```

## Variants and states

- `pana-button-group--vertical`: stacked.
- `pana-button-group--elevated`: shadowed surface.
- Members are plain Buttons and IconButtons, any variant or size; they keep their own states.
- Split button: a Button plus an icon-only dropdown arrow. In a horizontal group the icon-only segment stretches to the Button's height, so both segments match at `--sm`, md and `--lg`.
- `aria-disabled="true"` on the group dims the whole group.

## Behavior and accessibility

- Always `role="group"` with an `aria-label`.
- With the script (`data-pana-roving`, or `PanaButtonGroup.attach(el)`): the group is one tab stop; arrow keys move and wrap, Home/End jump. Without it each button is its own tab stop.
