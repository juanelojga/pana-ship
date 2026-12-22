# Card

Gallery: [gallery/card.html](../../gallery/card.html)

## Description

Card is a bordered, elevated container for discrete, self-contained items: things you could reorder, remove, or interact with independently. It can also make the whole item clickable or selectable.

## When to use and when not

### Use when

Use it for self-contained items such as products in a catalog, tasks on a board, pricing plans, or a report preview that opens on click. Most content groups don't need a container at all; spacing and alignment create visual grouping naturally. Only reach for a Card when items need clear interaction boundaries or visual comparison in a grid.

### Use another component when

| Need | Use instead |
| --- | --- |
| A collection of similar rows; use one List, optionally inside a flush Card. | [List](../list/README.md) |
| A page region, not an item. | Section (`pana-section` in `css/base.css`) |
| Simple text choices without the richer content of a selectable Card. | [RadioList](../radiolist/README.md) / [CheckboxList](../checkboxlist/README.md) |

## Dependencies

- CSS: `components/card/card.css`. Add `components/button/button.css` for buttons inside. No JS.

## Example

```html
<div class="pana-card" style="width:280px">
  <h3 class="pana-card__title">Sprint 14</h3>
  <p>12 cards are ready for review.</p>
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Open sprint</button>
</div>

<div class="pana-card pana-card--clickable">
  <a class="pana-card__target" href="/products/42" aria-label="Wireless Headphones"></a>
  <h3 class="pana-card__title">Wireless Headphones</h3><p>$79.99</p>
  <button type="button" class="pana-button pana-button--primary">Add to cart</button>
</div>

<label class="pana-card pana-card--selectable">
  <input type="radio" name="plan" value="pro" checked>
  <h3 class="pana-card__title">Pro</h3><p>$29/mo</p>
</label>
```

## Variants and states

- Fills: default surface, `pana-card--transparent`, `--muted`, `--blue`, `--cyan`, `--gray`, `--green`, `--orange`, `--pink`, `--purple`, `--red`, `--teal`, `--yellow`; `--dashed` border.
- Elevation: none (default), `--low`, `--med`, `--high`.
- Title: `pana-card__title` (Inter, dense) or `pana-card__title pana-card__title--display` (serif, feature cards).
- `pana-card--flush`: no padding, for a card whose only content is a `pana-list`.
- Padding: `--pana-card-padding` (default `--pana-space-4`).
- `pana-card--clickable`: whole card is an `<a>` or `<button>`, or a `<div>` with a stretched `pana-card__target` link so nested buttons stay independent. Hover and pressed tint the surface.
- `pana-card--selectable`: a `<label>` around a visually hidden radio or checkbox; selected draws a thick inverted border.
- Disabled: `aria-disabled="true"` on the card (clickable) or on the input (selectable), never `disabled`.

## Behavior and accessibility

- Clickable: keyboard focus draws the Button focus ring; a disabled clickable card keeps its Tab stop, drop its `href` and ignore clicks and Enter/Space. Nested controls stop propagation in their handlers.
- Selectable: native input, so Space/arrow keys, forms and screen readers work with no JS; listen for `change`. To block a disabled toggle, cancel its `click`.
