# Tooltip

Gallery: [gallery/tooltip.html](../../gallery/tooltip.html)

## Description

A short text hint shown beside a control on hover or keyboard focus. It supplies a name or supplementary context without taking space in the page layout.

## When to use and when not

### Use when

Use it to name an icon-only button, reveal a truncated label, or add a few words of optional context on hover or keyboard focus.

### Use another component when

| Need | Use instead |
| --- | --- |
| Help text behind an "i" button that can be pinned open. | [InfoTip](../infotip/README.md) |
| Interactive or longer content. | [Popover](../popover/README.md) |
| Help everyone needs, shown inline. | Field description |

### Usage notes

- Never put the only copy of important information in a tooltip.

## Dependencies

- CSS: `components/tooltip/tooltip.css`; `components/button/button.css` and `components/icon/icon.css` for the trigger here.
- JS: `components/tooltip/tooltip.js`.

## Example

```html
<button type="button" class="pana-button pana-button--secondary" data-pana-tooltip="Sort by due date">Sort</button>
<button type="button" class="pana-button pana-button--ghost pana-icon-button" aria-label="Filter" data-pana-tooltip="Filter" data-placement="below"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="filter"><path d="M8.85746 12.5061C6.36901 10.6456 4.59564 8.59915 3.62734 7.44867C3.3276 7.09253 3.22938 6.8319 3.17033 6.3728C2.96811 4.8008 2.86701 4.0148 3.32795 3.5074C3.7889 3 4.60404 3 6.23433 3H17.7657C19.396 3 20.2111 3 20.672 3.5074C21.133 4.0148 21.0319 4.8008 20.8297 6.37281C20.7706 6.83191 20.6724 7.09254 20.3726 7.44867C19.403 8.60062 17.6261 10.6507 15.1326 12.5135C14.907 12.6821 14.7583 12.9567 14.7307 13.2614C14.4837 15.992 14.2559 17.4876 14.1141 18.2442C13.8853 19.4657 12.1532 20.2006 11.226 20.8563C10.6741 21.2466 10.0043 20.782 9.93278 20.1778C9.79643 19.0261 9.53961 16.6864 9.25927 13.2614C9.23409 12.9539 9.08486 12.6761 8.85746 12.5061Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>

<script>PanaTooltip.init(document);</script>
```

## Variants and states

- `data-pana-tooltip`: the text. `data-placement`: `above` (default), `below`, `start`, `end`; flips when there is no room and stays 8px inside the viewport.
- Long text wraps onto several lines; tooltip.js marks the hint `data-multiline` and it takes a smaller radius.
- Script: `PanaTooltip.attach(trigger, text, {placement, delay, hideDelay})` returns `{show, hide, setText, isOpen, el}`.

## Behavior and accessibility

- Shows after 200ms of hover with a 100ms grace to move onto it; keyboard focus (`:focus-visible`) shows it at once. Pressing the trigger, Escape or scrolling hides it. On touch, a tap toggles it on triggers that do nothing else.
- The hint is `role="tooltip"` and linked with `aria-describedby` (skipped when it repeats the `aria-label`).
- A trigger that is not focusable (an icon) gets `tabindex="0"`, `role="img"` and the text as its label.
