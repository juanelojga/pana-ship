# Calendar

Gallery: [gallery/calendar.html](../../gallery/calendar.html)

## Description

Calendar lets the user pick a date or date range from a month grid.
## When to use and when not

### Use when

Use it in booking flows, scheduling views, or date filters when seeing surrounding days helps the person choose a date or range.

### Use another component when

| Need | Use instead |
| --- | --- |
| A compact form field where a date can be typed or picked. | [DateInput](../dateinput/README.md) |

## Dependencies

- CSS: `components/calendar/calendar.css`.
- JS: `components/calendar/calendar.js`.

## Example

```html
<div class="pana-calendar" id="c1" data-mode="single" data-value="2026-11-18"></div>
<div class="pana-calendar" data-mode="range" data-months="2" data-start="2026-11-16" data-end="2026-11-27"></div>

<script>
  document.getElementById('c1').addEventListener('pana-calendar-select', (e) => console.log(e.detail.date));
</script>
```

## Variants and states

- Mode: `data-mode="single"` (`data-value`) or `"range"` (`data-start`, `data-end`).
- `data-months="2"`: two months side by side (wraps under 520px).
- `data-week-start="1"` (Monday), `data-week-numbers` (ISO), `data-min` / `data-max` (days outside are disabled).
- Day states: today (ring), selected (accent fill), in range (accent-muted band), outside month (secondary text), disabled (0.3 opacity). Day cells, hover, focus ring and selection are rounded squares (`--pana-radius-control`), not circles.
- Range band: squarish caps (`--pana-radius-control`) at the range start/end and at each row end, inset `--pana-space-0-5` so it lines up with the day cells and never reaches the grid edge.

## Behavior and accessibility

- Renders a header (prev / month title / next) and a `role="grid"` of days.
- Keyboard: arrows move a day or week, PageUp/PageDown a month (Shift: a year), Home/End the week, Enter/Space selects. RTL flips arrows.
- Fires `pana-calendar-select` with `{date}` or `{start, end}` (end is `null` after the first click of a range). Dates are local ISO `yyyy-mm-dd`.
- `PanaCalendar.render(el)` re-renders after you change data attributes.
