# Table

Gallery: [gallery/table.html](../../gallery/table.html)

## Description

Rows and columns for comparing records with the same fields. Optional JavaScript adds sorting, selection, column sizing, and column organization.

## When to use and when not

### Use when

Use it for records compared across the same fields, such as service jobs with status, technician, and due date, or transactions with date, amount, and category.

### Use another component when

| Need | Use instead |
| --- | --- |
| One main title per item with a description; mobile-first collections. | [List](../list/README.md) |
| Visual items where columns do not matter. | [Card](../card/README.md) grid |

## Dependencies

- CSS: `components/table/table.css`, `components/icon/icon.css` (sort arrows), `components/checkbox/checkbox.css` (selection column).
- JS: `components/table/table.js`.

## Example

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

## Variants and states

- Density: `pana-table--compact`, balanced (default), `--spacious`.
- Dividers: rows (default), `--dividers-columns`, `--dividers-grid`, `--dividers-none`.
- Rows: `--striped`, `--hover`; `aria-selected="true"` washes a row (selection does this for you).
- Cells: wrap (default) or `--truncate`; `--align-top`, `--align-bottom`; `data-align="end|center"` on `th`/`td`.
- Widths: `th[data-width]` `Nfr` or `Npx` (unset = 1fr); Flexible columns have a default 120 px minimum. Use `data-min-width` to override it. Pixel columns keep their specified width. Edge inset: `--pana-table-edge-start` / `-end`.
- Group header rows: `tr[data-group]` with one spanning cell (`pana-table__group-head`, `__group-toggle`, `__group-count`); skipped by sort and selection.
- Reorderable list for column settings: `[data-pana-reorder]` with rows carrying `data-reorder-key` and a `pana-reorder__grip` button.

## Behavior and accessibility

- `PanaTable.attach(table)` or automatic on `table[data-pana-table]`.
- Tables scroll horizontally inside a `pana-table-scroll` region when columns don’t fit. The component adds the region automatically, or you can supply it as the table’s direct parent. The region is tabbable when it overflows.
- Resize (`data-resizable`): `role="separator"` handles; arrow keys step 10px (Shift 50), Home jumps to the minimum; fires `pana-column-resize-end` `{widths}`.
- Sort (`th[data-sortable]`): the header becomes a button; fires a cancelable `pana-sort` `{key, direction}` and sorts rows in place unless cancelled (`td[data-sort-value]` overrides the text). Keep `aria-sort` on the sorted header.
- Selection (`data-selectable`): checkbox column with select-all (mixed state); fires `pana-selection-change` `{keys}` (`tr[data-key]`, else the index).
- Columns: `api.setColumns(keys)` / `api.columns()` reorder and hide columns by `th[data-key]`; fires `pana-columns-change`.
- Reorder list: 5px drag threshold; arrow keys, Home, End move; click picks up, Escape cancels; fires `pana-reorder` `{keys}` and announces moves in a polite live region.
- Use `scope="col"` on headers and a caption or `aria-label` on the table.
