# ContextMenu

Gallery: [gallery/contextmenu.html](../../gallery/contextmenu.html)

## Description

A right-click context menu that appears at the cursor position.

## When to use and when not

### Use when

Use to provide contextual actions for specific elements or regions without cluttering the UI with visible buttons.

### Use another component when

| Need | Use instead |
| --- | --- |
| The visible, discoverable way to the same actions. Always offer one; a context menu alone is hidden. | [Dropdown](../dropdown/README.md) (More menu) |
| A primary action should stay visible. | [Button](../button/README.md) |

## Dependencies

- CSS: `components/contextmenu/contextmenu.css` (imports `components/dropdown/dropdown.css` for the menu rows). The example row also uses `components/list/list.css`.
- JS: `components/contextmenu/contextmenu.js`.

## Example

```html
<ul class="pana-list">
  <li class="pana-list__item" tabindex="0" aria-label="Ana Thomas"
      data-pana-context-menu='[{"label":"Reply"},{"label":"Forward"},{"type":"divider"},{"label":"Archive","disabled":true},{"label":"Delete","value":"delete","destructive":true}]'>
    <span class="pana-list__content">
      <span class="pana-list__title">Ana Thomas</span>
      <span class="pana-list__description">Right-click, long-press or Shift+F10</span>
    </span>
  </li>
</ul>

<script>
  // or, for a callback:
  // PanaContextMenu.attach(el, [{ label: 'Reply' }, { label: 'Delete', destructive: true }],
  //   (value, item, target) => console.log(value, target));
</script>
```

## Variants and states

- Item fields: `label`, optional `value` (defaults to the label), `destructive: true`, `disabled: true`; `{ "type": "divider" }` for a separator.
- Rows are Dropdown rows: `pana-menu__item`, `--destructive`, `pana-menu__divider`; disabled rows get `aria-disabled`.

## Behavior and accessibility

- `[data-pana-context-menu]` elements are wired on load; call `PanaContextMenu.init(root)` for content added later, or `PanaContextMenu.attach(el, items, onSelect)` for a callback `onSelect(value, item, target)`.
- Keyboard: the target must be focusable (`tabindex="0"`); Shift+F10 or the Menu key opens it at the element. Up/Down move, Enter/Space pick, Escape or Tab close and return focus.
- The menu is `role="menu"`, labelled by the target's `aria-label` (else "Actions"); it stays inside the viewport.
