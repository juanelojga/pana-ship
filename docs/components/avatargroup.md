# AvatarGroup

A row of overlapping avatars, ending in a "+N" count for the rest.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![avatargroup light](../screenshots/avatargroup-light.png) | ![avatargroup dark](../screenshots/avatargroup-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/avatargroup/avatargroup.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/avatargroup/avatargroup.css) |
| Requires | [Avatar](avatar.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/avatargroup.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/avatargroup.html) |

## Spec

### Description

AvatarGroup displays multiple avatars in an overlapping row with an optional “+N” count when more people belong to the group.

### When to use and when not

#### Use when

Use it to show project members, task assignees, meeting attendees, or conversation participants together.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A single person. | [Avatar](avatar.md) |
| A row of arbitrary items (not avatars) that folds what does not fit. | [OverflowList](overflowlist.md) |

### Dependencies

- CSS: `components/avatargroup/avatargroup.css` (imports `components/avatar/avatar.css`). No JS.

### Example

```html
<div class="pana-avatar-group pana-avatar-group--sm" role="group" aria-label="Board members">
  <span class="pana-avatar" role="img" aria-label="Riley"><span class="pana-avatar__initials">C</span></span>
  <span class="pana-avatar" role="img" aria-label="Ana"><span class="pana-avatar__initials">A</span></span>
  <span class="pana-avatar" role="img" aria-label="Pana"><img class="pana-avatar__image" src="pana.png" alt=""></span>
  <span class="pana-avatar-group__more" role="img" aria-label="4 more">+4</span>
</div>
```

### Variants and states

Set on the group; the avatars inside take no size or shape class.

- Sizes: `pana-avatar-group--xsm`, `--sm`, default md, `--lg`, `--xl`.
- Shapes: circle (default), `pana-avatar-group--rounded`, `pana-avatar-group--square`.
- Each avatar overlaps the previous by a quarter of its size, with a 2px ring in the surface color.

### Behavior and accessibility

- Label the group (`role="group" aria-label`) and give the "+N" an `aria-label` such as "4 more".
- Static by default; nothing is focusable.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### AvatarGroup

#### Default

```html

<div class="pana-avatar-group" role="group" aria-label="Members"><span class="pana-avatar" role="img" aria-label="CV"><span class="pana-avatar__initials">RP</span></span><span class="pana-avatar" role="img" aria-label="AN"><span class="pana-avatar__initials">AN</span></span><span class="pana-avatar" role="img" aria-label="LB"><span class="pana-avatar__initials">LB</span></span><span class="pana-avatar-group__more" role="img" aria-label="4 more">+4</span></div>
```

#### Small

```html

<div class="pana-avatar-group pana-avatar-group--sm" role="group" aria-label="Members"><span class="pana-avatar" role="img" aria-label="CV"><span class="pana-avatar__initials">RP</span></span><span class="pana-avatar" role="img" aria-label="AN"><span class="pana-avatar__initials">AN</span></span><span class="pana-avatar" role="img" aria-label="LB"><span class="pana-avatar__initials">LB</span></span><span class="pana-avatar-group__more" role="img" aria-label="4 more">+4</span></div>
```

#### Large rounded

```html

<div class="pana-avatar-group pana-avatar-group--lg pana-avatar-group--rounded" role="group" aria-label="Members"><span class="pana-avatar" role="img" aria-label="CV"><span class="pana-avatar__initials">RP</span></span><span class="pana-avatar" role="img" aria-label="AN"><span class="pana-avatar__initials">AN</span></span><span class="pana-avatar" role="img" aria-label="LB"><span class="pana-avatar__initials">LB</span></span><span class="pana-avatar-group__more" role="img" aria-label="4 more">+4</span></div>
```
