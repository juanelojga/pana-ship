# OverflowList

A row that shows the children that fit and folds the rest into an indicator.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![overflowlist light](../screenshots/overflowlist-light.png) | ![overflowlist dark](../screenshots/overflowlist-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/overflowlist/overflowlist.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/overflowlist/overflowlist.css), [`components/overflowlist/overflowlist.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/overflowlist/overflowlist.js) |
| Requires | [Dropdown](dropdown.md) |
| Used by | [FilterOverflow](filteroverflow.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/overflowlist.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/overflowlist.html) |

## Spec

### Description

A horizontal row that shows as many items as fit and replaces the rest with a “+N” indicator. It recalculates the visible items when the available width changes.

### When to use and when not

#### Use when

Use it for selected-filter tokens, tags, badges, or compact action buttons in a row whose available width changes.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A filter row whose folded filters must stay live controls. | [FilterOverflow](filteroverflow.md) |
| People with a static "+N". | [AvatarGroup](avatargroup.md) |
| Navigation tabs need overflow; Tabs already provides a TabMenu. | [Tabs](tabs.md) |
| Every action must remain visible rather than move into overflow. | A wrapping row of [Buttons](button.md) |

### Dependencies

- CSS: `components/overflowlist/overflowlist.css`; the example uses `components/button/button.css`. Add `components/dropdown/dropdown.css` for a menu indicator.
- JS: `components/overflowlist/overflowlist.js`; `components/dropdown/dropdown.js` for `data-overflow-menu`.

### Example

```html
<div class="pana-overflow-list" style="--pana-overflow-gap:8px">
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Edit</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Duplicate</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Share</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Archive</button>
  <button type="button" class="pana-button pana-button--ghost pana-button--sm" data-overflow-indicator data-overflow-menu data-label="+{n} more"></button>
</div>
```

### Variants and states

- Gap: `--pana-overflow-gap`.
- `data-max-visible`, `data-min-visible`: cap and floor the visible count.
- `data-collapse-from="start"`: hide from the front; the indicator moves first.
- `data-max-rows="N"`: wrap, then fold what passes row N.
- Indicator: the child with `data-overflow-indicator`; its text is `data-label` with `{n}` replaced. Hidden children get `data-overflow-hidden`.

### Behavior and accessibility

- Each child is measured once; the visible count is recomputed on every container resize.
- Fires `pana-overflow-change` `{hidden: [index…]}`; with `data-overflow-menu`, picking a hidden item fires `pana-overflow-select`.
- Hidden children are hidden from assistive tech too; make sure the indicator (or its menu) gives access to them, and give it an `aria-label` such as "3 more actions" if `+N` alone is unclear.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### OverflowList

#### Showcase (drag the card corner to resize below)

```html

<div style="max-width:400px;border:1px dashed #ccc;padding:8px"><div class="pana-overflow-list" style="--pana-overflow-gap:8px"><button type="button" class="pana-button pana-button--secondary pana-button--sm">Edit</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Duplicate</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Share</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Archive</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Delete</button><button type="button" class="pana-button pana-button--ghost pana-button--sm" data-overflow-indicator="" data-label="+{n} more"></button></div></div>
```

#### Overflow dropdown actions

```html

<div class="pana-card" style="--pana-card-padding:8px;resize:horizontal;overflow:hidden;min-width:100px;width:350px;max-width:100%"><div class="pana-overflow-list" style="--pana-overflow-gap:8px"><button type="button" class="pana-button pana-button--primary pana-button--sm">Save</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Edit</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Duplicate</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Share</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Archive</button><button type="button" class="pana-button pana-button--destructive pana-button--sm">Delete</button><button type="button" class="pana-button pana-button--ghost pana-button--sm" data-overflow-indicator="" data-label="+{n}" data-overflow-menu="" aria-haspopup="menu"></button></div></div>
```

#### Overflow badges

```html

<div class="pana-card" style="--pana-card-padding:8px;resize:horizontal;overflow:hidden;min-width:80px;width:300px"><div class="pana-overflow-list" style="--pana-overflow-gap:4px"><span class="pana-badge pana-badge--info">React</span><span class="pana-badge pana-badge--success">TypeScript</span><span class="pana-badge pana-badge--warning">StyleX</span><span class="pana-badge pana-badge--neutral">Storybook</span><span class="pana-badge pana-badge--error">Vitest</span><span class="pana-badge" data-overflow-indicator="" data-label="+{n}"></span></div></div>
```

#### Multi-row tags (maxRows=2)

```html

<div class="pana-card" style="--pana-card-padding:8px;resize:horizontal;overflow:hidden;min-width:120px;width:260px"><div class="pana-overflow-list" style="--pana-overflow-gap:4px" data-max-rows="2"><span class="pana-badge pana-badge--info">React</span><span class="pana-badge pana-badge--info">TypeScript</span><span class="pana-badge pana-badge--info">StyleX</span><span class="pana-badge pana-badge--info">Storybook</span><span class="pana-badge pana-badge--info">Vitest</span><span class="pana-badge pana-badge--info">Playwright</span><span class="pana-badge pana-badge--info">ESLint</span><span class="pana-badge pana-badge--info">Prettier</span><span class="pana-badge pana-badge--info">Vite</span><span class="pana-badge pana-badge--info">pnpm</span><span class="pana-badge" data-overflow-indicator="" data-label="+{n}"></span></div></div>
```

#### Collapse from start

```html

<div style="width:300px;margin:0 auto"><div class="pana-card" style="--pana-card-padding:8px;"><div class="pana-overflow-list" style="--pana-overflow-gap:8px" data-collapse-from="start"><button type="button" class="pana-button pana-button--secondary pana-button--sm">Step 1</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Step 2</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Step 3</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Step 4</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Step 5</button><button type="button" class="pana-button pana-button--ghost pana-button--sm" data-overflow-indicator="" data-label="+{n} more"></button></div></div></div>
```

#### Capped toolbar (maxVisibleItems=3)

```html

<div style="width:420px;max-width:100%;margin:0 auto"><div class="pana-card" style="--pana-card-padding:8px;"><div class="pana-overflow-list" style="--pana-overflow-gap:8px" data-max-visible="3"><button type="button" class="pana-button pana-button--secondary pana-button--sm">Save</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Edit</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Duplicate</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Share</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Archive</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Delete</button><button type="button" class="pana-button pana-button--ghost pana-button--sm" data-overflow-indicator="" data-label="+{n}" data-overflow-menu="" aria-haspopup="menu"></button></div></div></div>
```
