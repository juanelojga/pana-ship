# ButtonGroup

Connected buttons with a shared surface.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![buttongroup light](../screenshots/buttongroup-light.png) | ![buttongroup dark](../screenshots/buttongroup-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/buttongroup/buttongroup.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/buttongroup/buttongroup.css), [`components/buttongroup/buttongroup.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/buttongroup/buttongroup.js) |
| Requires | [Button](button.md) |
| Used by | [ToggleButtonGroup](togglebuttongroup.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/buttongroup.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/buttongroup.html) |

## Spec

### Description

ButtonGroup joins related actions into a single connected control.

### When to use and when not

#### Use when

Use it when multiple buttons represent related choices or operations that belong together visually, such as Copy / Cut / Paste, Undo / Redo, or a primary action beside a menu of alternatives.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Connected buttons that stay on (formatting, single or multi choice). | [ToggleButtonGroup](togglebuttongroup.md) |
| Pick one view or mode out of a few. | [SegmentedControl](segmentedcontrol.md) |

### Dependencies

- CSS: `components/buttongroup/buttongroup.css` (imports `components/button/button.css`); add `components/iconbutton/iconbutton.css` and `components/icon/icon.css` for icon members.
- JS: `components/buttongroup/buttongroup.js` (optional, for one tab stop with arrow keys).

### Example

```html
<div class="pana-button-group" role="group" aria-label="Clipboard" data-pana-roving>
  <button type="button" class="pana-button pana-button--secondary">Copy</button>
  <button type="button" class="pana-button pana-button--secondary">Cut</button>
  <button type="button" class="pana-button pana-button--secondary">Paste</button>
</div>
```

### Variants and states

- `pana-button-group--vertical`: stacked.
- `pana-button-group--elevated`: shadowed surface.
- Members are plain Buttons and IconButtons, any variant or size; they keep their own states.
- Split button: a Button plus an icon-only dropdown arrow. In a horizontal group the icon-only segment stretches to the Button's height, so both segments match at `--sm`, md and `--lg`.
- `aria-disabled="true"` on the group dims the whole group.

### Behavior and accessibility

- Always `role="group"` with an `aria-label`.
- With the script (`data-pana-roving`, or `PanaButtonGroup.attach(el)`): the group is one tab stop; arrow keys move and wrap, Home/End jump. Without it each button is its own tab stop.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### ButtonGroup

```html

<div class="gallery-stack">
  <small>One tab stop; arrow keys move between buttons</small>
  <div class="gallery-example">
    <span>Basic</span>
    <div class="gallery-row">
    <div class="pana-button-group" role="group" aria-label="Clipboard" data-pana-roving="">
      <button type="button" class="pana-button pana-button--secondary">Copy</button>
      <button type="button" class="pana-button pana-button--secondary">Cut</button>
      <button type="button" class="pana-button pana-button--secondary">Paste</button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Floating</span>
    <div class="gallery-row">
    <div class="pana-button-group pana-button-group--elevated" role="group" aria-label="Zoom" data-pana-roving="">
      <button type="button" class="pana-button pana-button--secondary">Zoom out</button>
      <button type="button" class="pana-button pana-button--secondary">Reset</button>
      <button type="button" class="pana-button pana-button--secondary">Zoom in</button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Primary</span>
    <div class="gallery-row">
    <div class="pana-button-group" role="group" aria-label="Publish" data-pana-roving="">
      <button type="button" class="pana-button pana-button--primary">Save</button>
      <button type="button" class="pana-button pana-button--primary">Publish</button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Split button (sm, md, lg: both segments share one height)</span>
    <div class="gallery-row">
    <div class="pana-button-group" role="group" aria-label="Approve action" data-pana-roving="">
      <button type="button" class="pana-button pana-button--primary pana-button--sm">Allow once</button>
      <button type="button" class="pana-button pana-button--primary pana-button--sm pana-button--icon-only pana-icon-button" aria-label="Allow options"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <div class="pana-button-group" role="group" aria-label="Approve action" data-pana-roving="">
      <button type="button" class="pana-button pana-button--primary">Allow once</button>
      <button type="button" class="pana-button pana-button--primary pana-button--icon-only pana-icon-button" aria-label="Allow options"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    <div class="pana-button-group" role="group" aria-label="Approve action" data-pana-roving="">
      <button type="button" class="pana-button pana-button--primary pana-button--lg">Allow once</button>
      <button type="button" class="pana-button pana-button--primary pana-button--lg pana-button--icon-only pana-icon-button" aria-label="Allow options"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Ghost and destructive</span>
    <div class="gallery-row">
    <div class="pana-button-group" role="group" aria-label="View" data-pana-roving="">
      <button type="button" class="pana-button pana-button--ghost">Day</button>
      <button type="button" class="pana-button pana-button--ghost">Week</button>
      <button type="button" class="pana-button pana-button--ghost">Month</button>
    </div>
    <div class="pana-button-group" role="group" aria-label="Danger" data-pana-roving="">
      <button type="button" class="pana-button pana-button--destructive">Archive</button>
      <button type="button" class="pana-button pana-button--destructive">Delete</button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Sizes</span>
    <div class="gallery-row">
    <div class="pana-button-group" role="group" aria-label="Small" data-pana-roving="">
      <button type="button" class="pana-button pana-button--secondary pana-button--sm">Small</button>
      <button type="button" class="pana-button pana-button--secondary pana-button--sm">Group</button>
    </div>
    <div class="pana-button-group" role="group" aria-label="Large" data-pana-roving="">
      <button type="button" class="pana-button pana-button--secondary pana-button--lg">Large</button>
      <button type="button" class="pana-button pana-button--secondary pana-button--lg">Group</button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Vertical, elevated, disabled</span>
    <div class="gallery-row">
    <div class="pana-button-group pana-button-group--vertical" role="group" aria-label="Vertical" data-pana-roving="">
      <button type="button" class="pana-button pana-button--secondary">Top</button>
      <button type="button" class="pana-button pana-button--secondary">Middle</button>
      <button type="button" class="pana-button pana-button--secondary">Bottom</button>
    </div>
    <div class="pana-button-group pana-button-group--elevated" role="group" aria-label="Elevated" data-pana-roving="">
      <button type="button" class="pana-button pana-button--secondary">Undo</button>
      <button type="button" class="pana-button pana-button--secondary">Redo</button>
    </div>
    <div class="pana-button-group" role="group" aria-label="Disabled" aria-disabled="true" data-pana-roving="">
      <button type="button" class="pana-button pana-button--secondary">Off</button>
      <button type="button" class="pana-button pana-button--secondary">Group</button>
    </div>
    </div>
  </div>
</div>
```
