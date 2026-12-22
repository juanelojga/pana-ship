# Table

A data table with sorting, row selection and column resizing.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![table light](../screenshots/table-light.png) | ![table dark](../screenshots/table-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/table/table.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/table/table.css), [`components/table/table.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/table/table.js) |
| Requires | [Checkbox](checkbox.md), [Icon](icon.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/table.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/table.html) |

## Spec

### Description

Rows and columns for comparing records with the same fields. Optional JavaScript adds sorting, selection, column sizing, and column organization.

### When to use and when not

#### Use when

Use it for records compared across the same fields, such as service jobs with status, technician, and due date, or transactions with date, amount, and category.

#### Use another component when

| Need | Use instead |
| --- | --- |
| One main title per item with a description; mobile-first collections. | [List](list.md) |
| Visual items where columns do not matter. | [Card](card.md) grid |

### Dependencies

- CSS: `components/table/table.css`, `components/icon/icon.css` (sort arrows), `components/checkbox/checkbox.css` (selection column).
- JS: `components/table/table.js`.

### Example

```html
<table class="pana-table pana-table--hover" data-pana-table data-resizable data-selectable>
  <thead><tr>
    <th scope="col" data-key="name" data-width="1fr" data-sortable aria-sort="ascending">Name</th>
    <th scope="col" data-key="email" data-width="2fr">Email</th>
    <th scope="col" data-key="age" data-width="80px" data-align="end" data-sortable>Age</th>
  </tr></thead>
  <tbody>
    <tr data-key="1"><td>Alice</td><td>alice@example.com</td><td data-align="end">30</td></tr>
    <tr data-key="2"><td>Bruno</td><td>bruno@example.com</td><td data-align="end">41</td></tr>
  </tbody>
</table>

<script>
  document.querySelector('.pana-table').addEventListener('pana-selection-change', (e) => console.log(e.detail.keys));
</script>
```

### Variants and states

- Density: `pana-table--compact`, balanced (default), `--spacious`.
- Dividers: rows (default), `--dividers-columns`, `--dividers-grid`, `--dividers-none`.
- Rows: `--striped`, `--hover`; `aria-selected="true"` washes a row (selection does this for you).
- Cells: wrap (default) or `--truncate`; `--align-top`, `--align-bottom`; `data-align="end|center"` on `th`/`td`.
- Widths: `th[data-width]` `Nfr` or `Npx` (unset = 1fr); Flexible columns have a default 120 px minimum. Use `data-min-width` to override it. Pixel columns keep their specified width. Edge inset: `--pana-table-edge-start` / `-end`.
- Group header rows: `tr[data-group]` with one spanning cell (`pana-table__group-head`, `__group-toggle`, `__group-count`); skipped by sort and selection.
- Reorderable list for column settings: `[data-pana-reorder]` with rows carrying `data-reorder-key` and a `pana-reorder__grip` button.

### Behavior and accessibility

- `PanaTable.attach(table)` or automatic on `table[data-pana-table]`.
- Tables scroll horizontally inside a `pana-table-scroll` region when columns don’t fit. The component adds the region automatically, or you can supply it as the table’s direct parent. The region is tabbable when it overflows.
- Resize (`data-resizable`): `role="separator"` handles; arrow keys step 10px (Shift 50), Home jumps to the minimum; fires `pana-column-resize-end` `{widths}`.
- Sort (`th[data-sortable]`): the header becomes a button; fires a cancelable `pana-sort` `{key, direction}` and sorts rows in place unless cancelled (`td[data-sort-value]` overrides the text). Keep `aria-sort` on the sorted header.
- Selection (`data-selectable`): checkbox column with select-all (mixed state); fires `pana-selection-change` `{keys}` (`tr[data-key]`, else the index).
- Columns: `api.setColumns(keys)` / `api.columns()` reorder and hide columns by `th[data-key]`; fires `pana-columns-change`.
- Reorder list: 5px drag threshold; arrow keys, Home, End move; click picks up, Escape cancels; fires `pana-reorder` `{keys}` and announces moves in a polite live region.
- Use `scope="col"` on headers and a caption or `aria-label` on the table.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Table

Scroll a table sideways when its columns don’t fit.

#### Showcase (in a card, hover)

```html

<div class="pana-card" style="width:600px;max-width:100%"><table class="pana-table" data-pana-table=""><thead><tr><th scope="col" data-width="1fr">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col" data-width="1fr">Role</th><th scope="col" data-width="80px">Age</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td><td>30</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td><td>25</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td><td>35</td></tr></tbody></table></div>
```

#### Sortable (default: Name ascending)

```html

<table class="pana-table" data-pana-table=""><thead><tr><th scope="col" data-width="1fr" data-sortable="" aria-sort="ascending">Name</th><th scope="col" data-width="2fr" data-sortable="">Email</th><th scope="col" data-width="1fr" data-sortable="">Role</th><th scope="col" data-width="80px" data-sortable="">Age</th></tr></thead><tbody><tr><td>Alice</td><td>alice@example.com</td><td>Engineer</td><td>32</td></tr><tr><td>Bob</td><td>bob@example.com</td><td>Designer</td><td>28</td></tr><tr><td>Charlie</td><td>charlie@example.com</td><td>Manager</td><td>45</td></tr><tr><td>Diana</td><td>diana@example.com</td><td>Engineer</td><td>37</td></tr><tr><td>Eve</td><td>eve@example.com</td><td>Admin</td><td>29</td></tr></tbody></table>
```

#### Striped

```html

<table class="pana-table pana-table--striped pana-table--hover" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col">Role</th><th scope="col" data-width="80px">Age</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td><td>30</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td><td>25</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td><td>35</td></tr><tr><td>Diana Prince</td><td>diana@example.com</td><td>Engineer</td><td>28</td></tr><tr><td>Eve Davis</td><td>eve@example.com</td><td>Designer</td><td>32</td></tr></tbody></table>
```

#### Grid dividers (compact)

```html

<table class="pana-table pana-table--dividers-grid pana-table--compact" data-pana-table=""><thead><tr><th scope="col" data-width="2fr">Metric</th><th scope="col" data-width="90px" data-align="end">Q1</th><th scope="col" data-width="90px" data-align="end">Q2</th><th scope="col" data-width="90px" data-align="end">Q3</th><th scope="col" data-width="90px" data-align="end">Q4</th></tr></thead><tbody><tr><td>Revenue</td><td data-align="end">$1.2M</td><td data-align="end">$1.4M</td><td data-align="end">$1.3M</td><td data-align="end">$1.8M</td></tr><tr><td>Users</td><td data-align="end">12,400</td><td data-align="end">14,200</td><td data-align="end">15,800</td><td data-align="end">18,100</td></tr><tr><td>Retention</td><td data-align="end">82%</td><td data-align="end">85%</td><td data-align="end">84%</td><td data-align="end">88%</td></tr><tr><td>NPS</td><td data-align="end">42</td><td data-align="end">45</td><td data-align="end">48</td><td data-align="end">51</td></tr><tr><td>CSAT</td><td data-align="end">4.2</td><td data-align="end">4.3</td><td data-align="end">4.5</td><td data-align="end">4.6</td></tr></tbody></table>
```

#### Resizable (drag a header edge, or focus it and use arrow keys)

```html

<table class="pana-table pana-table--hover" data-pana-table="" data-resizable=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col" data-width="120px">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td></tr><tr><td>Diana Prince</td><td>diana@example.com</td><td>Engineer</td></tr><tr><td>Eve Davis</td><td>eve@example.com</td><td>Analyst</td></tr></tbody></table>
```

#### Selectable

```html

<table class="pana-table" data-pana-table="" data-selectable=""><thead><tr><th scope="col" data-width="1fr">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col" data-width="1fr">Role</th></tr></thead><tbody><tr><td>Alice</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie</td><td>charlie@example.com</td><td>Manager</td></tr><tr><td>Diana</td><td>diana@example.com</td><td>Engineer</td></tr><tr><td>Eve</td><td>eve@example.com</td><td>Admin</td></tr></tbody></table>
```

#### In a card

```html

<div class="pana-card" style="width:520px;max-width:100%"><div style="display:flex;flex-direction:column;gap:12px"><h3>Team Members</h3><table class="pana-table pana-table--hover" data-pana-table=""><thead><tr><th scope="col" data-width="1fr">Name</th><th scope="col" data-width="1fr">Role</th><th scope="col" data-width="2fr">Email</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>Engineer</td><td>alice@example.com</td></tr><tr><td>Bob Smith</td><td>Designer</td><td>bob@example.com</td></tr><tr><td>Charlie Brown</td><td>PM</td><td>charlie@example.com</td></tr><tr><td>Diana Prince</td><td>Engineer</td><td>diana@example.com</td></tr></tbody></table></div></div>
```

#### Service jobs (table-filter template): density, rows dividers, hover, wrap, top align, selection, resize

```html

<div class="gallery-stack" style="gap:12px"><div class="pana-button-group pana-toggle-button-group" role="group" aria-label="Density" data-type="single" id="density" style="align-self: flex-start"><button type="button" class="pana-button pana-button--sm pana-toggle-button" aria-pressed="false" value="compact"><span class="pana-toggle-button__label" data-label="Compact">Compact</span></button><button type="button" class="pana-button pana-button--sm pana-toggle-button" aria-pressed="true" value="balanced"><span class="pana-toggle-button__label" data-label="Balanced">Balanced</span></button><button type="button" class="pana-button pana-button--sm pana-toggle-button" aria-pressed="false" value="spacious"><span class="pana-toggle-button__label" data-label="Spacious">Spacious</span></button></div><div style="overflow-x:auto"><div style="min-width:1100px"><table class="pana-table pana-table--hover pana-table--align-top" data-pana-table="" id="jobs" data-selectable="" data-resizable=""><thead><tr><th scope="col" data-width="2fr">Job</th><th scope="col" data-width="1fr">Customer</th><th scope="col" data-width="200px">Technician</th><th scope="col" data-width="150px">Status</th><th scope="col" data-width="120px">Priority</th><th scope="col" data-width="160px">Scheduled</th><th scope="col" data-width="110px" data-align="end">Quote</th></tr></thead><tbody><tr><td>No cooling — rooftop unit 3 (SJ-2148)</td><td>Harborview Grand Hotel</td><td>Owen Hale</td><td><span class="pana-badge pana-badge--teal">In progress</span></td><td><span style="display:inline-flex;align-items:center;gap:6px"><span class="pana-status-dot pana-status-dot--error" aria-hidden="true"></span>Urgent</span></td><td>Jul 2, 8:00 AM</td><td data-align="end">$1,480</td></tr><tr><td>Quarterly preventive maintenance (SJ-2147)</td><td>Northgate Dental Group</td><td>Dana Whitfield</td><td><span class="pana-badge pana-badge--blue">Scheduled</span></td><td><span style="display:inline-flex;align-items:center;gap:6px"><span class="pana-status-dot" aria-hidden="true"></span>Normal</span></td><td>Jul 2, 10:30 AM</td><td data-align="end">$420</td></tr><tr><td>Walk-in freezer overshooting setpoint (SJ-2146)</td><td>Beacon Street Bistro</td><td>Marcus Osei</td><td><span class="pana-badge">On hold</span></td><td><span style="display:inline-flex;align-items:center;gap:6px"><span class="pana-status-dot pana-status-dot--warning" aria-hidden="true"></span>High</span></td><td>Jul 1, 1:00 PM</td><td data-align="end">$2,150</td></tr><tr><td>Thermostat replacement, suite 400 (SJ-2145)</td><td>Pinnacle Property Mgmt</td><td>Dana Whitfield</td><td><span class="pana-badge pana-badge--blue">Scheduled</span></td><td><span style="display:inline-flex;align-items:center;gap:6px"><span class="pana-status-dot" aria-hidden="true"></span>Normal</span></td><td>Jul 2, 2:00 PM</td><td data-align="end">$310</td></tr><tr><td>Boiler pilot fails to stay lit (SJ-2144)</td><td>Elm &amp; 5th Lofts</td><td>Owen Hale</td><td><span class="pana-badge pana-badge--red">Overdue</span></td><td><span style="display:inline-flex;align-items:center;gap:6px"><span class="pana-status-dot pana-status-dot--warning" aria-hidden="true"></span>High</span></td><td>Jul 1, 9:00 AM</td><td data-align="end">$760</td></tr><tr><td>Condenser coil cleaning (SJ-2143)</td><td>Riverside Athletic Club</td><td>Priya Raman</td><td><span class="pana-badge pana-badge--blue">Scheduled</span></td><td><span style="display:inline-flex;align-items:center;gap:6px"><span class="pana-status-dot" aria-hidden="true"></span>Normal</span></td><td>Jul 3, 7:30 AM</td><td data-align="end">$540</td></tr></tbody></table></div></div></div>
```

#### density=compact

```html

<table class="pana-table pana-table--compact" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td></tr></tbody></table>
```

#### density=balanced

```html

<table class="pana-table" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td></tr></tbody></table>
```

#### density=spacious

```html

<table class="pana-table pana-table--spacious" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td></tr></tbody></table>
```

#### dividers=rows

```html

<table class="pana-table" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td></tr></tbody></table>
```

#### dividers=columns

```html

<table class="pana-table pana-table--dividers-columns" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td></tr></tbody></table>
```

#### dividers=grid

```html

<table class="pana-table pana-table--dividers-grid" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td></tr></tbody></table>
```

#### dividers=none

```html

<table class="pana-table pana-table--dividers-none" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Email</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td></tr></tbody></table>
```

#### textOverflow=wrap (default)

```html

<table class="pana-table" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Note</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>A much longer note that keeps going so the cell has to either wrap onto more lines or be cut with an ellipsis</td><td>Engineer</td></tr></tbody></table>
```

#### textOverflow=truncate

```html

<table class="pana-table pana-table--truncate" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Note</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>A much longer note that keeps going so the cell has to either wrap onto more lines or be cut with an ellipsis</td><td>Engineer</td></tr></tbody></table>
```

#### verticalAlign=top / bottom

```html

<div class="gallery-row" style="gap:16px"><div style="flex:1 1 280px;min-width:0"><table class="pana-table pana-table--align-top" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Note</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>A much longer note that keeps going so the cell has to either wrap onto more lines or be cut with an ellipsis</td></tr></tbody></table></div><div style="flex:1 1 280px;min-width:0"><table class="pana-table pana-table--align-bottom" data-pana-table=""><thead><tr><th scope="col">Name</th><th scope="col" data-width="2fr">Note</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>A much longer note that keeps going so the cell has to either wrap onto more lines or be cut with an ellipsis</td></tr></tbody></table></div></div>
```

#### Column reorder (template column settings: drag a grip, or focus it and use arrow keys / Home / End; click picks up, Escape cancels)

```html

<div class="gallery-row" style="gap:16px;align-items:flex-start;flex-wrap:wrap"><div><span id="reorder-hint" class="pana-visually-hidden">Press Space to pick up, arrow keys to move.</span><ul id="colorder" data-pana-reorder="" style="list-style:none;margin:0;padding:0;width:200px;display:flex;flex-direction:column;gap:2px"><li data-reorder-key="name" data-reorder-label="Name" style="display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:var(--pana-radius-element)"><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button pana-reorder__grip" aria-label="Reorder Name" aria-describedby="reorder-hint"><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="drag-drop-vertical"><path d="M16 6C16 6.55228 15.5523 7 15 7C14.4477 7 14 6.55228 14 6C14 5.44772 14.4477 5 15 5C15.5523 5 16 5.44772 16 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 6C10 6.55228 9.55228 7 9 7C8.44772 7 8 6.55228 8 6C8 5.44772 8.44772 5 9 5C9.55228 5 10 5.44772 10 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M16 18C16 18.5523 15.5523 19 15 19C14.4477 19 14 18.5523 14 18C14 17.4477 14.4477 17 15 17C15.5523 17 16 17.4477 16 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M16 12C16 12.5523 15.5523 13 15 13C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11C15.5523 11 16 11.4477 16 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 18C10 18.5523 9.55228 19 9 19C8.44772 19 8 18.5523 8 18C8 17.4477 8.44772 17 9 17C9.55228 17 10 17.4477 10 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 12C10 12.5523 9.55228 13 9 13C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11C9.55228 11 10 11.4477 10 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button><span class="gallery-copy">Name</span></li><li data-reorder-key="email" data-reorder-label="Email" style="display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:var(--pana-radius-element)"><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button pana-reorder__grip" aria-label="Reorder Email" aria-describedby="reorder-hint"><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="drag-drop-vertical"><path d="M16 6C16 6.55228 15.5523 7 15 7C14.4477 7 14 6.55228 14 6C14 5.44772 14.4477 5 15 5C15.5523 5 16 5.44772 16 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 6C10 6.55228 9.55228 7 9 7C8.44772 7 8 6.55228 8 6C8 5.44772 8.44772 5 9 5C9.55228 5 10 5.44772 10 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M16 18C16 18.5523 15.5523 19 15 19C14.4477 19 14 18.5523 14 18C14 17.4477 14.4477 17 15 17C15.5523 17 16 17.4477 16 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M16 12C16 12.5523 15.5523 13 15 13C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11C15.5523 11 16 11.4477 16 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 18C10 18.5523 9.55228 19 9 19C8.44772 19 8 18.5523 8 18C8 17.4477 8.44772 17 9 17C9.55228 17 10 17.4477 10 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 12C10 12.5523 9.55228 13 9 13C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11C9.55228 11 10 11.4477 10 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button><span class="gallery-copy">Email</span></li><li data-reorder-key="role" data-reorder-label="Role" style="display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:var(--pana-radius-element)"><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button pana-reorder__grip" aria-label="Reorder Role" aria-describedby="reorder-hint"><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="drag-drop-vertical"><path d="M16 6C16 6.55228 15.5523 7 15 7C14.4477 7 14 6.55228 14 6C14 5.44772 14.4477 5 15 5C15.5523 5 16 5.44772 16 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 6C10 6.55228 9.55228 7 9 7C8.44772 7 8 6.55228 8 6C8 5.44772 8.44772 5 9 5C9.55228 5 10 5.44772 10 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M16 18C16 18.5523 15.5523 19 15 19C14.4477 19 14 18.5523 14 18C14 17.4477 14.4477 17 15 17C15.5523 17 16 17.4477 16 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M16 12C16 12.5523 15.5523 13 15 13C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11C15.5523 11 16 11.4477 16 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 18C10 18.5523 9.55228 19 9 19C8.44772 19 8 18.5523 8 18C8 17.4477 8.44772 17 9 17C9.55228 17 10 17.4477 10 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 12C10 12.5523 9.55228 13 9 13C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11C9.55228 11 10 11.4477 10 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button><span class="gallery-copy">Role</span></li><li data-reorder-key="age" data-reorder-label="Age" style="display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:var(--pana-radius-element)"><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button pana-reorder__grip" aria-label="Reorder Age" aria-describedby="reorder-hint"><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="drag-drop-vertical"><path d="M16 6C16 6.55228 15.5523 7 15 7C14.4477 7 14 6.55228 14 6C14 5.44772 14.4477 5 15 5C15.5523 5 16 5.44772 16 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 6C10 6.55228 9.55228 7 9 7C8.44772 7 8 6.55228 8 6C8 5.44772 8.44772 5 9 5C9.55228 5 10 5.44772 10 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M16 18C16 18.5523 15.5523 19 15 19C14.4477 19 14 18.5523 14 18C14 17.4477 14.4477 17 15 17C15.5523 17 16 17.4477 16 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M16 12C16 12.5523 15.5523 13 15 13C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11C15.5523 11 16 11.4477 16 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 18C10 18.5523 9.55228 19 9 19C8.44772 19 8 18.5523 8 18C8 17.4477 8.44772 17 9 17C9.55228 17 10 17.4477 10 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M10 12C10 12.5523 9.55228 13 9 13C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11C9.55228 11 10 11.4477 10 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button><span class="gallery-copy">Age</span></li></ul></div><div style="flex:1;min-width:280px"><table id="reordered" class="pana-table pana-table--hover" data-pana-table="" data-resizable=""><thead><tr><th scope="col" data-key="name">Name</th><th scope="col" data-key="email" data-width="2fr">Email</th><th scope="col" data-key="role" data-sortable="">Role</th><th scope="col" data-key="age" data-width="80px" data-sortable="">Age</th></tr></thead><tbody><tr><td>Alice Johnson</td><td>alice@example.com</td><td>Engineer</td><td>30</td></tr><tr><td>Bob Smith</td><td>bob@example.com</td><td>Designer</td><td>25</td></tr><tr><td>Charlie Brown</td><td>charlie@example.com</td><td>PM</td><td>35</td></tr></tbody></table></div></div>
<script>document.addEventListener('pana-reorder', function (e) { if (e.target.id === 'colorder') PanaTable.attach(document.getElementById('reordered')).setColumns(e.detail.keys); });</script>
```
