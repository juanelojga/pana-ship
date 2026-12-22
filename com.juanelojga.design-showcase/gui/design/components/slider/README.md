# Slider

Gallery: [gallery/slider.html](../../gallery/slider.html)

## Description

A draggable control for choosing one numeric value or a range, with optional marks and a value display.

## When to use and when not

### Use when

Use it for adjusting volume, choosing a price range, or setting another numeric value where dragging is more useful than typing an exact number.

### Use another component when

| Need | Use instead |
| --- | --- |
| Exact numbers. | [NumberInput](../numberinput/README.md) |
| Showing progress, not setting a value. | [ProgressBar](../progressbar/README.md) |
| A few discrete named options. | [SegmentedControl](../segmentedcontrol/README.md) / [RadioList](../radiolist/README.md) |

## Dependencies

- CSS: `components/slider/slider.css`; `components/textinput/textinput.css` for the Field label and status.
- JS: `components/slider/slider.js`.

## Example

```html
<div class="pana-field">
  <div class="pana-field__labels"><span class="pana-field__label" id="vol">Volume</span></div>
  <div class="pana-slider" data-value="50" aria-labelledby="vol"></div>
</div>

<div class="pana-field">
  <div class="pana-field__labels"><span class="pana-field__label" id="temp">Comfort range</span></div>
  <div class="pana-slider" data-min="50" data-max="90" data-value="65,75" data-min-steps="2"
       data-format="{v}°F" data-marks="50:50,70:70,90:90" aria-labelledby="temp"></div>
</div>

<script>
  document.querySelector('.pana-slider').addEventListener('pana-change-end', (e) => console.log(e.detail.value));
</script>
```

## Variants and states

- Values: `data-min` / `data-max` / `data-step` (0 / 100 / 1); `data-value="20,80"` makes a range, `data-min-steps` keeps the thumbs apart.
- Display: `data-display="tooltip"` (default, on hover/focus), `"text"` beside the track, `"none"`; `data-format="{v}°F"`.
- Marks: `data-marks="0:0,25:25"` (value:label).
- Disabled: `aria-disabled="true"` on the host.
- Script control: `PanaSlider.attach(el).set([0, 12000])`.

## Behavior and accessibility

- Thumbs are `role="slider"`, labelled by the host's `aria-labelledby`.
- Arrows step (ArrowRight grows, mirrored in RTL), PageUp/PageDown 10 steps, Home/End to the bounds. Pressing the track jumps the nearest thumb.
- Fires `pana-change` (live) and `pana-change-end` with `{detail: {value}}` (a number, or an array for a range).
