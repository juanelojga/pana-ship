# Table filter template

A filterable service-jobs table page, built only from Pana components. Open `index.html`.

- Header: indeterminate progress bar while results refetch (450ms), "Service jobs" h1 with New job, then one of: the filter row, the saved-views bar, or (with rows selected) the bulk band (Assign / Reschedule / Cancel, "N jobs selected • Unselect All").
- Filter row: search (120px, 240px on focus), clauses in an OverflowList measured from its slot with a 184px reserve for the readout (result count, "• Clear all"); folded clauses behind FilterOverflow (popover, or a sheet on compact surfaces). Clauses: Upcoming preset, Status / Customer / Technician MultiSelectors ("first, +N"), Priority Selector, Quote filter (a Selector-looking trigger opening a Popover with a range Slider).
- Filters are one array of {field, operator, value} clauses; saved views capture filters plus columns, density, sticky edges and grouping. Create saved view opens a form Dialog.
- View options (popover 660px, rail + pane; a tall BottomSheet with Tabs on compact surfaces): Columns (displayed list with grip reorder and remove, Job locked; available list with add, Restore / Select all), Density, Sticky Columns, Grouping.
- Table: selection, sortable headers (status/priority by rank), grouped rows (default by customer), sticky first/last columns, min-width proportional columns with horizontal scroll, 15-row batches with skeleton rows on scroll, empty state.
- Row click opens job details in a resizable end panel (a tall sheet on compact surfaces): status, priority, next action, a label/value list, site history.
- Data: 25 seed jobs, expanded to 125 with the same date shift and status rules (`jobs.js`).

Not ported: editing/deleting an existing saved view, CSV export, the touch press feedback layer.
