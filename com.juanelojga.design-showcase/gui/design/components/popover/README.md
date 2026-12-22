# Popover

Gallery: [gallery/popover.html](../../gallery/popover.html)

## Description

A small surface anchored to its trigger for extra details or a brief interaction, without blocking the whole page.

## When to use and when not

### Use when

Use it for secondary actions, inline confirmations, or supplementary information that does not warrant a full dialog, like quick settings, a small share form, or extra details beside the button or item that opened them.

### Use another component when

| Need | Use instead |
| --- | --- |
| Blocking tasks, longer forms, anything that needs a scrim. | [Dialog](../dialog/README.md) |
| A list of actions. | [Dropdown](../dropdown/README.md) |
| One value chosen from a predefined list. | [Selector](../selector/README.md) |
| Short read-only text on hover or focus. | [Tooltip](../tooltip/README.md) / [InfoTip](../infotip/README.md) |
| Larger content needs a bottom panel on a narrow screen. | [BottomSheet](../bottomsheet/README.md) |

## Dependencies

- CSS: `components/popover/popover.css`; `components/button/button.css` for the trigger.
- JS: `components/popover/popover.js`.

## Example

```html
<button type="button" class="pana-button pana-button--secondary" aria-haspopup="dialog" aria-controls="settings">Settings</button>
<div class="pana-popover" id="settings" popover="auto" role="dialog" aria-modal="true" aria-label="Settings"
     data-placement="below" data-alignment="start" style="width: 280px">
  <p>Board settings go here.</p>
  <button type="button" class="pana-button pana-button--primary">Save</button>
</div>
```

## Variants and states

- `data-placement`: `below` (default), `above`, `start`, `end`; flips when it does not fit; start/end follow RTL.
- `data-alignment`: `start` (default), `center`, `end`.
- Width via `style="width: …"`, capped to the viewport; scrolls when taller.
- Padding `--pana-popover-padding` (12px); `0` for flush content.
- `data-autofocus="false"` keeps focus on the trigger. `data-close-button="false"` skips the visually hidden "Close popover" button (`data-close-label` renames it). `data-static` renders in the page flow for previews.

## Behavior and accessibility

- Any button with `aria-controls="<id>"` toggles it (auto), or `PanaPopover.attach(trigger)` → `{open, close, isOpen, el}`.
- Escape and an outside click close it. Opening moves focus to the first control inside; closing returns it to the trigger.
- The trigger gets `aria-expanded`; `pana-open-change` fires with `{detail: {isOpen}}`.
- Give the surface `role="dialog"` and an `aria-label`.
