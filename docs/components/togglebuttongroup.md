# ToggleButtonGroup

Connected ToggleButtons.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![togglebuttongroup light](../screenshots/togglebuttongroup-light.png) | ![togglebuttongroup dark](../screenshots/togglebuttongroup-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/togglebuttongroup/togglebuttongroup.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/togglebuttongroup/togglebuttongroup.css), [`components/togglebuttongroup/togglebuttongroup.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/togglebuttongroup/togglebuttongroup.js) |
| Requires | [ButtonGroup](buttongroup.md), [ToggleButton](togglebutton.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/togglebuttongroup.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/togglebuttongroup.html) |

## Spec

### Description

Connected buttons that keep their selected state. They can allow multiple selections, or one selection that can also be cleared.

### When to use and when not

#### Use when

Use it for related toolbar choices such as Bold / Italic / Underline, or a set of filters that can be turned on and off independently.

#### Use another component when

| Need | Use instead |
| --- | --- |
| One view or mode must always be selected; it is a radio group, not toggles. | [SegmentedControl](segmentedcontrol.md) |
| Connected actions that do not stay on. | [ButtonGroup](buttongroup.md) |
| Form choices. | [CheckboxList](checkboxlist.md) / [RadioList](radiolist.md) |

### Dependencies

- CSS: `components/togglebuttongroup/togglebuttongroup.css` (imports `components/buttongroup/buttongroup.css` and `components/togglebutton/togglebutton.css`); `components/icon/icon.css` and `components/iconbutton/iconbutton.css` for icon members.
- JS: `components/buttongroup/buttongroup.js` (roving focus), `components/togglebuttongroup/togglebuttongroup.js`.

### Example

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

### Variants and states

- `data-type="single"` (default) or `"multiple"`.
- `pana-button-group--vertical`, `--elevated` and `aria-disabled="true"` on the group, as ButtonGroup.
- Members: any ToggleButton, text or icon-only.

### Behavior and accessibility

- Manages `aria-pressed` across members and fires `pana-change` on the group with `{detail: {value}}` (`string | null` for single, `string[]` for multiple; from each button's `value`).
- Auto-attaches to `.pana-toggle-button-group`, or `PanaToggleButtonGroup.attach(el)`.
- With buttongroup.js the group is one tab stop with arrow-key roving. Keep `role="group"` and an `aria-label`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### ToggleButtonGroup

```html

<div class="gallery-stack">
  <small>Single picks one (click again to clear); multiple toggles each</small>
  <div class="gallery-example">
    <span>Single</span>
    <div class="gallery-row">
    <div class="pana-button-group pana-toggle-button-group" role="group" aria-label="View" data-type="single">
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="list"><span class="pana-toggle-button__label" data-label="List">List</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="board"><span class="pana-toggle-button__label" data-label="Board">Board</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="calendar"><span class="pana-toggle-button__label" data-label="Calendar">Calendar</span></button>
    </div>
    <small data-out="View">value: "list"</small>
    </div>
  </div>
  <div class="gallery-example">
    <span>Multiple</span>
    <div class="gallery-row">
    <div class="pana-button-group pana-toggle-button-group" role="group" aria-label="Format" data-type="multiple">
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="bold"><span class="pana-toggle-button__label" data-label="Bold">Bold</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="italic"><span class="pana-toggle-button__label" data-label="Italic">Italic</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="underline"><span class="pana-toggle-button__label" data-label="Underline">Underline</span></button>
    </div>
    <small data-out="Format">value: ["bold","underline"]</small>
    </div>
  </div>
  <div class="gallery-example">
    <span>Vertical</span>
    <div class="gallery-row" style="align-items:flex-start">
    <div class="pana-button-group pana-toggle-button-group pana-button-group--vertical" role="group" aria-label="Single select" data-type="single">
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="list"><span class="pana-toggle-button__label" data-label="List">List</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="grid"><span class="pana-toggle-button__label" data-label="Grid">Grid</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="board"><span class="pana-toggle-button__label" data-label="Board">Board</span></button>
    </div>
    <div class="pana-button-group pana-toggle-button-group pana-button-group--vertical" role="group" aria-label="Multi select" data-type="multiple">
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="active"><span class="pana-toggle-button__label" data-label="Active">Active</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="pending"><span class="pana-toggle-button__label" data-label="Pending">Pending</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="closed"><span class="pana-toggle-button__label" data-label="Closed">Closed</span></button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Icon only</span>
    <div class="gallery-row">
    <div class="pana-button-group pana-toggle-button-group" role="group" aria-label="View" data-type="single">
      <button type="button" class="pana-button pana-toggle-button pana-button--icon-only pana-icon-button" aria-pressed="true" value="list" aria-label="List view"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="left-to-right-list-bullet"><path d="M8 5.5L20 5.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"></path><path d="M8 12.5L20 12.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"></path><path d="M8 19.5L20 19.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"></path><path d="M4.375 5.5H4.25M4.5 5.5C4.5 5.63807 4.38807 5.75 4.25 5.75C4.11193 5.75 4 5.63807 4 5.5C4 5.36193 4.11193 5.25 4.25 5.25C4.38807 5.25 4.5 5.36193 4.5 5.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M4.375 12.5H4.25M4.5 12.5C4.5 12.6381 4.38807 12.75 4.25 12.75C4.11193 12.75 4 12.6381 4 12.5C4 12.3619 4.11193 12.25 4.25 12.25C4.38807 12.25 4.5 12.3619 4.5 12.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M4.375 19.5H4.25M4.5 19.5C4.5 19.6381 4.38807 19.75 4.25 19.75C4.11193 19.75 4 19.6381 4 19.5C4 19.3619 4.11193 19.25 4.25 19.25C4.38807 19.25 4.5 19.3619 4.5 19.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
      <button type="button" class="pana-button pana-toggle-button pana-button--icon-only pana-icon-button" aria-pressed="false" value="grid" aria-label="Grid view"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="grid-view"><path d="M3.88884 9.66294C4.39329 10 5.09552 10 6.49998 10C7.90445 10 8.60668 10 9.11113 9.66294C9.32951 9.51702 9.51701 9.32952 9.66292 9.11114C9.99998 8.60669 9.99998 7.90446 9.99998 6.5C9.99998 5.09554 9.99998 4.39331 9.66292 3.88886C9.51701 3.67048 9.32951 3.48298 9.11113 3.33706C8.60668 3 7.90445 3 6.49998 3C5.09552 3 4.39329 3 3.88884 3.33706C3.67046 3.48298 3.48296 3.67048 3.33705 3.88886C2.99998 4.39331 2.99998 5.09554 2.99998 6.5C2.99998 7.90446 2.99998 8.60669 3.33705 9.11114C3.48296 9.32952 3.67046 9.51702 3.88884 9.66294Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.8888 9.66294C15.3933 10 16.0955 10 17.5 10C18.9044 10 19.6067 10 20.1111 9.66294C20.3295 9.51702 20.517 9.32952 20.6629 9.11114C21 8.60669 21 7.90446 21 6.5C21 5.09554 21 4.39331 20.6629 3.88886C20.517 3.67048 20.3295 3.48298 20.1111 3.33706C19.6067 3 18.9044 3 17.5 3C16.0955 3 15.3933 3 14.8888 3.33706C14.6705 3.48298 14.483 3.67048 14.337 3.88886C14 4.39331 14 5.09554 14 6.5C14 7.90446 14 8.60669 14.337 9.11114C14.483 9.32952 14.6705 9.51702 14.8888 9.66294Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path><path d="M3.88884 20.6629C4.39329 21 5.09552 21 6.49998 21C7.90445 21 8.60668 21 9.11113 20.6629C9.32951 20.517 9.51701 20.3295 9.66292 20.1111C9.99998 19.6067 9.99998 18.9045 9.99998 17.5C9.99998 16.0955 9.99998 15.3933 9.66292 14.8889C9.51701 14.6705 9.32951 14.483 9.11113 14.3371C8.60668 14 7.90445 14 6.49998 14C5.09552 14 4.39329 14 3.88884 14.3371C3.67046 14.483 3.48296 14.6705 3.33705 14.8889C2.99998 15.3933 2.99998 16.0955 2.99998 17.5C2.99998 18.9045 2.99998 19.6067 3.33705 20.1111C3.48296 20.3295 3.67046 20.517 3.88884 20.6629Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.8888 20.6629C15.3933 21 16.0955 21 17.5 21C18.9044 21 19.6067 21 20.1111 20.6629C20.3295 20.517 20.517 20.3295 20.6629 20.1111C21 19.6067 21 18.9045 21 17.5C21 16.0955 21 15.3933 20.6629 14.8889C20.517 14.6705 20.3295 14.483 20.1111 14.3371C19.6067 14 18.9044 14 17.5 14C16.0955 14 15.3933 14 14.8888 14.3371C14.6705 14.483 14.483 14.6705 14.337 14.8889C14 15.3933 14 16.0955 14 17.5C14 18.9045 14 19.6067 14.337 20.1111C14.483 20.3295 14.6705 20.517 14.8888 20.6629Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
      <button type="button" class="pana-button pana-toggle-button pana-button--icon-only pana-icon-button" aria-pressed="false" value="board" aria-label="Board view"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="layout-three-column"><path d="M20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M8.5 2.5V21.5" stroke="currentColor" stroke-width="1.5"></path><path d="M15.5 2.5V21.5" stroke="currentColor" stroke-width="1.5"></path></svg></button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Sizes</span>
    <div class="gallery-row">
    <div class="pana-button-group pana-toggle-button-group" role="group" aria-label="Small" data-type="single">
      <button type="button" class="pana-button pana-toggle-button pana-button--sm" aria-pressed="true" value="day"><span class="pana-toggle-button__label" data-label="Day">Day</span></button>
      <button type="button" class="pana-button pana-toggle-button pana-button--sm" aria-pressed="false" value="week"><span class="pana-toggle-button__label" data-label="Week">Week</span></button>
    </div>
    <div class="pana-button-group pana-toggle-button-group" role="group" aria-label="Large" data-type="single">
      <button type="button" class="pana-button pana-toggle-button pana-button--lg" aria-pressed="true" value="day"><span class="pana-toggle-button__label" data-label="Day">Day</span></button>
      <button type="button" class="pana-button pana-toggle-button pana-button--lg" aria-pressed="false" value="week"><span class="pana-toggle-button__label" data-label="Week">Week</span></button>
    </div>
    </div>
  </div>
  <div class="gallery-example">
    <span>Vertical and disabled</span>
    <div class="gallery-row">
    <div class="pana-button-group pana-toggle-button-group pana-button-group--vertical" role="group" aria-label="Side" data-type="single">
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="top"><span class="pana-toggle-button__label" data-label="Top">Top</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="middle"><span class="pana-toggle-button__label" data-label="Middle">Middle</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="bottom"><span class="pana-toggle-button__label" data-label="Bottom">Bottom</span></button>
    </div>
    <div class="pana-button-group pana-toggle-button-group" role="group" aria-label="Locked" data-type="single" aria-disabled="true">
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="true" value="on"><span class="pana-toggle-button__label" data-label="On">On</span></button>
      <button type="button" class="pana-button pana-toggle-button" aria-pressed="false" value="off"><span class="pana-toggle-button__label" data-label="Off">Off</span></button>
    </div>
    </div>
  </div>
</div>
```
