# Icon

Gallery: [gallery/icon.html](../../gallery/icon.html)

## Description

A small visual symbol that reinforces an action, object, or concept beside text or inside a control. Pana uses the vendored Huge Icons free stroke-rounded set.

## When to use and when not

### Use when

Use it beside menu labels, in field adornments, or alongside row text to reinforce meaning—for example, a search symbol in a search field or a chevron beside a destination.

### Use another component when

| Need | Use instead |
| --- | --- |
| An icon that is itself a control. | [IconButton](../iconbutton/README.md) |
| A plain colored state dot. | [StatusDot](../statusdot/README.md) |
| A person or workspace. | [Avatar](../avatar/README.md) |

### Usage notes

- Use only the vendored Huge Icons set; do not hand-draw icons or introduce another library.
- Need an icon that is not vendored: add the SVG from `@hugeicons/core-free-icons` to `icons/hugeicons/` and its entry to `js/pana-icons.js`.

## Dependencies

- CSS: `components/icon/icon.css`.
- JS (optional): `js/pana-icons.js` for `PanaIcons.svg(name, cls)`.

## Example

```html
<svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>

<script src="js/pana-icons.js"></script>
<script>
  button.insertAdjacentHTML('afterbegin', PanaIcons.svg('add-01', 'pana-icon pana-icon--sm'));
</script>
```

## Variants and states

- Sizes: `pana-icon--xsm` (12px), `--sm` (16px), default md (20px), `--lg` (24px).
- Colors: inherits text color by default; `pana-icon--primary`, `--secondary`, `--disabled`, `--accent`, `--success`, `--warning`, `--error`.
- Always `viewBox="0 0 24 24"`, `fill="none"`, strokes in `currentColor`, and `data-icon="<name>"`.

## Behavior and accessibility

- Decorative icons get `aria-hidden="true"` (the default in the markup above).
- An icon that is the only content of a control needs a label on the control (see IconButton). A meaningful standalone icon gets `role="img"` and `aria-label` instead of `aria-hidden`.
