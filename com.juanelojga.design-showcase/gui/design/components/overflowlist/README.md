# OverflowList

Gallery: [gallery/overflowlist.html](../../gallery/overflowlist.html)

## Description

A horizontal row that shows as many items as fit and replaces the rest with a “+N” indicator. It recalculates the visible items when the available width changes.

## When to use and when not

### Use when

Use it for selected-filter tokens, tags, badges, or compact action buttons in a row whose available width changes.

### Use another component when

| Need | Use instead |
| --- | --- |
| A filter row whose folded filters must stay live controls. | [FilterOverflow](../filteroverflow/README.md) |
| People with a static "+N". | [AvatarGroup](../avatargroup/README.md) |
| Navigation tabs need overflow; Tabs already provides a TabMenu. | [Tabs](../tabs/README.md) |
| Every action must remain visible rather than move into overflow. | A wrapping row of [Buttons](../button/README.md) |

## Dependencies

- CSS: `components/overflowlist/overflowlist.css`; the example uses `components/button/button.css`. Add `components/dropdown/dropdown.css` for a menu indicator.
- JS: `components/overflowlist/overflowlist.js`; `components/dropdown/dropdown.js` for `data-overflow-menu`.

## Example

```html
<div class="pana-overflow-list" style="--pana-overflow-gap:8px">
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Edit</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Duplicate</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Share</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Archive</button>
  <button type="button" class="pana-button pana-button--ghost pana-button--sm" data-overflow-indicator data-overflow-menu data-label="+{n} more"></button>
</div>
```

## Variants and states

- Gap: `--pana-overflow-gap`.
- `data-max-visible`, `data-min-visible`: cap and floor the visible count.
- `data-collapse-from="start"`: hide from the front; the indicator moves first.
- `data-max-rows="N"`: wrap, then fold what passes row N.
- Indicator: the child with `data-overflow-indicator`; its text is `data-label` with `{n}` replaced. Hidden children get `data-overflow-hidden`.

## Behavior and accessibility

- Each child is measured once; the visible count is recomputed on every container resize.
- Fires `pana-overflow-change` `{hidden: [index…]}`; with `data-overflow-menu`, picking a hidden item fires `pana-overflow-select`.
- Hidden children are hidden from assistive tech too; make sure the indicator (or its menu) gives access to them, and give it an `aria-label` such as "3 more actions" if `+N` alone is unclear.
