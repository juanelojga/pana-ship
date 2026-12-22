# Token

A compact chip for tags, filters and people.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![token light](../screenshots/token-light.png) | ![token dark](../screenshots/token-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/token/token.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/token/token.css) |
| Requires | [Icon](icon.md) |
| Used by | [Tokenizer](tokenizer.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/token.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/token.html) |

## Spec

### Description

A compact representation of a value, such as a tag, selected recipient, or applied filter. It can be static, clickable, or removable.

### When to use and when not

#### Use when

Use it for applied filters above a table, tags on a record, or selected recipients inside a compose field.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A non-interactive status or category label. | [Badge](badge.md) |
| An action. | [Button](button.md) (`pana-button--sm`) |
| A person picture; a Token can hold a person's name. | [Avatar](avatar.md) |

### Dependencies

- CSS: `components/token/token.css`, `components/icon/icon.css` for icons. No JS.

### Example

```html
<span class="pana-token pana-token--blue">
  <span class="pana-token__label">Sarah Chen</span>
  <button type="button" class="pana-token__remove" aria-label="Remove Sarah Chen"><svg class="pana-icon pana-icon--xsm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
</span>

<button type="button" class="pana-token pana-token--red"><span class="pana-token__label">Bug</span></button>
<button type="button" class="pana-token pana-token--lg pana-token--action"><span class="pana-token__label">Today</span></button>
```

### Variants and states

- Element: `span.pana-token` (static) or `button` / `a.pana-token` (clickable, hover/pressed overlay).
- Sizes: `pana-token--sm` (24px), md (28px, default), `--lg` (32px).
- Colors: neutral (default), `--red`, `--orange`, `--yellow`, `--green`, `--teal`, `--cyan`, `--blue`, `--purple`, `--pink`, `--gray`.
- Leading icon: a `pana-icon pana-icon--sm` before the label; end content after it; `pana-token__remove` for a remove button.
- `pana-token--action`: a clickable value chip (for example a task's day or deadline). It uses the neutral card-muted ground, a pill shape, and expands its hit area vertically to the touch target while staying visually compact.
- Disabled: `aria-disabled="true"` or `disabled` (0.5 opacity).

### Behavior and accessibility

- The remove button needs `aria-label="Remove <label>"`; it has a 24px hit area.
- The Token has no behavior of its own: removal and clicks are handled by you or by Tokenizer.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Token

#### Showcase

```html

<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="pana-token"><span class="pana-token__label">Default</span></span><span class="pana-token pana-token--blue"><span class="pana-token__label">Removable</span><button type="button" class="pana-token__remove" aria-label="Remove Removable"><svg class="pana-icon pana-icon--xsm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12"></path></svg></button></span><span class="pana-token pana-token--purple"><svg class="pana-icon pana-icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z M6 6h.008v.008H6V6z"></path></svg><span class="pana-token__label">Design</span></span></div>
```

#### Colors

```html

<div style="display:flex;flex-direction:column;gap:40px;max-width:400px"><div style="display:flex;flex-direction:column;gap:8px"><small>Default</small><div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center"><span class="pana-token"><span class="pana-token__label">Default</span></span><span class="pana-token pana-token--red"><span class="pana-token__label">Red</span></span><span class="pana-token pana-token--orange"><span class="pana-token__label">Orange</span></span><span class="pana-token pana-token--yellow"><span class="pana-token__label">Yellow</span></span><span class="pana-token pana-token--green"><span class="pana-token__label">Green</span></span><span class="pana-token pana-token--teal"><span class="pana-token__label">Teal</span></span><span class="pana-token pana-token--cyan"><span class="pana-token__label">Cyan</span></span><span class="pana-token pana-token--blue"><span class="pana-token__label">Blue</span></span><span class="pana-token pana-token--purple"><span class="pana-token__label">Purple</span></span><span class="pana-token pana-token--pink"><span class="pana-token__label">Pink</span></span><span class="pana-token pana-token--gray"><span class="pana-token__label">Gray</span></span></div></div><div style="display:flex;flex-direction:column;gap:8px"><small>Disabled</small><div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center"><span class="pana-token" aria-disabled="true"><span class="pana-token__label">Default</span></span><span class="pana-token pana-token--red" aria-disabled="true"><span class="pana-token__label">Red</span></span><span class="pana-token pana-token--orange" aria-disabled="true"><span class="pana-token__label">Orange</span></span><span class="pana-token pana-token--yellow" aria-disabled="true"><span class="pana-token__label">Yellow</span></span><span class="pana-token pana-token--green" aria-disabled="true"><span class="pana-token__label">Green</span></span><span class="pana-token pana-token--teal" aria-disabled="true"><span class="pana-token__label">Teal</span></span><span class="pana-token pana-token--cyan" aria-disabled="true"><span class="pana-token__label">Cyan</span></span><span class="pana-token pana-token--blue" aria-disabled="true"><span class="pana-token__label">Blue</span></span><span class="pana-token pana-token--purple" aria-disabled="true"><span class="pana-token__label">Purple</span></span><span class="pana-token pana-token--pink" aria-disabled="true"><span class="pana-token__label">Pink</span></span><span class="pana-token pana-token--gray" aria-disabled="true"><span class="pana-token__label">Gray</span></span></div></div></div>
```

#### Removable

```html

<div style="display:flex;flex-direction:column;gap:40px"><div style="display:flex;flex-direction:column;gap:8px"><small>Active filters</small><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="pana-token pana-token--green"><span class="pana-token__label">Status: Open</span><button type="button" class="pana-token__remove" aria-label="Remove Status: Open"><svg class="pana-icon pana-icon--xsm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12"></path></svg></button></span><span class="pana-token pana-token--red"><span class="pana-token__label">Priority: High</span><button type="button" class="pana-token__remove" aria-label="Remove Priority: High"><svg class="pana-icon pana-icon--xsm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12"></path></svg></button></span><span class="pana-token pana-token--purple"><span class="pana-token__label">Team: Design</span><button type="button" class="pana-token__remove" aria-label="Remove Team: Design"><svg class="pana-icon pana-icon--xsm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12"></path></svg></button></span></div></div><div style="display:flex;flex-direction:column;gap:8px"><small>Selected recipients</small><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="pana-token pana-token--blue"><span class="pana-token__label">Sarah Chen</span><button type="button" class="pana-token__remove" aria-label="Remove Sarah Chen"><svg class="pana-icon pana-icon--xsm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12"></path></svg></button></span><span class="pana-token pana-token--blue"><span class="pana-token__label">Alex Rivera</span><button type="button" class="pana-token__remove" aria-label="Remove Alex Rivera"><svg class="pana-icon pana-icon--xsm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12"></path></svg></button></span><span class="pana-token pana-token--blue"><span class="pana-token__label">Jordan Lee</span><button type="button" class="pana-token__remove" aria-label="Remove Jordan Lee"><svg class="pana-icon pana-icon--xsm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12"></path></svg></button></span></div></div></div>
```

#### Icon

```html

<div style="display:flex;flex-direction:column;gap:8px"><small>Icons identify the token category</small><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="pana-token pana-token--blue"><svg class="pana-icon pana-icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"></path></svg><span class="pana-token__label">Sarah Chen</span></span><span class="pana-token pana-token--yellow"><svg class="pana-icon pana-icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"></path></svg><span class="pana-token__label">Featured</span></span><span class="pana-token pana-token--purple"><svg class="pana-icon pana-icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z M6 6h.008v.008H6V6z"></path></svg><span class="pana-token__label">Design</span></span><span class="pana-token pana-token--green"><svg class="pana-icon pana-icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"></path></svg><span class="pana-token__label">Verified</span></span></div></div>
```

#### Clickable

```html

<div style="display:flex;flex-direction:column;gap:8px"><small>Click a token to view details</small><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="pana-token pana-token--red"><span class="pana-token__label">Bug</span></button><button type="button" class="pana-token pana-token--blue"><span class="pana-token__label">Feature</span></button><button type="button" class="pana-token pana-token--green"><span class="pana-token__label">Enhancement</span></button><button type="button" class="pana-token pana-token--gray"><span class="pana-token__label">Documentation</span></button></div></div>
```

#### End content

```html

<div style="display:flex;flex-direction:column;gap:8px"><small>Trailing badges for counts or status</small><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="pana-token pana-token--blue"><span class="pana-token__label">Inbox</span><span class="pana-badge pana-badge--info">12</span></span><span class="pana-token pana-token--purple"><span class="pana-token__label">Reviews</span><span class="pana-badge pana-badge--purple">3</span></span><span class="pana-token pana-token--green"><span class="pana-token__label">Resolved</span><span class="pana-badge pana-badge--success">Done</span></span></div></div>
```

#### Action

```html

<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="pana-token pana-token--lg pana-token--action"><span class="pana-token__label">Today</span></button><button type="button" class="pana-token pana-token--lg pana-token--action"><span class="pana-token__label">Work</span></button></div>
```

#### Sizes

```html

<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="pana-token pana-token--sm pana-token--blue"><span class="pana-token__label">Small</span></span><span class="pana-token pana-token--blue"><span class="pana-token__label">Medium</span></span><span class="pana-token pana-token--lg pana-token--blue"><span class="pana-token__label">Large</span></span></div>
```
