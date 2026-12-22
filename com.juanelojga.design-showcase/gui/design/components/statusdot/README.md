# StatusDot

Gallery: [gallery/statusdot.html](../../gallery/statusdot.html)

## Description

A small colored marker beside text that identifies a state, such as online, offline, or priority. The text must convey the meaning without relying on color alone.

## When to use and when not

### Use when

Use it beside labels such as Online, Offline, or High priority in compact rows and table cells.

### Use another component when

| Need | Use instead |
| --- | --- |
| A labelled pill that stands out more. | [Badge](../badge/README.md) |
| Presence on a person. | [Avatar](../avatar/README.md) status (`pana-avatar__status`) |
| Progress, not state. | [ProgressBar](../progressbar/README.md) |

## Dependencies

- CSS: `components/statusdot/statusdot.css`. No JS.

## Example

```html
<span class="pana-status-dot pana-status-dot--success" role="img" aria-label="Done"></span>

<span><span class="pana-status-dot pana-status-dot--error" aria-hidden="true"></span> Urgent</span>
```

## Variants and states

- neutral (default), `pana-status-dot--accent`, `--success`, `--warning`, `--error`.

## Behavior and accessibility

- Color alone does not carry meaning: either give the dot `role="img"` and an `aria-label`, or put a visible label next to it and mark the dot `aria-hidden="true"`.
