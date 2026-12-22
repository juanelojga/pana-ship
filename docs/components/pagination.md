# Pagination

Previous / page input / next, or dots.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![pagination light](../screenshots/pagination-light.png) | ![pagination dark](../screenshots/pagination-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/pagination/pagination.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/pagination/pagination.css), [`components/pagination/pagination.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/pagination/pagination.js) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/pagination.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/pagination.html) |

## Spec

### Description

Controls for moving through successive pages of results, using previous/next controls and a page input, or dots for a small sequence.

### When to use and when not

#### Use when

Use it below a table or list with multiple pages of results. Use the dot variant for a short sequence, such as onboarding steps or carousel pages.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Peer views, not sequential pages. | [Tabs](tabs.md) |

### Dependencies

- CSS: `components/pagination/pagination.css`; `components/icon/icon.css` for the arrows.
- JS: `components/pagination/pagination.js`.

### Example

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

### Variants and states

- Input variant (above) or dots variant (`pana-pagination__dots` with `pana-pagination__dot`, `aria-checked` on the current one).
- Prev/next are disabled at the first and last page.

### Behavior and accessibility

- `data-pana-pagination` with `data-pages` wires the nav: prev/next step, the input clamps to 1..pages on change, and a bubbling `pana-page` fires with `detail.page`. Dots are yours to wire.
- `<nav aria-label>` landmark; every arrow and dot needs an `aria-label`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Pagination

#### Page input

```html

<nav class="pana-pagination" aria-label="Pagination" data-pana-pagination="" data-pages="10" style="width:100%"><span class="pana-pagination__summary">1–25 of 240</span><span class="pana-pagination__controls"><button type="button" class="pana-pagination__step" aria-label="Previous page"><svg class="" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-left-01"><path d="M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button><input class="pana-pagination__input" type="number" value="1" min="1" max="10" aria-label="Page"><span class="pana-pagination__total">of 10</span><button type="button" class="pana-pagination__step" aria-label="Next page"><svg class="" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-right-01"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></span></nav>
```

#### Dots

```html

<nav class="pana-pagination" aria-label="Slides" data-pana-pagination="" data-pages="5"><div class="pana-pagination__dots" role="radiogroup"><button type="button" class="pana-pagination__dot" role="radio" aria-checked="true" aria-label="Page 1"></button><button type="button" class="pana-pagination__dot" role="radio" aria-checked="false" aria-label="Page 2"></button><button type="button" class="pana-pagination__dot" role="radio" aria-checked="false" aria-label="Page 3"></button><button type="button" class="pana-pagination__dot" role="radio" aria-checked="false" aria-label="Page 4"></button><button type="button" class="pana-pagination__dot" role="radio" aria-checked="false" aria-label="Page 5"></button></div></nav>
```
