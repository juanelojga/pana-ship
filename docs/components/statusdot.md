# StatusDot

An 8px colored dot that marks a state, usually next to a short label.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![statusdot light](../screenshots/statusdot-light.png) | ![statusdot dark](../screenshots/statusdot-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/statusdot/statusdot.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/statusdot/statusdot.css) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/statusdot.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/statusdot.html) |

## Spec

### Description

A small colored marker beside text that identifies a state, such as online, offline, or priority. The text must convey the meaning without relying on color alone.

### When to use and when not

#### Use when

Use it beside labels such as Online, Offline, or High priority in compact rows and table cells.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A labelled pill that stands out more. | [Badge](badge.md) |
| Presence on a person. | [Avatar](avatar.md) status (`pana-avatar__status`) |
| Progress, not state. | [ProgressBar](progressbar.md) |

### Dependencies

- CSS: `components/statusdot/statusdot.css`. No JS.

### Example

```html
<span class="pana-status-dot pana-status-dot--success" role="img" aria-label="Done"></span>

<span><span class="pana-status-dot pana-status-dot--error" aria-hidden="true"></span> Urgent</span>
```

### Variants and states

- neutral (default), `pana-status-dot--accent`, `--success`, `--warning`, `--error`.

### Behavior and accessibility

- Color alone does not carry meaning: either give the dot `role="img"` and an `aria-label`, or put a visible label next to it and mark the dot `aria-hidden="true"`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### StatusDot

```html

<div class="gallery-row" style="gap:var(--pana-space-3); align-items:center">
  <span class="gallery-row" style="gap:var(--pana-space-1); align-items:center"><span class="pana-status-dot" role="img" aria-label="neutral"></span><small>neutral</small></span>
  <span class="gallery-row" style="gap:var(--pana-space-1); align-items:center"><span class="pana-status-dot pana-status-dot--accent" role="img" aria-label="accent"></span><small>accent</small></span>
  <span class="gallery-row" style="gap:var(--pana-space-1); align-items:center"><span class="pana-status-dot pana-status-dot--warning" role="img" aria-label="warning"></span><small>warning</small></span>
  <span class="gallery-row" style="gap:var(--pana-space-1); align-items:center"><span class="pana-status-dot pana-status-dot--success" role="img" aria-label="success"></span><small>success</small></span>
  <span class="gallery-row" style="gap:var(--pana-space-1); align-items:center"><span class="pana-status-dot pana-status-dot--error" role="img" aria-label="error"></span><small>error</small></span>
</div>
```
