# Badge

A small pill for a status or a label.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![badge light](../screenshots/badge-light.png) | ![badge dark](../screenshots/badge-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/badge/badge.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/badge/badge.css) |
| Requires | nothing |
| Used by | [Chat](chat.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/badge.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/badge.html) |

## Spec

### Description

Badge is a small, non-interactive label that highlights a status or category at a glance.

### When to use and when not

#### Use when

Use it sparingly: only when a value represents a distinct state (Active, Failed) or a grouping tag (Engineering, Design). Most metadata (dates, durations, counts, descriptions) should be plain description text, not badges.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A date, duration, count, or description is ordinary metadata rather than a distinct state or category. | Plain text |
| A chip that can be removed or clicked (filters, tags in a field). | [Token](token.md) |
| A colored dot plus plain text, lighter than a pill. | [StatusDot](statusdot.md) |
| A full message, not a label. | [Banner](banner.md) |

### Dependencies

- CSS: `components/badge/badge.css`. No JS.

### Example

```html
<span class="pana-badge pana-badge--success">Shipped</span>
<span class="pana-badge pana-badge--purple">Design</span>
```

### Variants and states

- Status (solid): neutral (default), `pana-badge--info`, `--success`, `--warning`, `--error`.
- Tints (soft background, for categories): `--blue`, `--cyan`, `--green`, `--orange`, `--pink`, `--purple`, `--red`, `--teal`, `--yellow`.
- Size: `pana-badge--sm`, a compact count pill (round for one digit) for counts next to a section title or in a row. Use it for counts instead of a full-size badge.
- A leading `<svg>` icon is sized to 12px. Long text ellipsizes.

### Behavior and accessibility

- Not focusable and has no states. Add a `title` with the full text when it may be truncated.
- Do not rely on color alone: the text must carry the meaning.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Badge

```html

<div class="gallery-row">
  <span class="pana-badge">neutral</span>
  <span class="pana-badge pana-badge--info">info</span>
  <span class="pana-badge pana-badge--success">success</span>
  <span class="pana-badge pana-badge--warning">warning</span>
  <span class="pana-badge pana-badge--error">error</span>
  <span class="pana-badge pana-badge--blue">blue</span>
  <span class="pana-badge pana-badge--cyan">cyan</span>
  <span class="pana-badge pana-badge--green">green</span>
  <span class="pana-badge pana-badge--orange">orange</span>
  <span class="pana-badge pana-badge--pink">pink</span>
  <span class="pana-badge pana-badge--purple">purple</span>
  <span class="pana-badge pana-badge--red">red</span>
  <span class="pana-badge pana-badge--teal">teal</span>
  <span class="pana-badge pana-badge--yellow">yellow</span>
</div>
```

> Status variants, then the label tints.

### Count

```html

<div class="gallery-row">
  <span class="pana-badge pana-badge--sm pana-badge--info">3</span>
</div>
```

> Small count pill.
