# AvatarGroup

Gallery: [gallery/avatargroup.html](../../gallery/avatargroup.html)

## Description

AvatarGroup displays multiple avatars in an overlapping row with an optional “+N” count when more people belong to the group.

## When to use and when not

### Use when

Use it to show project members, task assignees, meeting attendees, or conversation participants together.

### Use another component when

| Need | Use instead |
| --- | --- |
| A single person. | [Avatar](../avatar/README.md) |
| A row of arbitrary items (not avatars) that folds what does not fit. | [OverflowList](../overflowlist/README.md) |

## Dependencies

- CSS: `components/avatargroup/avatargroup.css` (imports `components/avatar/avatar.css`). No JS.

## Example

```html
<div class="pana-avatar-group pana-avatar-group--sm" role="group" aria-label="Board members">
  <span class="pana-avatar" role="img" aria-label="Riley"><span class="pana-avatar__initials">C</span></span>
  <span class="pana-avatar" role="img" aria-label="Ana"><span class="pana-avatar__initials">A</span></span>
  <span class="pana-avatar" role="img" aria-label="Pana"><img class="pana-avatar__image" src="pana.png" alt=""></span>
  <span class="pana-avatar-group__more" role="img" aria-label="4 more">+4</span>
</div>
```

## Variants and states

Set on the group; the avatars inside take no size or shape class.

- Sizes: `pana-avatar-group--xsm`, `--sm`, default md, `--lg`, `--xl`.
- Shapes: circle (default), `pana-avatar-group--rounded`, `pana-avatar-group--square`.
- Each avatar overlaps the previous by a quarter of its size, with a 2px ring in the surface color.

## Behavior and accessibility

- Label the group (`role="group" aria-label`) and give the "+N" an `aria-label` such as "4 more".
- Static by default; nothing is focusable.
