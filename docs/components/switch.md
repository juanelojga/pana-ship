# Switch

An on/off toggle on a native `<input type="checkbox" role="switch">`.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![switch light](../screenshots/switch-light.png) | ![switch dark](../screenshots/switch-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/switch/switch.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/switch/switch.css) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/switch.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/switch.html) |

## Spec

### Description

An on/off control for a setting that takes effect immediately, such as enabling notifications.

### When to use and when not

#### Use when

Use it in settings for immediate changes such as enabling notifications, pausing an automation, or turning a daily summary on or off.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A choice that is submitted with a form, or one of several options. | [Checkbox](checkbox.md) |
| An on/off action in a toolbar (bold, pin). | [ToggleButton](togglebutton.md) |
| Choosing between named modes rather than on/off. | [SegmentedControl](segmentedcontrol.md) |

### Dependencies

- CSS: `components/switch/switch.css`. No JS.

### Example

```html
<label class="pana-switch-field">
  <input type="checkbox" role="switch" class="pana-switch" checked>
  <span class="pana-switch-field__labels">
    <span class="pana-switch-field__label">Notifications</span>
    <span class="pana-switch-field__description">Push and email</span>
  </span>
</label>
```

### Variants and states

- Sizes: md (40×24, default), `pana-switch--sm` (32×20).
- `pana-switch-field--label-start`: label first, switch at the row end (settings rows).
- On: accent fill; off: gray tint. Hover adds the hover overlay.
- Disabled: `disabled` or `aria-disabled="true"` (0.5 opacity, label goes text-disabled).

### Behavior and accessibility

- Native checkbox: Space toggles, `change` fires, forms work. `role="switch"` makes screen readers announce on/off.
- A bare switch without visible text needs `aria-label`. With `aria-disabled`, block changes yourself.
- RTL, reduced motion and forced colors handled.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Switch

#### Basic

```html

<div style="display:flex;flex-direction:column;gap:12px">
  <label class="pana-switch-field"><input type="checkbox" role="switch" class="pana-switch" checked=""><span class="pana-switch-field__labels"><span class="pana-switch-field__label">Notifications</span></span></label>
  <label class="pana-switch-field"><input type="checkbox" role="switch" class="pana-switch"><span class="pana-switch-field__labels"><span class="pana-switch-field__label">Dark mode</span><span class="pana-switch-field__description">Follows the system when off.</span></span></label>
  <label class="pana-switch-field"><input type="checkbox" role="switch" class="pana-switch" aria-disabled="true" onclick="return false"><span class="pana-switch-field__labels"><span class="pana-switch-field__label">Disabled</span></span></label>
  <label class="pana-switch-field"><input type="checkbox" role="switch" class="pana-switch" checked="" aria-disabled="true" onclick="return false"><span class="pana-switch-field__labels"><span class="pana-switch-field__label">Disabled on</span></span></label>
</div>
```

#### Sizes (sm, md)

```html

<div class="gallery-row" style="gap:16px;align-items:center">
  <input type="checkbox" role="switch" class="pana-switch pana-switch--sm" aria-label="sm off">
  <input type="checkbox" role="switch" class="pana-switch pana-switch--sm" checked="" aria-label="sm on">
  <input type="checkbox" role="switch" class="pana-switch" aria-label="md off">
  <input type="checkbox" role="switch" class="pana-switch" checked="" aria-label="md on">
</div>
```

#### Label start (settings row)

```html

<div style="max-width:360px">
  <label class="pana-switch-field pana-switch-field--label-start"><input type="checkbox" role="switch" class="pana-switch" checked=""><span class="pana-switch-field__labels"><span class="pana-switch-field__label">Sync over cellular</span></span></label>
</div>
```
