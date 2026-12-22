# Skeleton

Gallery: [gallery/skeleton.html](../../gallery/skeleton.html)

## Description

A placeholder that previews the shape of known content while that content loads.

## When to use and when not

### Use when

Use it while fetching a known layout, such as a list of messages, a set of product cards, or a profile with a photo and text.

### Use another component when

| Need | Use instead |
| --- | --- |
| A small busy indicator where the shape is unknown or inside a button. | [Spinner](../spinner/README.md) |
| Measurable progress. | [ProgressBar](../progressbar/README.md) |
| Loading finished, but there is no content to show. | [EmptyState](../emptystate/README.md) |

## Dependencies

- CSS: `components/skeleton/skeleton.css`. No JS.

## Example

```html
<div aria-busy="true" aria-label="Loading messages">
  <div class="pana-skeleton pana-skeleton--rounded" aria-hidden="true" style="--pana-skeleton-width: 36px; --pana-skeleton-height: 36px"></div>
  <div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 240px; --pana-skeleton-height: 16px; --pana-skeleton-index: 1"></div>
  <div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 180px; --pana-skeleton-height: 16px; --pana-skeleton-index: 2"></div>
</div>
```

## Variants and states

- Size: `--pana-skeleton-width` / `--pana-skeleton-height` (default 100% of the parent).
- Stagger: `--pana-skeleton-index: n` delays the pulse by 1000ms + n × 100ms so a list ripples.
- Radius: container (default), `pana-skeleton--radius-none`, `--radius-inner`, `--radius-element`, `--rounded`.

## Behavior and accessibility

- Keep `aria-hidden="true"` on each skeleton and mark the loading region `aria-busy="true"` (with a label).
- Reduced motion holds still; more contrast darkens it; forced colors paint GrayText.
