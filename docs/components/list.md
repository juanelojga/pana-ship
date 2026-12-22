# List

Rows of content with start/end slots.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![list light](../screenshots/list-light.png) | ![list dark](../screenshots/list-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/list/list.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/list/list.css), [`components/list/list.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/list/list.js) |
| Requires | nothing |
| Used by | [ContextMenu](contextmenu.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/list.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/list.html) |

## Spec

### Description

A vertical collection of items with consistent spacing, dividers, and optional markers. Supports headers, icons, avatars, badges, and interactive items with click or link behavior.

### When to use and when not

#### Use when

Use it to display ordered or unordered groups of related content. Prefer `pana-list--contained` when the main content.
#### Use another component when

| Need | Use instead |
| --- | --- |
| Several comparable columns, sorting, column resizing. | [Table](table.md) |
| Form choices with native inputs; use List choice rows only for settings-style pickers that apply immediately. | [RadioList](radiolist.md) / [CheckboxList](checkboxlist.md) |
| App navigation. | [SideNav](sidenav.md) |

### Dependencies

- CSS: `components/list/list.css`; `components/avatar/avatar.css` and `components/icon/icon.css` for the slots used here.
- JS: `components/list/list.js`, only for inline edit.

### Example

```html
<ul class="pana-list pana-list--divided" role="list">
  <li class="pana-list__item pana-list__item--unread" tabindex="0">
    <span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="Ana Thomas"><span class="pana-avatar__initials">AN</span></span></span>
    <span class="pana-list__content">
      <span class="pana-list__title">Ana Thomas</span>
      <span class="pana-list__description">Sprint review notes</span>
    </span>
    <span class="pana-list__end">9:30 AM</span>
  </li>
</ul>

<ul class="pana-list pana-list--divided pana-list--comfortable" role="radiogroup" aria-label="Mode">
  <li class="pana-list__item" role="radio" aria-checked="true" tabindex="0">
    <span class="pana-list__content"><span class="pana-list__title">Balanced</span></span>
    <svg class="pana-icon pana-list__check" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
  </li>
  <li class="pana-list__item" role="radio" aria-checked="false" tabindex="-1">
    <span class="pana-list__content"><span class="pana-list__title">Fast</span></span>
    <svg class="pana-icon pana-list__check" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
  </li>
</ul>
```

### Variants and states

- Density: default dense; `pana-list--comfortable` for settings cells (48px rows).
- `pana-list--contained`: the list as a white card (container radius, pill-inset padding) with hairline dividers inset from the card edges, none after the last row. Divider alignment can be configured with `--pana-list-divider-inset-inline-start` and `--pana-list-divider-inset-inline-end` on the list when a leading control changes where the text column starts.
- `pana-list--divided`: separators. `pana-list--wrap` (list) or `pana-list__item--wrap` (row): wrap instead of truncating.
- Interactive rows (`tabindex`, `<a>`, `<button>`) get a rounded hover/press/focus pill. `aria-current="true"` marks the selected row.
- Row modifiers: `--emphasized` (medium title for a destination or primary object row), `--unread` (bold title), `--muted`, `--inactive`, `--suggested`, `--editing`.
- Choice rows: `role="radio"` + `aria-checked` on rows in a `role="radiogroup"`; the `pana-list__check` shows only on the checked row.
- Trailing hover action: `<button class="pana-list__action pana-list__action--danger" aria-label="Delete">` as the last child; shown on hover, focus-within or while editing.
- Inline edit: `data-edit` on the `<li>`; the title is swapped for `<textarea class="pana-list__edit">`.

### Behavior and accessibility

- The list itself has no keyboard model: choice-row selection and arrow keys are the page's job (roving `tabindex`).
- Inline edit (`list.js`): click, Enter or Space on a `data-edit` row (not on a control inside) fires a bubbling `pana-list-edit` with `detail.offset`; in the handler swap in the textarea and call `PanaList.focusEdit(textarea, offset)` synchronously.
- Icon-only actions need `aria-label`; avatars in slots follow Avatar's rules.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### List

#### Interactive

```html

<ul class="pana-list" role="list" style="width:360px"><li class="pana-list__item pana-list__item--unread" tabindex="0" aria-current="true"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="AN"><span class="pana-avatar__initials">AN</span></span></span><span class="pana-list__content"><span class="pana-list__title">Ana Thomas</span><span class="pana-list__description">Quarterly numbers are in</span></span><span class="pana-list__end">9:30 AM</span></li><li class="pana-list__item pana-list__item--unread" tabindex="0"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="LB"><span class="pana-avatar__initials">LB</span></span></span><span class="pana-list__content"><span class="pana-list__title">Leo Grey</span><span class="pana-list__description">Re: offsite venue</span></span><span class="pana-list__end">Yesterday</span></li><li class="pana-list__item" tabindex="0"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="MK"><span class="pana-avatar__initials">MK</span></span></span><span class="pana-list__content"><span class="pana-list__title">Mia Kato</span><span class="pana-list__description">Design review notes</span></span><span class="pana-list__end">Mon</span></li></ul>
```

#### Divided

```html

<ul class="pana-list pana-list--divided" role="list" style="width:360px"><li class="pana-list__item pana-list__item--unread" tabindex="0" aria-current="true"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="AN"><span class="pana-avatar__initials">AN</span></span></span><span class="pana-list__content"><span class="pana-list__title">Ana Thomas</span><span class="pana-list__description">Quarterly numbers are in</span></span><span class="pana-list__end">9:30 AM</span></li><li class="pana-list__item pana-list__item--unread" tabindex="0"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="LB"><span class="pana-avatar__initials">LB</span></span></span><span class="pana-list__content"><span class="pana-list__title">Leo Grey</span><span class="pana-list__description">Re: offsite venue</span></span><span class="pana-list__end">Yesterday</span></li><li class="pana-list__item" tabindex="0"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="MK"><span class="pana-avatar__initials">MK</span></span></span><span class="pana-list__content"><span class="pana-list__title">Mia Kato</span><span class="pana-list__description">Design review notes</span></span><span class="pana-list__end">Mon</span></li></ul>
```

#### Static

```html

<ul class="pana-list" role="list"><li class="pana-list__item"><span class="pana-list__content"><span class="pana-list__title">Plain row</span></span></li><li class="pana-list__item"><span class="pana-list__content"><span class="pana-list__title">Another row</span></span></li></ul>
```

#### Emphasized destination rows

```html

<ul class="pana-list pana-list--contained" role="list" style="width:360px"><li class="pana-list__item pana-list__item--emphasized" tabindex="0"><span class="pana-list__content"><span class="pana-list__title">Projects</span></span><span class="pana-list__end">12</span></li><li class="pana-list__item pana-list__item--emphasized" tabindex="0"><span class="pana-list__content"><span class="pana-list__title">Archive</span></span><span class="pana-list__end">48</span></li></ul>
```

#### Comfortable (settings cells, 48px min)

```html

<ul class="pana-list pana-list--divided pana-list--comfortable" role="list" style="width:360px"><li class="pana-list__item"><span class="pana-list__content"><span class="pana-list__title">Timezone</span></span><span class="pana-list__end">America/Los_Angeles</span></li><li class="pana-list__item"><span class="pana-list__content"><span class="pana-list__title">Linear</span><span class="pana-list__description">Connected · issues, projects</span></span></li><li class="pana-list__item"><span class="pana-list__content"><span class="pana-list__title">OPENAI_API_KEY</span></span><span class="pana-list__end">••••</span></li></ul>
```

#### Contained (card on page ground, inset dividers)

```html

<ul class="pana-list pana-list--contained" role="list" style="width:100%;max-width:360px"><li class="pana-list__item pana-list__item--unread" tabindex="0" aria-current="true"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="AN"><span class="pana-avatar__initials">AN</span></span></span><span class="pana-list__content"><span class="pana-list__title">Ana Thomas</span><span class="pana-list__description">Quarterly numbers are in</span></span><span class="pana-list__end">9:30 AM</span></li><li class="pana-list__item pana-list__item--unread" tabindex="0"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="LB"><span class="pana-avatar__initials">LB</span></span></span><span class="pana-list__content"><span class="pana-list__title">Leo Grey</span><span class="pana-list__description">Re: offsite venue</span></span><span class="pana-list__end">Yesterday</span></li><li class="pana-list__item" tabindex="0"><span class="pana-list__start"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="MK"><span class="pana-avatar__initials">MK</span></span></span><span class="pana-list__content"><span class="pana-list__title">Mia Kato</span><span class="pana-list__description">Design review notes</span></span><span class="pana-list__end">Mon</span></li></ul>
```
