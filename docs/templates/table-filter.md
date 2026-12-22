# Service jobs template (`table-filter`)

A whole screen built only from design system components. Use it as a reference for layout and composition.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![template-table-filter light](../screenshots/template-table-filter-light.png) | ![template-table-filter dark](../screenshots/template-table-filter-dark.png) |

| | |
| --- | --- |
| Source | [`templates/table-filter/`](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0/design/templates/table-filter) |
| Components | [Icon](../components/icon.md), [Button](../components/button.md), [IconButton](../components/iconbutton.md), [ToggleButton](../components/togglebutton.md), [Badge](../components/badge.md), [StatusDot](../components/statusdot.md), [Avatar](../components/avatar.md), [Card](../components/card.md), [Token](../components/token.md), [Checkbox](../components/checkbox.md), [TextInput](../components/textinput.md), [Selector](../components/selector.md), [MultiSelector](../components/multiselector.md), [Popover](../components/popover.md), [Dropdown](../components/dropdown.md), [Tooltip](../components/tooltip.md), [Slider](../components/slider.md), [RadioList](../components/radiolist.md), [Table](../components/table.md), [Skeleton](../components/skeleton.md), [ProgressBar](../components/progressbar.md), [EmptyState](../components/emptystate.md), [Tabs](../components/tabs.md), [Dialog](../components/dialog.md), [BottomSheet](../components/bottomsheet.md), [OverflowList](../components/overflowlist.md), [FilterOverflow](../components/filteroverflow.md) |

## Notes

A filterable service-jobs table page, built only from Pana components. Open `index.html`.

- Header: indeterminate progress bar while results refetch (450ms), "Service jobs" h1 with New job, then one of: the filter row, the saved-views bar, or (with rows selected) the bulk band (Assign / Reschedule / Cancel, "N jobs selected • Unselect All").
- Filter row: search (120px, 240px on focus), clauses in an OverflowList measured from its slot with a 184px reserve for the readout (result count, "• Clear all"); folded clauses behind FilterOverflow (popover, or a sheet on compact surfaces). Clauses: Upcoming preset, Status / Customer / Technician MultiSelectors ("first, +N"), Priority Selector, Quote filter (a Selector-looking trigger opening a Popover with a range Slider).
- Filters are one array of {field, operator, value} clauses; saved views capture filters plus columns, density, sticky edges and grouping. Create saved view opens a form Dialog.
- View options (popover 660px, rail + pane; a tall BottomSheet with Tabs on compact surfaces): Columns (displayed list with grip reorder and remove, Job locked; available list with add, Restore / Select all), Density, Sticky Columns, Grouping.
- Table: selection, sortable headers (status/priority by rank), grouped rows (default by customer), sticky first/last columns, min-width proportional columns with horizontal scroll, 15-row batches with skeleton rows on scroll, empty state.
- Row click opens job details in a resizable end panel (a tall sheet on compact surfaces): status, priority, next action, a label/value list, site history.
- Data: 25 seed jobs, expanded to 125 with the same date shift and status rules (`jobs.js`).

Not ported: editing/deleting an existing saved view, CSV export, the touch press feedback layer.

## Page markup

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Service jobs · Pana table-filter template</title>
  <script src="../../gallery/theme.js"></script>
  <link rel="stylesheet" href="../../components/icon/icon.css">
  <link rel="stylesheet" href="../../components/button/button.css">
  <link rel="stylesheet" href="../../components/iconbutton/iconbutton.css">
  <link rel="stylesheet" href="../../components/togglebutton/togglebutton.css">
  <link rel="stylesheet" href="../../components/badge/badge.css">
  <link rel="stylesheet" href="../../components/statusdot/statusdot.css">
  <link rel="stylesheet" href="../../components/avatar/avatar.css">
  <link rel="stylesheet" href="../../components/card/card.css">
  <link rel="stylesheet" href="../../components/token/token.css">
  <link rel="stylesheet" href="../../components/checkbox/checkbox.css">
  <link rel="stylesheet" href="../../components/textinput/textinput.css">
  <link rel="stylesheet" href="../../components/selector/selector.css">
  <link rel="stylesheet" href="../../components/multiselector/multiselector.css">
  <link rel="stylesheet" href="../../components/popover/popover.css">
  <link rel="stylesheet" href="../../components/dropdown/dropdown.css">
  <link rel="stylesheet" href="../../components/tooltip/tooltip.css">
  <link rel="stylesheet" href="../../components/slider/slider.css">
  <link rel="stylesheet" href="../../components/radiolist/radiolist.css">
  <link rel="stylesheet" href="../../components/table/table.css">
  <link rel="stylesheet" href="../../components/skeleton/skeleton.css">
  <link rel="stylesheet" href="../../components/progressbar/progressbar.css">
  <link rel="stylesheet" href="../../components/emptystate/emptystate.css">
  <link rel="stylesheet" href="../../components/tabs/tabs.css">
  <link rel="stylesheet" href="../../components/dialog/dialog.css">
  <link rel="stylesheet" href="../../components/bottomsheet/bottomsheet.css">
  <link rel="stylesheet" href="../../components/overflowlist/overflowlist.css">
  <link rel="stylesheet" href="../../components/filteroverflow/filteroverflow.css">
  <link rel="stylesheet" href="table-filter.css">
  <script src="../../components/tooltip/tooltip.js"></script>
  <script src="../../components/togglebutton/togglebutton.js"></script>
  <script src="../../components/selector/selector.js"></script>
  <script src="../../components/multiselector/multiselector.js"></script>
  <script src="../../components/popover/popover.js"></script>
  <script src="../../components/dropdown/dropdown.js"></script>
  <script src="../../components/slider/slider.js"></script>
  <script src="../../components/table/table.js"></script>
  <script src="../../components/overflowlist/overflowlist.js"></script>
  <script src="../../components/filteroverflow/filteroverflow.js"></script>
  <script src="../../components/tabs/tabs.js"></script>
  <script src="../../components/dialog/dialog.js"></script>
  <script src="../../components/bottomsheet/bottomsheet.js"></script>
</head>
<body>
<div class="tf-shell">
  <main class="tf-main">
    <header class="tf-header" aria-label="Job filters and table actions">
      <div class="pana-progress-bar pana-progress-bar--indeterminate" id="tf-progress" hidden>
        <div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-label="Loading jobs"><div class="pana-progress-bar__fill"></div></div></div>
      </div>
      <div class="tf-section">
        <div class="tf-title-row">
          <h1>Service jobs</h1>
          <button type="button" class="pana-button pana-button--primary" onclick="alert('New job')">New job</button>
        </div>
        <div id="tf-toolbar"></div>
      </div>
    </header>
    <section class="tf-content" id="tf-content" aria-label="Service jobs">
      <div id="tf-table"></div>
    </section>
  </main>
  <aside class="tf-panel" id="tf-panel" aria-label="Job details" hidden>
    <div class="tf-resize" id="tf-resize" role="separator" aria-orientation="vertical" aria-label="Resize job details" tabindex="0"></div>
    <div id="tf-panel-body"></div>
  </aside>
</div>

<div class="pana-popover" id="tf-view" popover="auto" role="dialog" aria-label="View options" style="--pana-popover-padding:0"></div>

<dialog class="pana-bottom-sheet" id="tf-view-sheet" aria-label="View options" data-height="tall" style="--pana-sheet-padding:0px">
  <div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__body"></div></div>
</dialog>
<dialog class="pana-bottom-sheet" id="tf-detail-sheet" aria-label="Job details" data-height="tall" style="--pana-sheet-padding:0px">
  <div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__body"></div></div>
</dialog>

<dialog class="pana-dialog" id="tf-create-dialog" aria-labelledby="tf-create-t" data-purpose="form" style="--pana-dialog-width:480px">
  <div class="pana-dialog__header">
    <div class="pana-dialog__titles">
      <h2 class="pana-dialog__title" id="tf-create-t" tabindex="-1">Create new saved view</h2>
      <p class="pana-dialog__subtitle">Captures the filters and the table configuration as they are now.</p>
    </div>
    <div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close aria-label="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button></div>
  </div>
  <div class="pana-dialog__content" style="display:flex;flex-direction:column;gap:16px">
    <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="tf-name">Name</label></div><div class="pana-field__control"><div class="pana-text-input"><input class="pana-text-input__input" id="tf-name" autocomplete="off"></div></div></div>
    <div style="display:flex;flex-direction:column;gap:4px"><span class="pana-field__label">This view saves</span><div id="tf-create-summary"></div></div>
    <div style="display:flex;justify-content:flex-end"><button type="button" class="pana-button pana-button--primary" id="tf-create-ok" disabled>Create</button></div>
  </div>
</dialog>

<script src="jobs.js"></script>
<script src="table-filter.js"></script>
</body>
</html>

```
