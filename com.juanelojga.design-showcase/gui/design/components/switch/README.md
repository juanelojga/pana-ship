# Switch

Gallery: [gallery/switch.html](../../gallery/switch.html)

## Description

An on/off control for a setting that takes effect immediately, such as enabling notifications.

## When to use and when not

### Use when

Use it in settings for immediate changes such as enabling notifications, pausing an automation, or turning a daily summary on or off.

### Use another component when

| Need | Use instead |
| --- | --- |
| A choice that is submitted with a form, or one of several options. | [Checkbox](../checkbox/README.md) |
| An on/off action in a toolbar (bold, pin). | [ToggleButton](../togglebutton/README.md) |
| Choosing between named modes rather than on/off. | [SegmentedControl](../segmentedcontrol/README.md) |

## Dependencies

- CSS: `components/switch/switch.css`. No JS.

## Example

```html
<label class="pana-switch-field">
  <input type="checkbox" role="switch" class="pana-switch" checked>
  <span class="pana-switch-field__labels">
    <span class="pana-switch-field__label">Notifications</span>
    <span class="pana-switch-field__description">Push and email</span>
  </span>
</label>
```

## Variants and states

- Sizes: md (40×24, default), `pana-switch--sm` (32×20).
- `pana-switch-field--label-start`: label first, switch at the row end (settings rows).
- On: accent fill; off: gray tint. Hover adds the hover overlay.
- Disabled: `disabled` or `aria-disabled="true"` (0.5 opacity, label goes text-disabled).

## Behavior and accessibility

- Native checkbox: Space toggles, `change` fires, forms work. `role="switch"` makes screen readers announce on/off.
- A bare switch without visible text needs `aria-label`. With `aria-disabled`, block changes yourself.
- RTL, reduced motion and forced colors handled.
