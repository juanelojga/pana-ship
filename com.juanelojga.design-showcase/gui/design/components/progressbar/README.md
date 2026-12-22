# ProgressBar

Gallery: [gallery/progressbar.html](../../gallery/progressbar.html)

## Description

A horizontal track showing progress or an amount relative to a total. An animated mode indicates work whose progress cannot yet be measured.

## When to use and when not

### Use when

Use it to show upload completion, storage usage, quota consumption, or an ongoing page refresh.

### Use another component when

| Need | Use instead |
| --- | --- |
| A small busy indicator inside a button or area with no measurable progress. | [Spinner](../spinner/README.md) |
| Content placeholders while a layout loads. | [Skeleton](../skeleton/README.md) |
| A value the person sets. | [Slider](../slider/README.md) |

## Dependencies

- CSS: `components/progressbar/progressbar.css`. No JS.

## Example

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

## Variants and states

- Progress: `--pana-progress` (0–100%) on the root; update it together with `aria-valuenow`.
- Variants: accent (default), `pana-progress-bar--success`, `--warning`, `--error`, `--neutral`; `--disabled`.
- `pana-progress-bar--indeterminate`: a sliding fill; drop `aria-valuenow`.
- Marks: `<span class="pana-progress-bar__mark" style="inset-inline-start: 75%">` inside the track-box; `data-on-fill` takes the variant's on-color.
- The header is optional.

## Behavior and accessibility

- The track is `role="progressbar"` with `aria-valuenow/min/max` and `aria-labelledby` (or `aria-label`); the visible value is `aria-hidden` to avoid double reading.
- The fill animates by transform; under `prefers-reduced-motion` the indeterminate bar pulses instead of sliding.
