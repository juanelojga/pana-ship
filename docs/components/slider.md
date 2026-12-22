# Slider

Single value or range slider with marks.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![slider light](../screenshots/slider-light.png) | ![slider dark](../screenshots/slider-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/slider/slider.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/slider/slider.css), [`components/slider/slider.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/slider/slider.js) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/slider.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/slider.html) |

## Spec

### Description

A draggable control for choosing one numeric value or a range, with optional marks and a value display.

### When to use and when not

#### Use when

Use it for adjusting volume, choosing a price range, or setting another numeric value where dragging is more useful than typing an exact number.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Exact numbers. | [NumberInput](numberinput.md) |
| Showing progress, not setting a value. | [ProgressBar](progressbar.md) |
| A few discrete named options. | [SegmentedControl](segmentedcontrol.md) / [RadioList](radiolist.md) |

### Dependencies

- CSS: `components/slider/slider.css`; `components/textinput/textinput.css` for the Field label and status.
- JS: `components/slider/slider.js`.

### Example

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

### Variants and states

- Values: `data-min` / `data-max` / `data-step` (0 / 100 / 1); `data-value="20,80"` makes a range, `data-min-steps` keeps the thumbs apart.
- Display: `data-display="tooltip"` (default, on hover/focus), `"text"` beside the track, `"none"`; `data-format="{v}°F"`.
- Marks: `data-marks="0:0,25:25"` (value:label).
- Disabled: `aria-disabled="true"` on the host.
- Script control: `PanaSlider.attach(el).set([0, 12000])`.

### Behavior and accessibility

- Thumbs are `role="slider"`, labelled by the host's `aria-labelledby`.
- Arrows step (ArrowRight grows, mirrored in RTL), PageUp/PageDown 10 steps, Home/End to the bounds. Pressing the track jumps the nearest thumb.
- Fires `pana-change` (live) and `pana-change-end` with `{detail: {value}}` (a number, or an array for a range).

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Slider

#### Showcase

```html

<div class="pana-field" style="width:300px"><div class="pana-field__labels"><span class="pana-field__label" id="sl1">Volume</span></div><div class="pana-slider" aria-labelledby="sl1" data-value="50"></div></div>
```

#### Range slider

```html

<div class="pana-field" style="width:300px"><div class="pana-field__labels"><span class="pana-field__label" id="sl2">Price range</span></div><div class="pana-slider" aria-labelledby="sl2" data-value="20,80"></div></div>
```

#### Formatted value (valueDisplay=text)

```html

<div class="pana-field" style="width:300px"><div class="pana-field__labels"><span class="pana-field__label" id="sl3">Temperature</span></div><div class="pana-slider" aria-labelledby="sl3" data-value="72" data-min="60" data-max="90" data-display="text" data-format="{v}°F"></div></div>
```

#### With marks

```html

<div class="pana-field" style="width:300px"><div class="pana-field__labels"><span class="pana-field__label" id="sl4">Volume</span></div><div class="pana-slider" aria-labelledby="sl4" data-value="50" data-marks="0:0,25:25,50:50,75:75,100:100"></div></div>
```

#### With status

```html

<div style="width:300px;display:flex;flex-direction:column;gap:24px"><div class="pana-field" style=""><div class="pana-field__labels"><span class="pana-field__label" id="sl5">CPU Usage</span></div><div class="pana-slider" aria-labelledby="sl5" data-value="95"></div><div class="pana-field__status pana-field__status--detached pana-field__status--error">CPU usage is critically high</div></div><div class="pana-field" style=""><div class="pana-field__labels"><span class="pana-field__label" id="sl6">Memory</span></div><div class="pana-slider" aria-labelledby="sl6" data-value="50"></div><div class="pana-field__status pana-field__status--detached pana-field__status--warning">Memory usage is moderate</div></div><div class="pana-field" style=""><div class="pana-field__labels"><span class="pana-field__label" id="sl7">Disk</span></div><div class="pana-slider" aria-labelledby="sl7" data-value="75"></div><div class="pana-field__status pana-field__status--detached pana-field__status--success">Disk usage is healthy</div></div></div>
```

#### Disabled

```html

<div class="pana-field" style="width:300px"><div class="pana-field__labels"><span class="pana-field__label" id="sl8">Volume</span></div><div class="pana-slider" aria-labelledby="sl8" data-value="40" aria-disabled="true"></div></div>
```
