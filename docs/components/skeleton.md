# Skeleton

A pulsing loading placeholder.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![skeleton light](../screenshots/skeleton-light.png) | ![skeleton dark](../screenshots/skeleton-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/skeleton/skeleton.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/skeleton/skeleton.css) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/skeleton.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/skeleton.html) |

## Spec

### Description

A placeholder that previews the shape of known content while that content loads.

### When to use and when not

#### Use when

Use it while fetching a known layout, such as a list of messages, a set of product cards, or a profile with a photo and text.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A small busy indicator where the shape is unknown or inside a button. | [Spinner](spinner.md) |
| Measurable progress. | [ProgressBar](progressbar.md) |
| Loading finished, but there is no content to show. | [EmptyState](emptystate.md) |

### Dependencies

- CSS: `components/skeleton/skeleton.css`. No JS.

### Example

```html
<div aria-busy="true" aria-label="Loading messages">
  <div class="pana-skeleton pana-skeleton--rounded" aria-hidden="true" style="--pana-skeleton-width: 36px; --pana-skeleton-height: 36px"></div>
  <div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 240px; --pana-skeleton-height: 16px; --pana-skeleton-index: 1"></div>
  <div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 180px; --pana-skeleton-height: 16px; --pana-skeleton-index: 2"></div>
</div>
```

### Variants and states

- Size: `--pana-skeleton-width` / `--pana-skeleton-height` (default 100% of the parent).
- Stagger: `--pana-skeleton-index: n` delays the pulse by 1000ms + n × 100ms so a list ripples.
- Radius: container (default), `pana-skeleton--radius-none`, `--radius-inner`, `--radius-element`, `--rounded`.

### Behavior and accessibility

- Keep `aria-hidden="true"` on each skeleton and mark the loading region `aria-busy="true"` (with a label).
- Reduced motion holds still; more contrast darkens it; forced colors paint GrayText.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Skeleton

#### Showcase

```html

<div style="display:flex;flex-direction:column;gap:16px;width:300px"><div style="display:flex;gap:16px;align-items:center"><div class="pana-skeleton pana-skeleton--rounded" aria-hidden="true" style="--pana-skeleton-width: 64px; --pana-skeleton-height: 64px; --pana-skeleton-index: 0"></div><div style="display:flex;flex-direction:column;gap:8px"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 160px; --pana-skeleton-height: 20px; --pana-skeleton-index: 1"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 80px; --pana-skeleton-height: 16px; --pana-skeleton-index: 2"></div></div></div><div style="display:flex;flex-direction:column;gap:8px"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 90%; --pana-skeleton-height: 16px; --pana-skeleton-index: 3"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 100%; --pana-skeleton-height: 16px; --pana-skeleton-index: 4"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 75%; --pana-skeleton-height: 16px; --pana-skeleton-index: 5"></div></div></div>
```

#### Card skeleton

```html

<div class="pana-card" style="width:320px"><div style="display:flex;flex-direction:column;gap:12px"><div style="display:flex;gap:12px;align-items:center"><div class="pana-skeleton pana-skeleton--rounded" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 0"></div><div style="display:flex;flex-direction:column;gap:4px"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 120px; --pana-skeleton-height: 14px; --pana-skeleton-index: 1"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 80px; --pana-skeleton-height: 12px; --pana-skeleton-index: 2"></div></div></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 100%; --pana-skeleton-height: 14px; --pana-skeleton-index: 3"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 90%; --pana-skeleton-height: 14px; --pana-skeleton-index: 4"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 75%; --pana-skeleton-height: 14px; --pana-skeleton-index: 5"></div></div></div>
```

#### Staggered list

```html

<div style="display:flex;flex-direction:column;gap:8px"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 300px; --pana-skeleton-height: 16px; --pana-skeleton-index: 0"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 280px; --pana-skeleton-height: 16px; --pana-skeleton-index: 1"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 320px; --pana-skeleton-height: 16px; --pana-skeleton-index: 2"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 260px; --pana-skeleton-height: 16px; --pana-skeleton-index: 3"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 290px; --pana-skeleton-height: 16px; --pana-skeleton-index: 4"></div></div>
```

#### Table row skeleton

```html

<div style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;gap:16px;align-items:center"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 50px; --pana-skeleton-height: 16px; --pana-skeleton-index: 0"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 180px; --pana-skeleton-height: 16px; --pana-skeleton-index: 1"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 100px; --pana-skeleton-height: 16px; --pana-skeleton-index: 2"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 80px; --pana-skeleton-height: 16px; --pana-skeleton-index: 3"></div></div><div style="display:flex;gap:16px;align-items:center"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 50px; --pana-skeleton-height: 16px; --pana-skeleton-index: 4"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 180px; --pana-skeleton-height: 16px; --pana-skeleton-index: 5"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 100px; --pana-skeleton-height: 16px; --pana-skeleton-index: 6"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 80px; --pana-skeleton-height: 16px; --pana-skeleton-index: 7"></div></div><div style="display:flex;gap:16px;align-items:center"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 50px; --pana-skeleton-height: 16px; --pana-skeleton-index: 8"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 180px; --pana-skeleton-height: 16px; --pana-skeleton-index: 9"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 100px; --pana-skeleton-height: 16px; --pana-skeleton-index: 10"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 80px; --pana-skeleton-height: 16px; --pana-skeleton-index: 11"></div></div><div style="display:flex;gap:16px;align-items:center"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 50px; --pana-skeleton-height: 16px; --pana-skeleton-index: 12"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 180px; --pana-skeleton-height: 16px; --pana-skeleton-index: 13"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 100px; --pana-skeleton-height: 16px; --pana-skeleton-index: 14"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 80px; --pana-skeleton-height: 16px; --pana-skeleton-index: 15"></div></div></div>
```

#### radius: none, 1 (inner), 2 (element), 3 (container, default), rounded

```html

<div style="display:flex;gap:16px;align-items:center"><div class="pana-skeleton pana-skeleton--radius-none" aria-hidden="true" style="--pana-skeleton-width: 64px; --pana-skeleton-height: 64px; --pana-skeleton-index: 0"></div><div class="pana-skeleton pana-skeleton--radius-inner" aria-hidden="true" style="--pana-skeleton-width: 64px; --pana-skeleton-height: 64px; --pana-skeleton-index: 1"></div><div class="pana-skeleton pana-skeleton--radius-element" aria-hidden="true" style="--pana-skeleton-width: 64px; --pana-skeleton-height: 64px; --pana-skeleton-index: 2"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 64px; --pana-skeleton-height: 64px; --pana-skeleton-index: 3"></div><div class="pana-skeleton pana-skeleton--rounded" aria-hidden="true" style="--pana-skeleton-width: 64px; --pana-skeleton-height: 64px; --pana-skeleton-index: 4"></div></div>
```

#### width / height: px or % (defaults fill the parent)

```html

<div style="display:flex;flex-direction:column;gap:8px"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 240px; --pana-skeleton-height: 16px; --pana-skeleton-index: 0"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 50%; --pana-skeleton-height: 16px; --pana-skeleton-index: 1"></div><div style="width:200px;height:40px"><div class="pana-skeleton" aria-hidden="true"></div></div></div>
```

#### index: stagger 1000ms + index × 100ms

```html

<div style="display:flex;gap:8px;align-items:center"><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 0"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 1"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 2"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 3"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 4"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 5"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 6"></div><div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 40px; --pana-skeleton-height: 40px; --pana-skeleton-index: 7"></div></div>
```
