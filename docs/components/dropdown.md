# Dropdown

A button that opens a menu of actions; the More menu variant opens it from a three-dot icon button.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![dropdown light](../screenshots/dropdown-light.png) | ![dropdown dark](../screenshots/dropdown-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/dropdown/dropdown.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/dropdown/dropdown.css), [`components/dropdown/dropdown.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/dropdown/dropdown.js) |
| Requires | [Button](button.md), [Icon](icon.md) |
| Used by | [ContextMenu](contextmenu.md), [OverflowList](overflowlist.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/dropdown.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/dropdown.html) |

## Spec

### Description

A button-triggered menu of actions for the current item or view. It can contain ordinary actions, checked choices, groups, and submenus; a three-dot button provides the More menu variant.

### When to use and when not

#### Use when

Use to present action options as a next step in a process, or to offer contextual actions without cluttering the interface. Use it for an item’s Edit / Duplicate / Delete menu, a three-dot More menu, or a compact menu of view options.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Picking a value for a field; it shows the chosen value on the trigger. A Dropdown runs actions. | [Selector](selector.md) |
| The same menu at the pointer on right-click; offer a Dropdown too. | [ContextMenu](contextmenu.md) |
| Search across many commands. | [CommandPalette](commandpalette.md) |
| Arbitrary content, not a list of actions. | [Popover](popover.md) |
| Switching views that should stay visible. | [SegmentedControl](segmentedcontrol.md) / [Tabs](tabs.md) |

### Dependencies

- CSS: `components/dropdown/dropdown.css`, `components/button/button.css`, `components/icon/icon.css`; for the More menu also `components/iconbutton/iconbutton.css` and `components/tooltip/tooltip.css`.
- JS: `components/dropdown/dropdown.js`; `components/tooltip/tooltip.js` for the More menu's hover label.

### Example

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

### Variants and states

- Items: `{label, value?, disabled?, destructive?}`; `{type: 'checkbox', label, checked?}` (stays open); `{type: 'radio-group', label?, items: [{label, value?, checked?}]}` (stays open); `{type: 'group', label?, items}`; `{type: 'divider'}`; `{label, items}` for a submenu.
- Rows: 32px, 28px next to a `pana-button--sm` trigger; `--destructive`; `aria-disabled="true"`.
- Alignment: `{align: 'end'}` (or `data-pana-menu-align="end"`) lines the menu's right edge up with the trigger, for trailing More buttons.
- More menu: ghost on cards, `pana-button--secondary` for a fill.
- Static preview markup: `pana-menu` > `pana-menu__item` (`pana-menu__label`), `pana-menu__divider`. Radii nest via `--pana-radius-menu` and `--pana-radius-menu-item`; never hard-code them.

### Behavior and accessibility

- `PanaMenu.attach(trigger, items, onSelect, options)` returns `{open, close, isOpen, setItems, el}`. `onSelect(value, item, event)`; the trigger also fires a bubbling `pana:select` with `{value, item}`.
- Click, Enter, Space or ArrowDown opens on the first row, ArrowUp on the last. Arrows wrap, Home/End and PageUp/PageDown jump, typing jumps by first letters. Enter/Space/click chooses; Escape closes and refocuses the trigger; Tab or an outside click closes.
- Submenus open on hover, click, Enter or ArrowRight; ArrowLeft or Escape returns to the row.
- The trigger gets `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`; rows are `menuitem` / `menuitemcheckbox` / `menuitemradio`. An icon-only trigger needs `aria-label` (it also names the menu).
- The menu opens 4px below, at least as wide as the trigger (min 160px), and flips above when there is no room.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Dropdown Menu

#### Ghost icon button with three dots: the same menu, for cards and rows where a labelled button would be too loud

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--ghost pana-icon-button" aria-label="More actions" id="more"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="more-horizontal"><path d="M6.00449 12.5V12M18.0045 12.5V12M12.0045 12.5V12M7.00449 12.5C7.00449 11.9477 6.55677 11.5 6.00449 11.5C5.4522 11.5 5.00449 11.9477 5.00449 12.5C5.00449 13.0523 5.4522 13.5 6.00449 13.5C6.55677 13.5 7.00449 13.0523 7.00449 12.5ZM19.0045 12.5C19.0045 11.9477 18.5568 11.5 18.0045 11.5C17.4522 11.5 17.0045 11.9477 17.0045 12.5C17.0045 13.0523 17.4522 13.5 18.0045 13.5C18.5568 13.5 19.0045 13.0523 19.0045 12.5ZM13.0045 12.5C13.0045 11.9477 12.5568 11.5 12.0045 11.5C11.4522 11.5 11.0045 11.9477 11.0045 12.5C11.0045 13.0523 11.4522 13.5 12.0045 13.5C12.5568 13.5 13.0045 13.0523 13.0045 12.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
</div>
```

> 

### Dropdown Menu Checkbox Item (`dropdownmenucheckboxitem`)

```html

<div class="gallery-stack">
  <div class="gallery-example">
    <span>Static</span>
    <div class="pana-menu" role="menu" aria-label="Static preview" style="width:220px">
      <div class="pana-menu__item" role="menuitemcheckbox" aria-checked="true" tabindex="-1"><span class="pana-menu__label">Due dates</span><span class="pana-menu__checkbox" aria-hidden="true"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span></div>
      <div class="pana-menu__item" role="menuitemcheckbox" aria-checked="false" tabindex="-1"><span class="pana-menu__label">Avatars</span><span class="pana-menu__checkbox" aria-hidden="true"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span></div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Live: click or Space toggles and the menu stays open</span>
    <div class="gallery-row">
      <button type="button" class="pana-button pana-button--secondary" id="live">View options <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <p class="gallery-note" id="out"></p>
  </div>
</div>
```

### Dropdown Menu Divider (`dropdownmenudivider`)

```html

<div class="gallery-stack">
  <div class="gallery-example">
    <span>Static</span>
    <div class="pana-menu" role="menu" aria-label="Static preview" style="width:220px">
      <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Edit</span></div>
      <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Duplicate</span></div>
      <div class="pana-menu__divider" role="separator"></div>
      <div class="pana-menu__item pana-menu__item--destructive" role="menuitem" tabindex="-1"><span class="pana-menu__label">Delete</span></div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Live: a divider splits the rows</span>
    <div class="gallery-row">
      <button type="button" class="pana-button pana-button--secondary" id="live">View options <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <p class="gallery-note" id="out"></p>
  </div>
</div>
```

### Dropdown Menu Group (`dropdownmenugroup`)

```html

<div class="gallery-stack">
  <div class="gallery-example">
    <span>Static</span>
    <div class="pana-menu" role="menu" aria-label="Static preview" style="width:220px">
      <div class="pana-menu__group" role="group" aria-label="File">
        <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">New file</span></div>
        <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Open…</span></div>
      </div>
      <div class="pana-menu__divider" role="separator"></div>
      <div class="pana-menu__group" role="group" aria-label="Share">
        <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Copy link</span></div>
        <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Invite people</span></div>
      </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Live: two named groups, split by a divider</span>
    <div class="gallery-row">
      <button type="button" class="pana-button pana-button--secondary" id="live">View options <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <p class="gallery-note" id="out"></p>
  </div>
</div>
```

### Dropdown Menu Item (`dropdownmenuitem`)

```html

<div class="gallery-stack">
  <div class="gallery-example">
    <span>Static</span>
    <div class="pana-menu" role="menu" aria-label="Static preview" style="width:220px">
      <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Edit</span></div>
      <div class="pana-menu__item" role="menuitem" tabindex="-1" aria-disabled="true"><span class="pana-menu__label">Archive</span></div>
      <div class="pana-menu__item pana-menu__item--destructive" role="menuitem" tabindex="-1"><span class="pana-menu__label">Delete</span></div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Live: plain, disabled and destructive rows; choosing closes the menu</span>
    <div class="gallery-row">
      <button type="button" class="pana-button pana-button--secondary" id="live">View options <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <p class="gallery-note" id="out"></p>
  </div>
</div>
```

### Dropdown Menu Radio Group (`dropdownmenuradiogroup`)

```html

<div class="gallery-stack">
  <div class="gallery-example">
    <span>Static</span>
    <div class="pana-menu" role="menu" aria-label="Static preview" style="width:220px">
      <div class="pana-menu__group" role="group" aria-label="Density">
        <div class="pana-menu__item" role="menuitemradio" aria-checked="false" tabindex="-1"><span class="pana-menu__label">Compact</span><span class="pana-menu__radio" aria-hidden="true"></span></div>
        <div class="pana-menu__item" role="menuitemradio" aria-checked="true" tabindex="-1"><span class="pana-menu__label">Balanced</span><span class="pana-menu__radio" aria-hidden="true"></span></div>
        <div class="pana-menu__item" role="menuitemradio" aria-checked="false" tabindex="-1"><span class="pana-menu__label">Comfortable</span><span class="pana-menu__radio" aria-hidden="true"></span></div>
      </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Live: one choice per group; picking stays open</span>
    <div class="gallery-row">
      <button type="button" class="pana-button pana-button--secondary" id="live">View options <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <p class="gallery-note" id="out"></p>
  </div>
</div>
```

### Dropdown Menu Radio Item (`dropdownmenuradioitem`)

```html

<div class="gallery-stack">
  <div class="gallery-example">
    <span>Static</span>
    <div class="pana-menu" role="menu" aria-label="Static preview" style="width:220px">
        <div class="pana-menu__item" role="menuitemradio" aria-checked="false" tabindex="-1"><span class="pana-menu__label">Compact</span><span class="pana-menu__radio" aria-hidden="true"></span></div>
        <div class="pana-menu__item" role="menuitemradio" aria-checked="true" tabindex="-1"><span class="pana-menu__label">Balanced</span><span class="pana-menu__radio" aria-hidden="true"></span></div>
        <div class="pana-menu__item" role="menuitemradio" aria-checked="false" aria-disabled="true" tabindex="-1"><span class="pana-menu__label">Spacious</span><span class="pana-menu__radio" aria-hidden="true"></span></div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Live: unchecked, checked and disabled radio rows</span>
    <div class="gallery-row">
      <button type="button" class="pana-button pana-button--secondary" id="live">View options <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <p class="gallery-note" id="out"></p>
  </div>
</div>
```

### Dropdown Menu Submenu (`dropdownmenusubmenu`)

```html

<div class="gallery-stack">
  <div class="gallery-example">
    <span>Static</span>
    <div class="pana-menu" role="menu" aria-label="Static preview" style="width:220px; margin-bottom:var(--pana-space-8)">
      <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Group by</span></div>
      <div class="pana-menu__item" role="menuitem" tabindex="-1" aria-haspopup="menu" aria-expanded="true"><span class="pana-menu__label">Sort by</span><svg class="pana-icon pana-icon--sm pana-menu__chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-right-01"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>
        <div class="pana-menu pana-menu--sub" role="menu" aria-label="Sort by">
        <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Due date</span></div>
        <div class="pana-menu__item" role="menuitem" tabindex="-1"><span class="pana-menu__label">Title</span></div>
        </div>
      </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Live: hover or ArrowRight opens Sort by, ArrowLeft goes back</span>
    <div class="gallery-row">
      <button type="button" class="pana-button pana-button--secondary" id="live">View options <svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <p class="gallery-note" id="out"></p>
  </div>
</div>
```
