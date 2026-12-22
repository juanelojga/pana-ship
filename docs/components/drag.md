# Drag

Pointer drag-and-drop of items between lists, like cards between board columns.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![drag light](../screenshots/drag-light.png) | ![drag dark](../screenshots/drag-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/drag/drag.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/drag/drag.css), [`components/drag/drag.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/drag/drag.js) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/drag.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/drag.html) |

## Spec

### Description

Pointer-driven movement of items within or between lists, such as moving a task between board columns. The component handles the gesture and visual feedback; the host updates the data after a drop.

### When to use and when not

#### Use when

Use it to move tasks between board columns or rearrange items in a priority list. Always provide a non-drag alternative, such as a Move to menu.

#### Use another component when

| Need | Use instead |
| --- | --- |
| The person is organizing table columns. Use its existing controller rather than adding a second drag controller. | [Table](table.md) column-settings reordering |
| Moving an item should not require a pointer gesture. | [Dropdown](dropdown.md) with a Move to action |

#### Usage notes

- Always pair it with a non-drag path, such as a "Move to" entry in the item's [Dropdown](dropdown.md) More menu.

### Dependencies

- CSS: `components/drag/drag.css`; the example items use `components/card/card.css`.
- JS: `components/drag/drag.js`.

### Example

```html
<div id="board">
  <div class="pana-card pana-card--muted" style="--pana-card-padding:var(--pana-space-2)">
    <div data-list="todo">
      <div class="pana-card" data-card="c1" style="cursor:grab;user-select:none;touch-action:none">Drag me</div>
      <div class="pana-card" data-card="c2" style="cursor:grab;user-select:none;touch-action:none">Or me</div>
    </div>
  </div>
  <div class="pana-card pana-card--muted" style="--pana-card-padding:var(--pana-space-2)">
    <div data-list="done">
      <div class="pana-card" data-card="c3" style="cursor:grab;user-select:none;touch-action:none">Drop here</div>
    </div>
  </div>
</div>

<script>
  var board = document.getElementById('board');
  PanaDrag.attach({
    root: board,
    itemSelector: '[data-card]',
    getId: function (el) { return el.dataset.card; },
    lists: function () { return [].map.call(board.querySelectorAll('[data-list]'), function (l) { return {id: l.dataset.list, el: l}; }); },
    itemsIn: function (id) { return [].slice.call(board.querySelectorAll('[data-list="' + id + '"] [data-card]')); },
    ghostHost: function (id) { return board.querySelector('[data-list="' + id + '"]'); },
    onDrop: function (id, target) {
      var item = board.querySelector('[data-card="' + id + '"]');
      var host = board.querySelector('[data-list="' + target.list + '"]');
      var rest = [].filter.call(host.querySelectorAll('[data-card]'), function (e) { return e !== item; });
      host.insertBefore(item, rest[target.index] || null);
    }
  });
</script>
```

### Variants and states

- `PanaDrag.attach(options)` returns `{destroy(), isDragging()}`.
- Optional: `onStart(id)`, `onMove(id, target)`, `onCancel(id)`, `renderFloating(el)`, `floatingClass` / `ghostClass` (default `pana-drag-floating` / `pana-drag-ghost`), `scroller` (auto-scrolls near its edges), `threshold` (default 5px).
- `pana-drag-floating`: the lifted copy, high shadow. `pana-drag-ghost`: the landing gap. `<html>` gets `pana-is-dragging` (grabbing cursor) while dragging. Add `pana-drag-item` to each draggable item for the grab cursor and the control radius.

### Behavior and accessibility

- A press becomes a drag after 5px of travel, so taps and clicks still work; presses on buttons, links, inputs and menus are left alone.
- The landing slot is before the first remaining item whose middle is below the pointer; `onDrop` gets `{list, index}` among the remaining items. The click after a drop is swallowed.
- Escape or `pointercancel` puts the item back.
- Drag is pointer-only. Keyboard and screen-reader users need another way to move items (a "Move to" menu entry).

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Drag

```html


<div class="demo-lists">
  <div>
    <div class="pana-card pana-card--muted" style="--pana-card-padding:var(--pana-space-2)">
      <div class="demo-list" data-demo-list="a">
        <div class="pana-card pana-drag-item demo-item" data-demo-item="d1"><span class="gallery-copy">Drag me</span></div>
        <div class="pana-card pana-drag-item demo-item" data-demo-item="d2"><span class="gallery-copy">Or me</span></div>
      </div>
    </div>
  </div>
  <div>
    <div class="pana-card pana-card--muted" style="--pana-card-padding:var(--pana-space-2)">
      <div class="demo-list" data-demo-list="b">
        <div class="pana-card pana-drag-item demo-item" data-demo-item="d3"><span class="gallery-copy">Drop here</span></div>
      </div>
    </div>
  </div>
</div>
```

> 5px threshold, lifted card follows the pointer, placeholder matches the card height, Escape cancels, edge auto-scroll.

> 
