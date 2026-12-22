# BottomSheet

Gallery: [gallery/bottomsheet.html](../../gallery/bottomsheet.html)

## Description

A mobile touch surface that should rise from the bottom of the viewport. It can be dismissed by dragging and can stop at configured heights; on wider screens it uses the appropriate dialog or side-panel presentation.

## When to use and when not

### Use when

Use for mobile-first surfaces (filters, actions, detail views, share sheets, quick actions) where the content should rise from the bottom edge.

### Use another component when

| Need | Use instead |
| --- | --- |
| A confirmation question needs an answer. | [AlertDialog](../alertdialog/README.md) |
| A desktop task needs a modal, or a small anchored interaction. | [Dialog](../dialog/README.md) or [Popover](../popover/README.md) |

### Responsive presentation

Choose the overlay by what the person is doing, then by the space available.

| Intent | Narrow viewport | Wide viewport |
| --- | --- | --- |
| Complete a task or short form | BottomSheet with `data-purpose="form"` | [Dialog](../dialog/README.md) with `data-purpose="form"` |
| Select filters | BottomSheet | Anchored [Popover](../popover/README.md) |
| Keep supplementary content open while working | Non-modal BottomSheet with `data-scrim="false"` | Non-modal side panel |
| Confirm or cancel one action | [AlertDialog](../alertdialog/README.md) | AlertDialog |

For a responsive pair, use the actual component for each viewport. Keep one set of form or filter controls and preserve their state across the two surfaces. On a breakpoint change, close the open surface and let the person reopen it at the new width with their values intact. Return focus to the opener on keyboard dismissal.

BottomSheet uses the bottom presentation at **480 px and below**. Above that, modal sheets use Dialog and non-modal sheets dock to the side. Responsive callers such as FilterOverflow and the gallery use the shared `PanaSheet.compact` media query to choose their own desktop surface at the same cutoff.

A modal BottomSheet opened through `PanaSheet` uses the shared Dialog on wide viewports unless the screen explicitly chooses another overlay. The fallback keeps the same controls and sheet event API. Non-modal sheets stay at the bottom on narrow viewports and dock to the side on wide viewports. Both layouts keep the page interactive.

## Dependencies

- CSS: `components/bottomsheet/bottomsheet.css`, plus `components/button/button.css`, `components/icon/icon.css`, `components/iconbutton/iconbutton.css` for the close button.
- JS: `components/dialog/dialog.js` and `components/bottomsheet/bottomsheet.js`.

## Example

```html
<button type="button" class="pana-button pana-button--primary" data-sheet-open="sh-show">Open sheet</button>

<dialog class="pana-bottom-sheet" id="sh-show" aria-label="Filters" data-height="hug">
  <div class="pana-bottom-sheet__panel">
    <div class="pana-bottom-sheet__handle" aria-hidden="true"></div>
    <div class="pana-bottom-sheet__header">
      <h3 class="pana-bottom-sheet__title">Filters</h3>
      <button type="button" class="pana-button pana-button--ghost pana-icon-button pana-bottom-sheet__close" aria-label="Close" data-sheet-close><svg class="pana-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
    </div>
    <div class="pana-bottom-sheet__body">
      <p>Hug fits short, bounded content.</p>
      <div class="pana-bottom-sheet__footer">
        <button type="button" class="pana-button pana-button--primary" data-sheet-close>Apply</button>
      </div>
    </div>
  </div>
</dialog>
```

## Variants and states

- Keep titles aligned to the start in every gallery variant. The component defaults to start alignment.
- Put sheet actions in `pana-bottom-sheet__footer` so they stack at full width. Place the primary action first.

- `data-height`: `hug` (default, fits content up to 92dvh), `capped` (62dvh), `tall` (92dvh).
- `data-snap="96px,50%"`: snap points for the drag, plus full height.
- `data-scrim="false"`: non-modal; the page stays interactive and is not scroll-locked. On wide viewports the panel opens at the side, without swipe or snap points.
- `data-purpose="form"`: scrim taps and swipe-down do not dismiss (Escape and buttons do).
- `data-desktop="popover"`: on hover/fine-pointer screens the sheet becomes a small anchored popover under its opener instead of a bottom sheet. `PanaSheet.open(sheet, opener)` positions programmatic openings too, and this mode does not scroll-lock the page. Its width can be set with `--pana-sheet-popover-width`.
- Panel max 640px; padding via `--pana-sheet-padding` (16px).

## Behavior and accessibility

- `[data-sheet-open="id"]` opens, `[data-sheet-close]` inside closes; `PanaSheet.open(el)` / `PanaSheet.close(el)`. Fires `pana-open-change`.
- Dismiss: Escape, scrim tap, or dragging down past a quarter (or a flick) from the grab bar or the panel once the body is scrolled to top. Inputs and `[data-sheet-nodrag]` never start a drag.
- Modal sheets lock page scroll (iOS too) and restore it on close; focus returns to the opener.
- Give the dialog an `aria-label`; the close button needs `aria-label="Close"`. Escape is the keyboard path for dismissal. No slide under `prefers-reduced-motion`.
