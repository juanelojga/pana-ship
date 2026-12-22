# Avatar

A person or workspace picture, with initials or a placeholder icon when there is no image.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![avatar light](../screenshots/avatar-light.png) | ![avatar dark](../screenshots/avatar-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/avatar/avatar.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/avatar/avatar.css) |
| Requires | nothing |
| Used by | [AvatarGroup](avatargroup.md), [Chat](chat.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/avatar.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/avatar.html) |

## Spec

### Description

Avatar represents a person or team with a profile photo, initials, or a default icon.

### When to use and when not

#### Use when

Use it in comment headers, contact lists, chat messages, and user cards to show who a person is.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Several people in a row with a "+N" count. | [AvatarGroup](avatargroup.md) |
| A person inside a field or filter, removable. | [Token](token.md) |
| A state without a picture. | [StatusDot](statusdot.md) |

### Dependencies

- CSS: `components/avatar/avatar.css`. No JS.

### Example

```html
<span class="pana-avatar pana-avatar--lg" role="img" aria-label="Riley Park" title="Riley Park">
  <span class="pana-avatar__initials">RP</span>
  <span class="pana-avatar__status pana-avatar__status--success" role="img" aria-label="Online"></span>
</span>

<span class="pana-avatar" role="img" aria-label="Ana">
  <img class="pana-avatar__image" src="ana.jpg" alt="">
</span>
```

### Variants and states

- Content: `pana-avatar__initials`, `<img class="pana-avatar__image">`, or `<svg class="pana-avatar__icon">` as the empty placeholder.
- Sizes: `pana-avatar--xsm` (20px), `--sm` (24px), default md (36px), `--lg` (48px), `--xl` (128px), or `style="--pana-avatar-size: 64px"`; initials and status dot scale.
- Shapes: circle (default), `pana-avatar--rounded`, `pana-avatar--square`.
- Status dot: `pana-avatar__status` plus `--success` (filled), `--neutral` (ring) or `--error` (minus).

### Behavior and accessibility

- Static: `role="img"` and an `aria-label` with the name; the `<img>` gets `alt=""`. Decorative avatars get `aria-hidden="true"` and no label.
- Interactive: put the classes on an `<a href>` or `<button>` (drop `role="img"`, keep `aria-label`); it gets the standard focus ring.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Avatar

#### Showcase

```html

<div class="gallery-row" style="gap: 16px; align-items: center">
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Ana Thomas, Online" title="Ana Thomas" tabindex="0"><img class="pana-avatar__image" src="img/person-1.svg" alt=""><span class="pana-avatar__status pana-avatar__status--success"></span></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Drew Young" title="Drew Young" tabindex="0"><img class="pana-avatar__image" src="img/person-2.svg" alt=""></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Jihoo Song" title="Jihoo Song" tabindex="0"><img class="pana-avatar__image" src="img/person-3.svg" alt=""></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Nam Tran, Busy" title="Nam Tran" tabindex="0"><img class="pana-avatar__image" src="img/person-4.svg" alt=""><span class="pana-avatar__status pana-avatar__status--error"></span></span>
</div>
```

#### With image (xsm, md, lg, xl)

```html

<div class="gallery-row" style="gap: 16px; align-items: center">
  <span class="pana-avatar pana-avatar--xsm" role="img" aria-label="June Fox" title="June Fox" tabindex="0"><img class="pana-avatar__image" src="img/person-4.svg" alt=""></span>
  <span class="pana-avatar" role="img" aria-label="Ana Thomas" title="Ana Thomas" tabindex="0"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar pana-avatar--lg" role="img" aria-label="Nora Bell" title="Nora Bell" tabindex="0"><img class="pana-avatar__image" src="img/person-2.svg" alt=""></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Ivy Lane" title="Ivy Lane" tabindex="0"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
</div>
```

#### Initials fallback

```html

<div class="gallery-row" style="gap: 24px; align-items: start">
  <div style="display:flex;flex-direction:column;gap:8px;align-items:center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="John Doe" title="John Doe" tabindex="0"><span class="pana-avatar__initials">JD</span></span><small>First + last</small></div>
  <div style="display:flex;flex-direction:column;gap:8px;align-items:center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Alice" title="Alice" tabindex="0"><span class="pana-avatar__initials">A</span></span><small>Single name</small></div>
  <div style="display:flex;flex-direction:column;gap:8px;align-items:center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Bob Smith Johnson" title="Bob Smith Johnson" tabindex="0"><span class="pana-avatar__initials">BJ</span></span><small>Multi-word</small></div>
  <div style="display:flex;flex-direction:column;gap:8px;align-items:center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Dr. Sarah Connor" title="Dr. Sarah Connor" tabindex="0"><span class="pana-avatar__initials">DC</span></span><small>Prefixed</small></div>
</div>
```

#### With status

```html

<div class="gallery-row" style="gap: 16px; align-items: center">
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Theo Grant, Online" title="Theo Grant" tabindex="0"><img class="pana-avatar__image" src="img/person-5.svg" alt=""><span class="pana-avatar__status pana-avatar__status--success"></span></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Margot Schroder, Offline" title="Margot Schroder" tabindex="0"><img class="pana-avatar__image" src="img/person-6.svg" alt=""><span class="pana-avatar__status pana-avatar__status--neutral"></span></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Felix Moss, Busy" title="Felix Moss" tabindex="0"><img class="pana-avatar__image" src="img/person-3.svg" alt=""><span class="pana-avatar__status pana-avatar__status--error"></span></span>
</div>
```

#### User card

```html

<div class="gallery-stack">
  <div class="gallery-row" style="gap: 12px; align-items: center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Theo Grant, success" title="Theo Grant" tabindex="0"><img class="pana-avatar__image" src="img/person-5.svg" alt=""><span class="pana-avatar__status pana-avatar__status--success"></span></span><div style="display:flex;flex-direction:column"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">Theo Grant</span><small>Engineering Lead</small></div></div>
  <div class="gallery-row" style="gap: 12px; align-items: center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Margot Schroder, neutral" title="Margot Schroder" tabindex="0"><img class="pana-avatar__image" src="img/person-6.svg" alt=""><span class="pana-avatar__status pana-avatar__status--neutral"></span></span><div style="display:flex;flex-direction:column"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">Margot Schroder</span><small>Product Designer</small></div></div>
  <div class="gallery-row" style="gap: 12px; align-items: center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Nora Bell, error" title="Nora Bell" tabindex="0"><img class="pana-avatar__image" src="img/person-2.svg" alt=""><span class="pana-avatar__status pana-avatar__status--error"></span></span><div style="display:flex;flex-direction:column"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">Nora Bell</span><small>Data Scientist</small></div></div>
</div>
```

#### Fallback chain

```html

<div class="gallery-stack">
  <div class="gallery-row" style="gap: 12px; align-items: center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Nora Bell" title="Nora Bell" tabindex="0"><img class="pana-avatar__image" src="img/person-2.svg" alt=""></span><small>Valid src</small></div>
  <div class="gallery-row" style="gap: 12px; align-items: center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Invalid User" title="Invalid User" tabindex="0"><img class="pana-avatar__image" src="img/person-4.svg" alt=""></span><small>Invalid src, valid fallbackSrc</small></div>
  <div class="gallery-row" style="gap: 12px; align-items: center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Test User" title="Test User" tabindex="0"><span class="pana-avatar__initials">TU</span></span><small>Both invalid, has name</small></div>
  <div class="gallery-row" style="gap: 12px; align-items: center"><span class="pana-avatar pana-avatar--lg" role="img" aria-label="Avatar" title="Avatar" tabindex="0"><svg class="pana-avatar__icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="user"><path d="M20 21.0001C19.713 17.269 16.7289 14.3151 12.995 14.0662L12 13.9999C11.6446 14.0096 11.3134 14.0225 11.0008 14.0378C7.3 14.2192 4.28417 17.3057 4 21.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><circle cx="12" cy="6.99988" r="4" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle></svg></span><small>All invalid, no name</small></div>
</div>
```

#### Tooltip (hover or focus to reveal each name)

```html

<div class="gallery-row" style="gap: 16px; align-items: center">
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Ana Thomas" title="Ana Thomas" tabindex="0"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Drew Young" title="Drew Young" tabindex="0"><img class="pana-avatar__image" src="img/person-2.svg" alt=""></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Jihoo Song" title="Jihoo Song" tabindex="0"><img class="pana-avatar__image" src="img/person-3.svg" alt=""></span>
</div>
```

#### Custom tooltip text

```html

<div class="gallery-row" style="gap: 16px; align-items: center">
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Theo Grant" title="Theo Grant · Engineering Lead" tabindex="0"><img class="pana-avatar__image" src="img/person-5.svg" alt=""></span>
</div>
```

#### Interactive

```html

<div class="gallery-row" style="gap: 24px; align-items: start">
  <div style="display:flex;flex-direction:column;gap:8px;align-items:center"><a class="pana-avatar pana-avatar--xl" aria-label="Theo Grant" title="Theo Grant" href="#theo-grant"><img class="pana-avatar__image" src="img/person-5.svg" alt=""></a><small>Link (href)</small></div>
  <div style="display:flex;flex-direction:column;gap:8px;align-items:center"><button class="pana-avatar pana-avatar--xl" aria-label="Margot Schroder" title="Margot Schroder" type="button"><img class="pana-avatar__image" src="img/person-6.svg" alt=""></button><small>Button (onClick)</small></div>
</div>
```

#### size (named): xsm, sm, md, lg, xl

```html

<div class="gallery-row" style="gap: 12px; align-items: center">
  <span class="pana-avatar pana-avatar--xsm" role="img" aria-label="Riley Park" title="Riley Park" tabindex="0"><span class="pana-avatar__initials">RP</span></span>
  <span class="pana-avatar pana-avatar--sm" role="img" aria-label="Riley Park" title="Riley Park" tabindex="0"><span class="pana-avatar__initials">RP</span></span>
  <span class="pana-avatar" role="img" aria-label="Riley Park" title="Riley Park" tabindex="0"><span class="pana-avatar__initials">RP</span></span>
  <span class="pana-avatar pana-avatar--lg" role="img" aria-label="Riley Park" title="Riley Park" tabindex="0"><span class="pana-avatar__initials">RP</span></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Riley Park" title="Riley Park" tabindex="0"><span class="pana-avatar__initials">RP</span></span>
</div>
```

#### size (px): 16 20 24 32 36 40 48 60 64 72 96 128 144 180

```html

<div class="gallery-row" style="gap: 12px; align-items: end">
  <span class="pana-avatar" style="--pana-avatar-size: 16px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 20px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 24px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 32px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 36px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 40px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 48px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 60px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 64px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 72px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 96px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 128px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 144px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
  <span class="pana-avatar" style="--pana-avatar-size: 180px" role="img" aria-label="Ana Thomas"><img class="pana-avatar__image" src="img/person-1.svg" alt=""></span>
</div>
```

#### status tiers (36 / 48 / 128) × success, neutral, error

```html

<div class="gallery-row" style="gap: 16px; align-items: center">
  <span class="pana-avatar" role="img" aria-label="Pana, success" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--success"></span></span>
  <span class="pana-avatar" role="img" aria-label="Pana, neutral" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--neutral"></span></span>
  <span class="pana-avatar" role="img" aria-label="Pana, error" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--error"></span></span>
  <span class="pana-avatar pana-avatar--lg" role="img" aria-label="Pana, success" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--success"></span></span>
  <span class="pana-avatar pana-avatar--lg" role="img" aria-label="Pana, neutral" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--neutral"></span></span>
  <span class="pana-avatar pana-avatar--lg" role="img" aria-label="Pana, error" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--error"></span></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Pana, success" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--success"></span></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Pana, neutral" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--neutral"></span></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Pana, error" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--error"></span></span>
</div>
```

#### shape: circle, rounded, square

```html

<div class="gallery-row" style="gap: 16px; align-items: center">
  <span class="pana-avatar pana-avatar--lg" role="img" aria-label="Pana, Online" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--success"></span></span>
  <span class="pana-avatar pana-avatar--lg pana-avatar--rounded" role="img" aria-label="Pana, Online" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--success"></span></span>
  <span class="pana-avatar pana-avatar--lg pana-avatar--square" role="img" aria-label="Pana, Online" title="Pana" tabindex="0"><span class="pana-avatar__initials">P</span><span class="pana-avatar__status pana-avatar__status--success"></span></span>
  <span class="pana-avatar pana-avatar--xl" role="img" aria-label="Pana, Busy" title="Pana" tabindex="0"><img class="pana-avatar__image" src="img/person-4.svg" alt=""><span class="pana-avatar__status pana-avatar__status--error"></span></span>
  <span class="pana-avatar pana-avatar--xl pana-avatar--rounded" role="img" aria-label="Pana, Busy" title="Pana" tabindex="0"><img class="pana-avatar__image" src="img/person-4.svg" alt=""><span class="pana-avatar__status pana-avatar__status--error"></span></span>
  <span class="pana-avatar pana-avatar--xl pana-avatar--square" role="img" aria-label="Pana, Busy" title="Pana" tabindex="0"><img class="pana-avatar__image" src="img/person-4.svg" alt=""><span class="pana-avatar__status pana-avatar__status--error"></span></span>
</div>
```
