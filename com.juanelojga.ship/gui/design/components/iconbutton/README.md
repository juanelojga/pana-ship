# IconButton

Gallery: [gallery/iconbutton.html](../../gallery/iconbutton.html)

## Description

A button that shows only an icon with no visible text.
## When to use and when not

### Use when

Use IconButton in toolbars, table rows, and compact UI where space is tight and the icon is universally understood.

### Use another component when

| Need | Use instead |
| --- | --- |
| An action needs a visible text label to be understood. | [Button](../button/README.md) |
| An icon button that stays on (bold, pin). | [ToggleButton](../togglebutton/README.md) (icon-only) |
| The small "i" help button next to a label. | [InfoTip](../infotip/README.md) |
| An icon button opens a menu of actions. | [Dropdown](../dropdown/README.md) More menu |

## Dependencies

- CSS: `components/iconbutton/iconbutton.css` (imports `components/button/button.css`), `components/icon/icon.css`; `components/tooltip/tooltip.css` for the hover label.
- JS: `components/tooltip/tooltip.js` (optional, for the hover/focus label).

## Example

```html
<button type="button" class="pana-button pana-button--ghost pana-icon-button" aria-label="Sort" id="sort">
  <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="sorting-01"><path d="M11.0001 8L19.0001 8.00006" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M11.0001 12H16.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M11.0001 16H14.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M11.0001 4H21.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M5.5 21V3M5.5 21C4.79977 21 3.49153 19.0057 3 18.5M5.5 21C6.20023 21 7.50847 19.0057 8 18.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
</button>

<script>
  var b = document.getElementById('sort');
  PanaTooltip.attach(b, b.getAttribute('aria-label'));
</script>
```

## Variants and states

- Variants: any Button variant (`pana-button--primary`, `--secondary`, `--ghost`, `--destructive`).
- One size and shape: 32px rounded square, control radius (8px); a pill circle only on a large primary. Button size modifiers are ignored on purpose. `pana-icon-button--round` makes it circular (sheet and dialog close buttons).
- `pana-button--icon-only` is an alias of `pana-icon-button`.
- States are the Button's: hover, pressed, focus ring, `aria-disabled="true"`, `aria-busy="true"`.

## Behavior and accessibility

- There is no visible text, so `aria-label` is required.
- The tooltip repeats the label for sighted users on hover and focus; it is not added again as a description.
