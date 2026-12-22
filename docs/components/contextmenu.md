# ContextMenu

The Dropdown menu, opened at the pointer on right-click, long-press, Shift+F10 or the Menu key.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![contextmenu light](../screenshots/contextmenu-light.png) | ![contextmenu dark](../screenshots/contextmenu-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/contextmenu/contextmenu.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/contextmenu/contextmenu.css), [`components/contextmenu/contextmenu.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/contextmenu/contextmenu.js) |
| Requires | [Dropdown](dropdown.md), [List](list.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/contextmenu.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/contextmenu.html) |

## Spec

### Description

A right-click context menu that appears at the cursor position.

### When to use and when not

#### Use when

Use to provide contextual actions for specific elements or regions without cluttering the UI with visible buttons.

#### Use another component when

| Need | Use instead |
| --- | --- |
| The visible, discoverable way to the same actions. Always offer one; a context menu alone is hidden. | [Dropdown](dropdown.md) (More menu) |
| A primary action should stay visible. | [Button](button.md) |

### Dependencies

- CSS: `components/contextmenu/contextmenu.css` (imports `components/dropdown/dropdown.css` for the menu rows). The example row also uses `components/list/list.css`.
- JS: `components/contextmenu/contextmenu.js`.

### Example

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

### Variants and states

- Item fields: `label`, optional `value` (defaults to the label), `destructive: true`, `disabled: true`; `{ "type": "divider" }` for a separator.
- Rows are Dropdown rows: `pana-menu__item`, `--destructive`, `pana-menu__divider`; disabled rows get `aria-disabled`.

### Behavior and accessibility

- `[data-pana-context-menu]` elements are wired on load; call `PanaContextMenu.init(root)` for content added later, or `PanaContextMenu.attach(el, items, onSelect)` for a callback `onSelect(value, item, target)`.
- Keyboard: the target must be focusable (`tabindex="0"`); Shift+F10 or the Menu key opens it at the element. Up/Down move, Enter/Space pick, Escape or Tab close and return focus.
- The menu is `role="menu"`, labelled by the target's `aria-label` (else "Actions"); it stays inside the viewport.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### ContextMenu

#### On a row

```html

<ul class="pana-list" role="list" style="width:360px"><li aria-label="Ana Thomas" data-pana-context-menu="[{&quot;label&quot;:&quot;Reply&quot;},{&quot;label&quot;:&quot;Forward&quot;},{&quot;label&quot;:&quot;Mark as unread&quot;},{&quot;type&quot;:&quot;divider&quot;},{&quot;label&quot;:&quot;Archive&quot;,&quot;disabled&quot;:true},{&quot;label&quot;:&quot;Delete&quot;,&quot;destructive&quot;:true}]" class="pana-list__item" tabindex="0"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="AN"><span class="pana-avatar__initials">AN</span></span></span><span class="pana-list__content"><span class="pana-list__title">Ana Thomas</span><span class="pana-list__description">Right-click, long-press or Shift+F10</span></span><span class="pana-list__end">9:30 AM</span></li></ul>
```
