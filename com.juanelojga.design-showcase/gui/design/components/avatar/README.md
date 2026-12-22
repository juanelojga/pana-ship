# Avatar

Gallery: [gallery/avatar.html](../../gallery/avatar.html)

## Description

Avatar represents a person or team with a profile photo, initials, or a default icon.

## When to use and when not

### Use when

Use it in comment headers, contact lists, chat messages, and user cards to show who a person is.

### Use another component when

| Need | Use instead |
| --- | --- |
| Several people in a row with a "+N" count. | [AvatarGroup](../avatargroup/README.md) |
| A person inside a field or filter, removable. | [Token](../token/README.md) |
| A state without a picture. | [StatusDot](../statusdot/README.md) |

## Dependencies

- CSS: `components/avatar/avatar.css`. No JS.

## Example

```html
<span class="pana-avatar pana-avatar--lg" role="img" aria-label="Riley Park" title="Riley Park">
  <span class="pana-avatar__initials">RP</span>
  <span class="pana-avatar__status pana-avatar__status--success" role="img" aria-label="Online"></span>
</span>

<span class="pana-avatar" role="img" aria-label="Ana">
  <img class="pana-avatar__image" src="ana.jpg" alt="">
</span>
```

## Variants and states

- Content: `pana-avatar__initials`, `<img class="pana-avatar__image">`, or `<svg class="pana-avatar__icon">` as the empty placeholder.
- Sizes: `pana-avatar--xsm` (20px), `--sm` (24px), default md (36px), `--lg` (48px), `--xl` (128px), or `style="--pana-avatar-size: 64px"`; initials and status dot scale.
- Shapes: circle (default), `pana-avatar--rounded`, `pana-avatar--square`.
- Status dot: `pana-avatar__status` plus `--success` (filled), `--neutral` (ring) or `--error` (minus).

## Behavior and accessibility

- Static: `role="img"` and an `aria-label` with the name; the `<img>` gets `alt=""`. Decorative avatars get `aria-hidden="true"` and no label.
- Interactive: put the classes on an `<a href>` or `<button>` (drop `role="img"`, keep `aria-label`); it gets the standard focus ring.
