# RadioList

A labelled group of radio buttons for picking one option.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![radiolist light](../screenshots/radiolist-light.png) | ![radiolist dark](../screenshots/radiolist-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/radiolist/radiolist.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/radiolist/radiolist.css) |
| Requires | [TextInput](textinput.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/radiolist.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/radiolist.html) |

## Spec

### Description

A labelled set of visible options where the person can select only one at a time.

### When to use and when not

#### Use when

Use it for a small set of mutually exclusive form choices, such as delivery speed, billing frequency, or an export format that the person should compare side by side.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A short list needs a compact popup rather than visible options. | [Selector](selector.md) |
| Switching a view or mode immediately, not a form value. | [SegmentedControl](segmentedcontrol.md) |
| Several options can be on. | [CheckboxList](checkboxlist.md) |
| Options that need rich content (plans with prices and features). | [Card](card.md) with `pana-card--selectable` |
| Settings-style single choice that applies immediately. | [List](list.md) choice rows |

### Dependencies

- CSS: `components/radiolist/radiolist.css`, `components/textinput/textinput.css` (Field label, description, status). No JS.

### Example

```html
<div class="pana-field" role="radiogroup" aria-labelledby="pl">
  <div class="pana-field__labels"><span class="pana-field__label" id="pl">Plan</span></div>
  <div class="pana-radio-list">
    <label class="pana-radio-list__item">
      <input type="radio" class="pana-radio" name="plan" value="free" checked>
      <span class="pana-radio-list__content">
        <span class="pana-radio-list__label">Free</span>
        <span class="pana-radio-list__description">Up to 3 projects</span>
      </span>
    </label>
    <label class="pana-radio-list__item">
      <input type="radio" class="pana-radio" name="plan" value="pro">
      <span class="pana-radio-list__content">
        <span class="pana-radio-list__label">Pro</span>
        <span class="pana-radio-list__description">Unlimited projects</span>
      </span>
    </label>
  </div>
</div>
```

### Variants and states

- Orientation: vertical (default), `pana-radio-list--horizontal`.
- Radio size: md 24px (default), `pana-radio--sm` 20px.
- End content: any element after `__content` inside the item (a price).
- Status: `pana-field__status pana-field__status--detached pana-field__status--error` after the list, with `aria-invalid` on the group.
- Disabled: `disabled` on the input (row content dims).

### Behavior and accessibility

- Native radios: Tab enters the group, arrow keys move and select. Hover tints the whole row.
- `role="radiogroup"` on the field with `aria-labelledby` the label; add `aria-required` when required.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### RadioList

#### Showcase

```html

<div class="pana-field" role="radiogroup" aria-labelledby="rg1l"><div class="pana-field__labels"><span class="pana-field__label" id="rg1l">Notification preference</span></div><div class="pana-radio-list"><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg1" value="email"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Email</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg1" value="sms"><span class="pana-radio-list__content"><span class="pana-radio-list__label">SMS</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg1" value="push"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Push notification</span></span></label></div></div>
```

#### With descriptions

```html

<div class="pana-field" role="radiogroup" aria-labelledby="rg2l" aria-describedby="rg2d"><div class="pana-field__labels"><span class="pana-field__label" id="rg2l">Notification preference</span><span class="pana-field__description" id="rg2d">Choose how you would like to be notified</span></div><div class="pana-radio-list"><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg2" value="email"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Email</span><span class="pana-radio-list__description">Receive notifications via email</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg2" value="sms"><span class="pana-radio-list__content"><span class="pana-radio-list__label">SMS</span><span class="pana-radio-list__description">Standard messaging rates apply</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg2" value="push"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Push notification</span><span class="pana-radio-list__description">Instant alerts on your device</span></span></label></div></div>
```

#### Horizontal layout

```html

<div class="pana-field" role="radiogroup" aria-labelledby="rg3l"><div class="pana-field__labels"><span class="pana-field__label" id="rg3l">Size</span></div><div class="pana-radio-list pana-radio-list--horizontal"><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg3" value="sm"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Small</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg3" value="md" checked=""><span class="pana-radio-list__content"><span class="pana-radio-list__label">Medium</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg3" value="lg"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Large</span></span></label></div></div>
```

#### Pricing tier (end content)

```html

<div class="pana-field" role="radiogroup" aria-labelledby="rg4l"><div class="pana-field__labels"><span class="pana-field__label" id="rg4l">Plan</span></div><div class="pana-radio-list"><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg4" value="free"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Free</span></span><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">$0/mo</span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg4" value="pro"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Pro</span></span><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">$9/mo</span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg4" value="enterprise"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Enterprise</span></span><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">Custom</span></label></div></div>
```

#### With validation (pick one to clear the error)

```html

<div class="pana-field" role="radiogroup" aria-labelledby="rg5l" aria-describedby="rg5s" aria-required="true" aria-invalid="true"><div class="pana-field__labels"><span class="pana-field__label" id="rg5l">Notification preference <span class="pana-field__marker">Required</span></span></div><div class="pana-radio-list"><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg5" value="email" required=""><span class="pana-radio-list__content"><span class="pana-radio-list__label">Email</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg5" value="sms" required=""><span class="pana-radio-list__content"><span class="pana-radio-list__label">SMS</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="rg5" value="push" required=""><span class="pana-radio-list__content"><span class="pana-radio-list__label">Push notification</span></span></label></div><div class="pana-field__status pana-field__status--detached pana-field__status--error" id="rg5s" data-status="">Please select a notification method</div></div>
```

#### Small size and disabled option

```html

<div class="pana-field" role="radiogroup" aria-labelledby="rg6l"><div class="pana-field__labels"><span class="pana-field__label" id="rg6l">Density</span></div><div class="pana-radio-list"><label class="pana-radio-list__item"><input type="radio" class="pana-radio pana-radio--sm" name="rg6" value="c"><span class="pana-radio-list__content"><span class="pana-radio-list__label">Compact</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio pana-radio--sm" name="rg6" value="b" checked=""><span class="pana-radio-list__content"><span class="pana-radio-list__label">Balanced</span></span></label><label class="pana-radio-list__item"><input type="radio" class="pana-radio pana-radio--sm" name="rg6" value="__dis" disabled=""><span class="pana-radio-list__content"><span class="pana-radio-list__label">Disabled option</span></span></label></div></div>
```
