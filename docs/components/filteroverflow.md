# FilterOverflow

The filter row of the table-filter template that folds filters into a "More" menu when space runs out.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![filteroverflow light](../screenshots/filteroverflow-light.png) | ![filteroverflow dark](../screenshots/filteroverflow-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/filteroverflow/filteroverflow.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/filteroverflow/filteroverflow.css), [`components/filteroverflow/filteroverflow.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/filteroverflow/filteroverflow.js) |
| Requires | [BottomSheet](bottomsheet.md), [Button](button.md), [Icon](icon.md), [OverflowList](overflowlist.md), [Popover](popover.md), [Selector](selector.md), [ToggleButton](togglebutton.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/filteroverflow.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/filteroverflow.html) |

## Spec

### Description

A filter row that keeps the controls that fit visible and moves the rest behind a “+N” button. Hidden filters remain usable in a popover or compact-screen sheet.

### When to use and when not

#### Use when

Use it for a table’s filter bar when controls such as Status, Assignee, and Due date cannot all fit on a narrow screen.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A row of non-filter items, such as tokens or badges, needs overflow handling. | [OverflowList](overflowlist.md) |
| The row contains page actions rather than filters. | [Button](button.md) and [Dropdown](dropdown.md) |

### Dependencies

- CSS: `components/filteroverflow/filteroverflow.css`, `components/overflowlist/overflowlist.css`, `components/popover/popover.css`, `components/bottomsheet/bottomsheet.css`, `components/button/button.css`, `components/togglebutton/togglebutton.css`, `components/selector/selector.css`, `components/icon/icon.css`.
- JS: `components/overflowlist/overflowlist.js`, `components/bottomsheet/bottomsheet.js`, `components/selector/selector.js`, `components/togglebutton/togglebutton.js`, `components/filteroverflow/filteroverflow.js`.

### Example

```html
<div class="pana-overflow-list" style="--pana-overflow-gap:8px">
  <div class="pana-selector pana-selector--sm pana-filter-chrome" style="flex-shrink:0">
    <button id="fs-status" class="pana-selector__value pana-filter-label-empty" type="button" role="combobox" aria-label="Status filter"><span>Status</span></button>
    <svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
  </div>
  <button type="button" class="pana-button pana-button--ghost pana-button--sm pana-toggle-button pana-filter-chrome pana-filter-surface pana-filter-label-empty"
          aria-pressed="false" data-label="Unassigned" style="flex-shrink:0"><span class="pana-toggle-button__label">Unassigned</span></button>
  <button type="button" class="pana-button pana-button--ghost pana-button--sm pana-toggle-button pana-filter-chrome pana-filter-surface pana-filter-label-empty"
          aria-pressed="false" data-label="Overdue only" style="flex-shrink:0"><span class="pana-toggle-button__label">Overdue only</span></button>
  <button type="button" class="pana-button pana-button--ghost pana-button--sm pana-filter-chrome pana-filter-surface"
          data-overflow-indicator data-filter-overflow data-label="+{n}"></button>
</div>

<script>
  var b = document.getElementById('fs-status');
  PanaSelector.attach(b, [{value: 'open', label: 'Open'}, {value: 'done', label: 'Done'}], null, function (v, o) {
    var f = b.closest('.pana-selector');
    f.classList.add('pana-filter-fill'); f.classList.remove('pana-filter-surface');
    b.classList.replace('pana-filter-label-empty', 'pana-filter-label-value');
    b.firstChild.textContent = 'Status is ' + o.label;
  });
</script>
```

### Variants and states

- Chrome: `pana-filter-chrome` (1px border-strong, element radius); `pana-filter-surface` for an unset filter, `pana-filter-fill` for a set one; `pana-filter-label-empty` (secondary) / `pana-filter-label-value`.
- Panel: a popover below the trigger, end-aligned, 280px, controls stretched to its width. Compact surfaces (480 px and below) use a hug BottomSheet.
- The indicator text comes from `data-label` (`{n}` is the hidden count); it is labelled and tooltipped "N more filters".

### Behavior and accessibility

- Clicking the `[data-filter-overflow]` indicator moves the hidden clauses into the panel and moves them back to their slots on close, so each filter is one control with one state.
- Selectors and other layers opened inside the panel nest instead of closing it.
- Escape closes the panel (or sheet) and returns focus to the indicator. Each filter keeps its own `aria-label`.

Nested Selector, MultiSelector, and Popover menus stay inside the overflow panel while it is open. Dismissing the panel closes those menus before restoring the controls. The trigger updates `aria-expanded` and emits a bubbling `pana-filter-overflow-close` after restoration.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### FilterOverflow

#### Filter row in a resizable card (drag the corner; click +N to open the folded clauses)

```html

<div class="pana-card" style="--pana-card-padding:8px;resize:horizontal;overflow:hidden;width:460px;min-width:160px;max-width:100%"><div class="pana-overflow-list" style="--pana-overflow-gap:8px" id="frow"><div class="pana-selector pana-selector--sm pana-filter-chrome" style="flex-shrink:0"><button id="fs-status" class="pana-selector__value pana-filter-label-empty" type="button" role="combobox" aria-label="Status filter"><span>Status</span></button><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-selector pana-selector--sm pana-filter-chrome" style="flex-shrink:0"><button id="fs-pri" class="pana-selector__value pana-filter-label-empty" type="button" role="combobox" aria-label="Priority filter"><span>Priority</span></button><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-multi-selector pana-multi-selector--sm" style="flex-shrink:0"><button class="pana-multi-selector__trigger" id="fs-tech" type="button" aria-label="Technician filter" data-placeholder="Technician" data-options="[&quot;Ana Ruiz&quot;,&quot;Ben Ito&quot;,&quot;Cara Diaz&quot;,&quot;Dev Patel&quot;]" data-value="[]"></button></div><div class="pana-multi-selector pana-multi-selector--sm" style="flex-shrink:0"><button class="pana-multi-selector__trigger" id="fs-cust" type="button" aria-label="Customer filter" data-placeholder="Customer" data-options="[&quot;Acme Labs&quot;,&quot;Birch Dental&quot;,&quot;Cedar Foods&quot;]" data-value="[]"></button></div><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-toggle-button pana-filter-chrome pana-filter-surface pana-filter-label-empty" aria-pressed="false" data-label="Unassigned" style="flex-shrink:0"><span class="pana-toggle-button__label">Unassigned</span></button><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-toggle-button pana-filter-chrome pana-filter-surface pana-filter-label-empty" aria-pressed="false" data-label="Overdue only" style="flex-shrink:0"><span class="pana-toggle-button__label">Overdue only</span></button><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-filter-chrome pana-filter-surface" data-overflow-indicator="" data-filter-overflow="" data-label="+{n}"></button></div></div>
```

#### Chrome: unset (surface), set (fill), saved-view chip

```html

<div style="display:flex;gap:8px;flex-wrap:wrap"><div class="pana-selector pana-selector--sm pana-filter-chrome" style="flex-shrink:0"><button id="fs-a" class="pana-selector__value pana-filter-label-empty" type="button" role="combobox" aria-label="Status filter"><span>Status</span></button><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-selector pana-selector--sm pana-filter-chrome pana-filter-fill"><button class="pana-selector__value pana-filter-label-value" type="button" role="combobox" aria-label="Status filter"><span>Status is Overdue</span></button><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-toggle-button pana-filter-chrome pana-filter-label-value" aria-pressed="true" data-label="Unassigned" style="flex-shrink:0"><span class="pana-toggle-button__label">Unassigned</span></button></div>
```
