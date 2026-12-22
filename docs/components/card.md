# Card

A bordered content container; `--clickable` makes the whole card one link or button, `--selectable` makes it a radio or checkbox choice.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![card light](../screenshots/card-light.png) | ![card dark](../screenshots/card-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/card/card.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/card/card.css) |
| Requires | [Button](button.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/card.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/card.html) |

## Spec

### Description

Card is a bordered, elevated container for discrete, self-contained items: things you could reorder, remove, or interact with independently. It can also make the whole item clickable or selectable.

### When to use and when not

#### Use when

Use it for self-contained items such as products in a catalog, tasks on a board, pricing plans, or a report preview that opens on click. Most content groups don't need a container at all; spacing and alignment create visual grouping naturally. Only reach for a Card when items need clear interaction boundaries or visual comparison in a grid.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A collection of similar rows; use one List, optionally inside a flush Card. | [List](list.md) |
| A page region, not an item. | Section (`pana-section` in `css/base.css`) |
| Simple text choices without the richer content of a selectable Card. | [RadioList](radiolist.md) / [CheckboxList](checkboxlist.md) |

### Dependencies

- CSS: `components/card/card.css`. Add `components/button/button.css` for buttons inside. No JS.

### Example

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

### Variants and states

- Fills: default surface, `pana-card--transparent`, `--muted`, `--blue`, `--cyan`, `--gray`, `--green`, `--orange`, `--pink`, `--purple`, `--red`, `--teal`, `--yellow`; `--dashed` border.
- Elevation: none (default), `--low`, `--med`, `--high`.
- Title: `pana-card__title` (Inter, dense) or `pana-card__title pana-card__title--display` (serif, feature cards).
- `pana-card--flush`: no padding, for a card whose only content is a `pana-list`.
- Padding: `--pana-card-padding` (default `--pana-space-4`).
- `pana-card--clickable`: whole card is an `<a>` or `<button>`, or a `<div>` with a stretched `pana-card__target` link so nested buttons stay independent. Hover and pressed tint the surface.
- `pana-card--selectable`: a `<label>` around a visually hidden radio or checkbox; selected draws a thick inverted border.
- Disabled: `aria-disabled="true"` on the card (clickable) or on the input (selectable), never `disabled`.

### Behavior and accessibility

- Clickable: keyboard focus draws the Button focus ring; a disabled clickable card keeps its Tab stop, drop its `href` and ignore clicks and Enter/Space. Nested controls stop propagation in their handlers.
- Selectable: native input, so Space/arrow keys, forms and screen readers work with no JS; listen for `change`. To block a disabled toggle, cancel its `click`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Card

```html
<div class="pana-card gallery-card-example"><h3 class="pana-card__title">Sprint 14</h3><p>12 cards are ready for review.</p><button type="button" class="pana-button">Open sprint</button></div>

<div data-direction="vertical" data-gap="3" class="gallery-stack"><div data-direction="horizontal" data-gap="3" data-wrap="wrap" class="gallery-row gallery-card-compact">
<div data-variant="default" data-elevation="none" class="pana-card"><span data-type="body" data-color="primary" class="gallery-card-label">default</span></div>
<div data-variant="muted" data-elevation="none" class="pana-card pana-card--muted"><span data-type="body" data-color="primary" class="gallery-card-label">muted</span></div>
<div data-variant="transparent" data-elevation="none" class="pana-card pana-card--transparent"><span data-type="body" data-color="primary" class="gallery-card-label">transparent</span></div>
<div data-variant="default" data-elevation="none" class="pana-card"><span data-type="body" data-color="primary" class="gallery-card-label">elevation none</span></div>
<div data-variant="default" data-elevation="low" class="pana-card pana-card--low"><span data-type="body" data-color="primary" class="gallery-card-label">elevation low</span></div>
<div data-variant="default" data-elevation="med" class="pana-card pana-card--med"><span data-type="body" data-color="primary" class="gallery-card-label">elevation med</span></div>
<div data-variant="default" data-elevation="high" class="pana-card pana-card--high"><span data-type="body" data-color="primary" class="gallery-card-label">elevation high</span></div>
</div></div>
<h3 class="gallery-props-heading">All options</h3>
<div class="gallery-props">
<div data-prop-row="variant">
<span data-type="supporting" data-color="secondary" class="gallery-card-label">variant</span><div data-direction="horizontal" data-gap="2" data-wrap="wrap" class="gallery-row">
<div data-variant="default" data-elevation="none" class="pana-card"><span data-type="body" data-color="primary" class="gallery-card-label">default</span></div>
<div data-variant="transparent" data-elevation="none" class="pana-card pana-card--transparent"><span data-type="body" data-color="primary" class="gallery-card-label">transparent</span></div>
<div data-variant="muted" data-elevation="none" class="pana-card pana-card--muted"><span data-type="body" data-color="primary" class="gallery-card-label">muted</span></div>
<div data-variant="blue" data-elevation="none" class="pana-card pana-card--blue"><span data-type="body" data-color="primary" class="gallery-card-label">blue</span></div>
<div data-variant="cyan" data-elevation="none" class="pana-card pana-card--cyan"><span data-type="body" data-color="primary" class="gallery-card-label">cyan</span></div>
<div data-variant="gray" data-elevation="none" class="pana-card pana-card--gray"><span data-type="body" data-color="primary" class="gallery-card-label">gray</span></div>
<div data-variant="green" data-elevation="none" class="pana-card pana-card--green"><span data-type="body" data-color="primary" class="gallery-card-label">green</span></div>
<div data-variant="orange" data-elevation="none" class="pana-card pana-card--orange"><span data-type="body" data-color="primary" class="gallery-card-label">orange</span></div>
<div data-variant="pink" data-elevation="none" class="pana-card pana-card--pink"><span data-type="body" data-color="primary" class="gallery-card-label">pink</span></div>
<div data-variant="purple" data-elevation="none" class="pana-card pana-card--purple"><span data-type="body" data-color="primary" class="gallery-card-label">purple</span></div>
<div data-variant="red" data-elevation="none" class="pana-card pana-card--red"><span data-type="body" data-color="primary" class="gallery-card-label">red</span></div>
<div data-variant="teal" data-elevation="none" class="pana-card pana-card--teal"><span data-type="body" data-color="primary" class="gallery-card-label">teal</span></div>
<div data-variant="yellow" data-elevation="none" class="pana-card pana-card--yellow"><span data-type="body" data-color="primary" class="gallery-card-label">yellow</span></div>
</div>
</div>
<div data-prop-row="elevation">
<span data-type="supporting" data-color="secondary" class="gallery-card-label">elevation</span><div data-direction="horizontal" data-gap="2" data-wrap="wrap" class="gallery-row">
<div data-variant="default" data-elevation="none" class="pana-card"><span data-type="body" data-color="primary" class="gallery-card-label">none</span></div>
<div data-variant="default" data-elevation="low" class="pana-card pana-card--low"><span data-type="body" data-color="primary" class="gallery-card-label">low</span></div>
<div data-variant="default" data-elevation="med" class="pana-card pana-card--med"><span data-type="body" data-color="primary" class="gallery-card-label">med</span></div>
<div data-variant="default" data-elevation="high" class="pana-card pana-card--high"><span data-type="body" data-color="primary" class="gallery-card-label">high</span></div>
</div>
</div>
</div><h3>Clickable</h3>
<div class="gallery-stack">
      <small>The whole card is one target. Hover, press, or Tab to it for the focus ring.</small>
      <div class="gallery-example">
        <span>Showcase</span>
        <div class="gallery-row">
          <a class="pana-card pana-card--clickable clk-card" href="#products/wireless-headphones" aria-label="View product details"><h3>Wireless Headphones</h3><p>Click anywhere on this card to navigate. Nested buttons and links work independently.</p></a>
        </div>
      </div>
      <div class="gallery-example" id="nested-button">
        <span>With nested button</span>
        <small>A product card that navigates on click but has an independent "Add to cart" button inside.</small>
        <div class="gallery-row">
          <div class="pana-card pana-card--clickable clk-card clk-product">
            <a class="pana-card__target" href="#products/wireless-headphones" aria-label="Wireless Headphones"></a>
            <div><h3>Wireless Headphones</h3><p>$79.99</p></div>
            <button type="button" class="pana-button pana-button--primary" data-demo-action="Added to cart">Add to cart</button>
          </div>
        </div>
      </div>
      <div class="gallery-example">
        <span>Elevated</span>
        <small>A raised shadow signals the whole card is clickable, lifting it above the surrounding content.</small>
        <div class="gallery-row">
          <button type="button" class="pana-card pana-card--med pana-card--clickable clk-card"><h3>Quarterly report</h3></button>
        </div>
      </div>
      <div class="gallery-example">
        <span>Button</span>
        <div class="gallery-row">
          <button type="button" class="pana-card pana-card--clickable clk-card"><h3>Sprint 14</h3><p>12 cards ready for review.</p></button>
          <button type="button" class="pana-card pana-card--clickable clk-card"><h3>Sprint 15</h3><p>Planning starts Monday.</p></button>
        </div>
      </div>
      <div class="gallery-example">
        <span>Link</span>
        <div class="gallery-row">
          <a class="pana-card pana-card--clickable clk-card" href="#docs"><h3>Docs</h3><p>Opens a page.</p></a>
        </div>
      </div>
      <div class="gallery-example">
        <span>Variants</span>
        <div class="gallery-row">
          <button type="button" class="pana-card pana-card--muted pana-card--clickable clk-card"><h3>Muted</h3><p>pana-card--muted</p></button>
          <button type="button" class="pana-card pana-card--low pana-card--clickable clk-card"><h3>Elevated</h3><p>pana-card--low</p></button>
        </div>
      </div>
      <div class="gallery-example">
        <span>Disabled</span>
        <div class="gallery-row">
          <button type="button" class="pana-card pana-card--clickable clk-card" aria-disabled="true"><h3>Archived</h3><p>Not available.</p></button>
        </div>
      </div>
      <small id="click-log">Last click: none</small>
    </div>
<h3>Selectable</h3>
<div class="gallery-stack">
      <small>Click or press Space to select. Arrow keys move within the group.</small>
      <div class="gallery-example">
        <fieldset class="sel-group"><legend class="pana-visually-hidden">Plan</legend><label class="pana-card pana-card--selectable sel-card"><input type="radio" name="plan" value="basic"><h3>Basic</h3><p class="price">$9/mo</p><p>For individuals</p></label><label class="pana-card pana-card--selectable sel-card"><input type="radio" name="plan" value="pro" checked=""><h3>Pro</h3><p class="price">$29/mo</p><p>For small teams</p></label><label class="pana-card pana-card--selectable sel-card"><input type="radio" name="plan" value="enterprise"><h3>Enterprise</h3><p class="price">$99/mo</p><p>For organizations</p></label></fieldset>
      </div>
    </div>
```

> A Card is a container for content and actions.
