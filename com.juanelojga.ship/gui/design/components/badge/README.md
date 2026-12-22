# Badge

Gallery: [gallery/badge.html](../../gallery/badge.html)

## Description

Badge is a small, non-interactive label that highlights a status or category at a glance.

## When to use and when not

### Use when

Use it sparingly: only when a value represents a distinct state (Active, Failed) or a grouping tag (Engineering, Design). Most metadata (dates, durations, counts, descriptions) should be plain description text, not badges.

### Use another component when

| Need | Use instead |
| --- | --- |
| A date, duration, count, or description is ordinary metadata rather than a distinct state or category. | Plain text |
| A chip that can be removed or clicked (filters, tags in a field). | [Token](../token/README.md) |
| A colored dot plus plain text, lighter than a pill. | [StatusDot](../statusdot/README.md) |
| A full message, not a label. | [Banner](../banner/README.md) |

## Dependencies

- CSS: `components/badge/badge.css`. No JS.

## Example

```html
<span class="pana-badge pana-badge--success">Shipped</span>
<span class="pana-badge pana-badge--purple">Design</span>
```

## Variants and states

- Status (solid): neutral (default), `pana-badge--info`, `--success`, `--warning`, `--error`.
- Tints (soft background, for categories): `--blue`, `--cyan`, `--green`, `--orange`, `--pink`, `--purple`, `--red`, `--teal`, `--yellow`.
- Size: `pana-badge--sm`, a compact count pill (round for one digit) for counts next to a section title or in a row. Use it for counts instead of a full-size badge.
- A leading `<svg>` icon is sized to 12px. Long text ellipsizes.

## Behavior and accessibility

- Not focusable and has no states. Add a `title` with the full text when it may be truncated.
- Do not rely on color alone: the text must carry the meaning.
