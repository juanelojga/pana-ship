# Dropdown

Gallery: [gallery/dropdown.html](../../gallery/dropdown.html)

## Description

A button-triggered menu of actions for the current item or view. It can contain ordinary actions, checked choices, groups, and submenus; a three-dot button provides the More menu variant.

## When to use and when not

### Use when

Use to present action options as a next step in a process, or to offer contextual actions without cluttering the interface. Use it for an item’s Edit / Duplicate / Delete menu, a three-dot More menu, or a compact menu of view options.

### Use another component when

| Need | Use instead |
| --- | --- |
| Picking a value for a field; it shows the chosen value on the trigger. A Dropdown runs actions. | [Selector](../selector/README.md) |
| The same menu at the pointer on right-click; offer a Dropdown too. | [ContextMenu](../contextmenu/README.md) |
| Search across many commands. | [CommandPalette](../commandpalette/README.md) |
| Arbitrary content, not a list of actions. | [Popover](../popover/README.md) |
| Switching views that should stay visible. | [SegmentedControl](../segmentedcontrol/README.md) / [Tabs](../tabs/README.md) |

## Dependencies

- CSS: `components/dropdown/dropdown.css`, `components/button/button.css`, `components/icon/icon.css`; for the More menu also `components/iconbutton/iconbutton.css` and `components/tooltip/tooltip.css`.
- JS: `components/dropdown/dropdown.js`; `components/tooltip/tooltip.js` for the More menu's hover label.

## Example

```html
<button type="button" class="pana-button pana-button--secondary" id="actions">
  Actions <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
</button>

<button type="button" class="pana-button pana-button--ghost pana-icon-button" aria-label="More actions" id="more">
  <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="more-horizontal"><path d="M6.00449 12.5V12M18.0045 12.5V12M12.0045 12.5V12M7.00449 12.5C7.00449 11.9477 6.55677 11.5 6.00449 11.5C5.4522 11.5 5.00449 11.9477 5.00449 12.5C5.00449 13.0523 5.4522 13.5 6.00449 13.5C6.55677 13.5 7.00449 13.0523 7.00449 12.5ZM19.0045 12.5C19.0045 11.9477 18.5568 11.5 18.0045 11.5C17.4522 11.5 17.0045 11.9477 17.0045 12.5C17.0045 13.0523 17.4522 13.5 18.0045 13.5C18.5568 13.5 19.0045 13.0523 19.0045 12.5ZM13.0045 12.5C13.0045 11.9477 12.5568 11.5 12.0045 11.5C11.4522 11.5 11.0045 11.9477 11.0045 12.5C11.0045 13.0523 11.4522 13.5 12.0045 13.5C12.5568 13.5 13.0045 13.0523 13.0045 12.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
</button>

<script>
  PanaMenu.attach(document.getElementById('actions'), [
    {label: 'Edit'},
    {label: 'Duplicate'},
    {type: 'divider'},
    {label: 'Archive', disabled: true},
    {label: 'Delete', destructive: true}
  ], function (value, item) { console.log(value); });

  var more = document.getElementById('more');
  PanaMenu.attach(more, [{label: 'Open'}, {label: 'Assign to me'}, {type: 'divider'}, {label: 'Delete', destructive: true}],
    function (value) { console.log(value); }, {align: 'end'});
  PanaTooltip.attach(more, more.getAttribute('aria-label'));
</script>
```

Declarative alternative: `<button class="pana-button" data-pana-menu='[{"label":"Edit"},{"label":"Delete","destructive":true}]'>Actions</button>` plus `PanaMenu.init(document)`.

## Variants and states

- Items: `{label, value?, disabled?, destructive?}`; `{type: 'checkbox', label, checked?}` (stays open); `{type: 'radio-group', label?, items: [{label, value?, checked?}]}` (stays open); `{type: 'group', label?, items}`; `{type: 'divider'}`; `{label, items}` for a submenu.
- Rows: 32px, 28px next to a `pana-button--sm` trigger; `--destructive`; `aria-disabled="true"`.
- Alignment: `{align: 'end'}` (or `data-pana-menu-align="end"`) lines the menu's right edge up with the trigger, for trailing More buttons.
- More menu: ghost on cards, `pana-button--secondary` for a fill.
- Static preview markup: `pana-menu` > `pana-menu__item` (`pana-menu__label`), `pana-menu__divider`. Radii nest via `--pana-radius-menu` and `--pana-radius-menu-item`; never hard-code them.

## Behavior and accessibility

- `PanaMenu.attach(trigger, items, onSelect, options)` returns `{open, close, isOpen, setItems, el}`. `onSelect(value, item, event)`; the trigger also fires a bubbling `pana:select` with `{value, item}`.
- Click, Enter, Space or ArrowDown opens on the first row, ArrowUp on the last. Arrows wrap, Home/End and PageUp/PageDown jump, typing jumps by first letters. Enter/Space/click chooses; Escape closes and refocuses the trigger; Tab or an outside click closes.
- Submenus open on hover, click, Enter or ArrowRight; ArrowLeft or Escape returns to the row.
- The trigger gets `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`; rows are `menuitem` / `menuitemcheckbox` / `menuitemradio`. An icon-only trigger needs `aria-label` (it also names the menu).
- The menu opens 4px below, at least as wide as the trigger (min 160px), and flips above when there is no room.
