# Pagination

Gallery: [gallery/pagination.html](../../gallery/pagination.html)

## Description

Controls for moving through successive pages of results, using previous/next controls and a page input, or dots for a small sequence.

## When to use and when not

### Use when

Use it below a table or list with multiple pages of results. Use the dot variant for a short sequence, such as onboarding steps or carousel pages.

### Use another component when

| Need | Use instead |
| --- | --- |
| Peer views, not sequential pages. | [Tabs](../tabs/README.md) |

## Dependencies

- CSS: `components/pagination/pagination.css`; `components/icon/icon.css` for the arrows.
- JS: `components/pagination/pagination.js`.

## Example

```html
<nav class="pana-pagination" aria-label="Pagination" data-pana-pagination data-pages="10">
  <span class="pana-pagination__summary">1–25 of 240</span>
  <span class="pana-pagination__controls">
    <button type="button" class="pana-pagination__step" aria-label="Previous page"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-left-01"><path d="M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
    <input class="pana-pagination__input" type="number" value="1" min="1" max="10" aria-label="Page">
    <span class="pana-pagination__total">of 10</span>
    <button type="button" class="pana-pagination__step" aria-label="Next page"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-right-01"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
  </span>
</nav>

<div class="pana-pagination__dots" role="radiogroup" aria-label="Slides">
  <button type="button" class="pana-pagination__dot" role="radio" aria-checked="true" aria-label="Page 1"></button>
  <button type="button" class="pana-pagination__dot" role="radio" aria-checked="false" aria-label="Page 2"></button>
  <button type="button" class="pana-pagination__dot" role="radio" aria-checked="false" aria-label="Page 3"></button>
</div>
```

## Variants and states

- Input variant (above) or dots variant (`pana-pagination__dots` with `pana-pagination__dot`, `aria-checked` on the current one).
- Prev/next are disabled at the first and last page.

## Behavior and accessibility

- `data-pana-pagination` with `data-pages` wires the nav: prev/next step, the input clamps to 1..pages on change, and a bubbling `pana-page` fires with `detail.page`. Dots are yours to wire.
- `<nav aria-label>` landmark; every arrow and dot needs an `aria-label`.
