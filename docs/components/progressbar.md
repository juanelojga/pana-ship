# ProgressBar

Determinate or indeterminate progress, with optional label and value.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![progressbar light](../screenshots/progressbar-light.png) | ![progressbar dark](../screenshots/progressbar-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/progressbar/progressbar.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/progressbar/progressbar.css) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/progressbar.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/progressbar.html) |

## Spec

### Description

A horizontal track showing progress or an amount relative to a total. An animated mode indicates work whose progress cannot yet be measured.

### When to use and when not

#### Use when

Use it to show upload completion, storage usage, quota consumption, or an ongoing page refresh.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A small busy indicator inside a button or area with no measurable progress. | [Spinner](spinner.md) |
| Content placeholders while a layout loads. | [Skeleton](skeleton.md) |
| A value the person sets. | [Slider](slider.md) |

### Dependencies

- CSS: `components/progressbar/progressbar.css`. No JS.

### Example

```html
<div class="pana-progress-bar" style="--pana-progress: 60%">
  <div class="pana-progress-bar__header">
    <span class="pana-progress-bar__label" id="p1">Storage used</span>
    <span class="pana-progress-bar__value" aria-hidden="true">60%</span>
  </div>
  <div class="pana-progress-bar__track-box">
    <div class="pana-progress-bar__track" role="progressbar" aria-labelledby="p1"
         aria-valuenow="60" aria-valuemin="0" aria-valuemax="100">
      <div class="pana-progress-bar__fill"></div>
    </div>
  </div>
</div>
```

### Variants and states

- Progress: `--pana-progress` (0–100%) on the root; update it together with `aria-valuenow`.
- Variants: accent (default), `pana-progress-bar--success`, `--warning`, `--error`, `--neutral`; `--disabled`.
- `pana-progress-bar--indeterminate`: a sliding fill; drop `aria-valuenow`.
- Marks: `<span class="pana-progress-bar__mark" style="inset-inline-start: 75%">` inside the track-box; `data-on-fill` takes the variant's on-color.
- The header is optional.

### Behavior and accessibility

- The track is `role="progressbar"` with `aria-valuenow/min/max` and `aria-labelledby` (or `aria-label`); the visible value is `aria-hidden` to avoid double reading.
- The fill animates by transform; under `prefers-reduced-motion` the indeterminate bar pulses instead of sliding.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### ProgressBar

#### Showcase

```html

<div class="pana-progress-bar" style="--pana-progress:60%;width:300px"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb1">Progress</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb1" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100"><div class="pana-progress-bar__fill"></div></div></div></div>
```

#### With value label

```html

<div class="pana-progress-bar" style="--pana-progress:75%;width:300px"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb2">Storage used</span><span class="pana-progress-bar__value" aria-hidden="true">75%</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb2" aria-valuenow="75" aria-valuemin="0" aria-valuemax="100"><div class="pana-progress-bar__fill"></div></div></div></div>
```

#### Semantic variants

```html

<div style="display:flex;flex-direction:column;gap:16px;width:100%;max-width:300px"><div class="pana-progress-bar pana-progress-bar--accent" style="--pana-progress:60%;"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb3">Accent</span><span class="pana-progress-bar__value" aria-hidden="true">60%</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb3" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100"><div class="pana-progress-bar__fill"></div></div></div></div><div class="pana-progress-bar pana-progress-bar--success" style="--pana-progress:80%;"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb4">Positive</span><span class="pana-progress-bar__value" aria-hidden="true">80%</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb4" aria-valuenow="80" aria-valuemin="0" aria-valuemax="100"><div class="pana-progress-bar__fill"></div></div></div></div><div class="pana-progress-bar pana-progress-bar--warning" style="--pana-progress:50%;"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb5">Warning</span><span class="pana-progress-bar__value" aria-hidden="true">50%</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb5" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100"><div class="pana-progress-bar__fill"></div></div></div></div><div class="pana-progress-bar pana-progress-bar--error" style="--pana-progress:92%;"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb6">Negative</span><span class="pana-progress-bar__value" aria-hidden="true">92%</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb6" aria-valuenow="92" aria-valuemin="0" aria-valuemax="100"><div class="pana-progress-bar__fill"></div></div></div></div><div class="pana-progress-bar pana-progress-bar--neutral" style="--pana-progress:35%;"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb7">Neutral</span><span class="pana-progress-bar__value" aria-hidden="true">35%</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb7" aria-valuenow="35" aria-valuemin="0" aria-valuemax="100"><div class="pana-progress-bar__fill"></div></div></div></div></div>
```

#### Indeterminate

```html

<div class="pana-progress-bar pana-progress-bar--indeterminate" style="--pana-progress:0%;width:300px"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb8">Loading...</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb8"><div class="pana-progress-bar__fill"></div></div></div></div>
```

#### Custom format

```html

<div style="width:300px;display:flex;flex-direction:column;gap:4px"><div class="pana-progress-bar" style="--pana-progress:64%;"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb9">Disk usage</span><span class="pana-progress-bar__value" aria-hidden="true">3.2 GB / 5 GB</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb9" aria-valuenow="64" aria-valuemin="0" aria-valuemax="100" aria-valuetext="3.2 GB / 5 GB"><div class="pana-progress-bar__fill"></div></div></div></div><small>1.8 GB remaining</small></div>
```

#### Live value (click to change)

```html

<div id="live" class="pana-progress-bar" style="--pana-progress:30%;width:300px"><div class="pana-progress-bar__header"><span class="pana-progress-bar__label" id="pb10">Upload</span><span class="pana-progress-bar__value" aria-hidden="true">30%</span></div><div class="pana-progress-bar__track-box"><div class="pana-progress-bar__track" role="progressbar" aria-labelledby="pb10" aria-valuenow="30" aria-valuemin="0" aria-valuemax="100"><div class="pana-progress-bar__fill"></div></div></div></div><button type="button" class="pana-button pana-button--secondary pana-button--sm" style="margin-top:8px" onclick="var e=document.getElementById('live'),v=(parseInt(e.style.getPropertyValue('--pana-progress'))+35)%101;e.style.setProperty('--pana-progress',v+'%');e.querySelector('.pana-progress-bar__value').textContent=v+'%';e.querySelector('[role=progressbar]').setAttribute('aria-valuenow',v)">Advance</button>
```
