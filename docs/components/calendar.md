# Calendar

A month grid for picking a day or a range.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![calendar light](../screenshots/calendar-light.png) | ![calendar dark](../screenshots/calendar-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/calendar/calendar.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/calendar/calendar.css), [`components/calendar/calendar.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/calendar/calendar.js) |
| Requires | nothing |
| Used by | [DateInput](dateinput.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/calendar.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/calendar.html) |

## Spec

### Description

Calendar lets the user pick a date or date range from a month grid.
### When to use and when not

#### Use when

Use it in booking flows, scheduling views, or date filters when seeing surrounding days helps the person choose a date or range.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A compact form field where a date can be typed or picked. | [DateInput](dateinput.md) |

### Dependencies

- CSS: `components/calendar/calendar.css`.
- JS: `components/calendar/calendar.js`.

### Example

```html
<div class="pana-calendar" id="c1" data-mode="single" data-value="2026-11-18"></div>
<div class="pana-calendar" data-mode="range" data-months="2" data-start="2026-11-16" data-end="2026-11-27"></div>

<script>
  document.getElementById('c1').addEventListener('pana-calendar-select', (e) => console.log(e.detail.date));
</script>
```

### Variants and states

- Mode: `data-mode="single"` (`data-value`) or `"range"` (`data-start`, `data-end`).
- `data-months="2"`: two months side by side (wraps under 520px).
- `data-week-start="1"` (Monday), `data-week-numbers` (ISO), `data-min` / `data-max` (days outside are disabled).
- Day states: today (ring), selected (accent fill), in range (accent-muted band), outside month (secondary text), disabled (0.3 opacity). Day cells, hover, focus ring and selection are rounded squares (`--pana-radius-control`), not circles.
- Range band: squarish caps (`--pana-radius-control`) at the range start/end and at each row end, inset `--pana-space-0-5` so it lines up with the day cells and never reaches the grid edge.

### Behavior and accessibility

- Renders a header (prev / month title / next) and a `role="grid"` of days.
- Keyboard: arrows move a day or week, PageUp/PageDown a month (Shift: a year), Home/End the week, Enter/Space selects. RTL flips arrows.
- Fires `pana-calendar-select` with `{date}` or `{start, end}` (end is `null` after the first click of a range). Dates are local ISO `yyyy-mm-dd`.
- `PanaCalendar.render(el)` re-renders after you change data attributes.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Calendar

#### Single (click a day; arrows, PageUp/Down, Home/End)

```html

<div><div class="pana-calendar" id="c1" data-mode="single" data-value="2026-11-18"></div><p id="c1-out" style="margin:8px 0 0;font-size:13px">Selected: 2026-11-18</p></div>
```

#### Range, two months

```html

<div class="pana-calendar" data-mode="range" data-months="2" data-start="2026-11-16" data-end="2026-11-27"></div>
```

#### Monday start, week numbers, min/max

```html

<div class="pana-calendar" data-mode="single" data-week-start="1" data-week-numbers="" data-value="2026-11-20" data-min="2026-11-09" data-max="2026-11-27"></div>
```
