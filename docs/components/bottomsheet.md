# BottomSheet

A panel that slides up from the bottom edge.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![bottomsheet light](../screenshots/bottomsheet-light.png) | ![bottomsheet dark](../screenshots/bottomsheet-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/bottomsheet/bottomsheet.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/bottomsheet/bottomsheet.css), [`components/bottomsheet/bottomsheet.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/bottomsheet/bottomsheet.js) |
| Requires | [Button](button.md), [Dialog](dialog.md), [Group](group.md), [Icon](icon.md), [IconButton](iconbutton.md) |
| Used by | [FilterOverflow](filteroverflow.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/bottomsheet.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/bottomsheet.html) |

## Spec

### Description

A mobile touch surface that should rise from the bottom of the viewport. It can be dismissed by dragging and can stop at configured heights; on wider screens it uses the appropriate dialog or side-panel presentation.

### When to use and when not

#### Use when

Use for mobile-first surfaces (filters, actions, detail views, share sheets, quick actions) where the content should rise from the bottom edge.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A confirmation question needs an answer. | [AlertDialog](alertdialog.md) |
| A desktop task needs a modal, or a small anchored interaction. | [Dialog](dialog.md) or [Popover](popover.md) |

#### Responsive presentation

Choose the overlay by what the person is doing, then by the space available.

| Intent | Narrow viewport | Wide viewport |
| --- | --- | --- |
| Complete a task or short form | BottomSheet with `data-purpose="form"` | [Dialog](dialog.md) with `data-purpose="form"` |
| Select filters | BottomSheet | Anchored [Popover](popover.md) |
| Keep supplementary content open while working | Non-modal BottomSheet with `data-scrim="false"` | Non-modal side panel |
| Confirm or cancel one action | [AlertDialog](alertdialog.md) | AlertDialog |

For a responsive pair, use the actual component for each viewport. Keep one set of form or filter controls and preserve their state across the two surfaces. On a breakpoint change, close the open surface and let the person reopen it at the new width with their values intact. Return focus to the opener on keyboard dismissal.

BottomSheet uses the bottom presentation at **480 px and below**. Above that, modal sheets use Dialog and non-modal sheets dock to the side. Responsive callers such as FilterOverflow and the gallery use the shared `PanaSheet.compact` media query to choose their own desktop surface at the same cutoff.

A modal BottomSheet opened through `PanaSheet` uses the shared Dialog on wide viewports unless the screen explicitly chooses another overlay. The fallback keeps the same controls and sheet event API. Non-modal sheets stay at the bottom on narrow viewports and dock to the side on wide viewports. Both layouts keep the page interactive.

### Dependencies

- CSS: `components/bottomsheet/bottomsheet.css`, plus `components/button/button.css`, `components/icon/icon.css`, `components/iconbutton/iconbutton.css` for the close button.
- JS: `components/dialog/dialog.js` and `components/bottomsheet/bottomsheet.js`.

### Example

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

### Variants and states

- Keep titles aligned to the start in every gallery variant. The component defaults to start alignment.
- Put sheet actions in `pana-bottom-sheet__footer` so they stack at full width. Place the primary action first.

- `data-height`: `hug` (default, fits content up to 92dvh), `capped` (62dvh), `tall` (92dvh).
- `data-snap="96px,50%"`: snap points for the drag, plus full height.
- `data-scrim="false"`: non-modal; the page stays interactive and is not scroll-locked. On wide viewports the panel opens at the side, without swipe or snap points.
- `data-purpose="form"`: scrim taps and swipe-down do not dismiss (Escape and buttons do).
- `data-desktop="popover"`: on hover/fine-pointer screens the sheet becomes a small anchored popover under its opener instead of a bottom sheet. `PanaSheet.open(sheet, opener)` positions programmatic openings too, and this mode does not scroll-lock the page. Its width can be set with `--pana-sheet-popover-width`.
- Panel max 640px; padding via `--pana-sheet-padding` (16px).

### Behavior and accessibility

- `[data-sheet-open="id"]` opens, `[data-sheet-close]` inside closes; `PanaSheet.open(el)` / `PanaSheet.close(el)`. Fires `pana-open-change`.
- Dismiss: Escape, scrim tap, or dragging down past a quarter (or a flick) from the grab bar or the panel once the body is scrolled to top. Inputs and `[data-sheet-nodrag]` never start a drag.
- Modal sheets lock page scroll (iOS too) and restore it on close; focus returns to the opener.
- Give the dialog an `aria-label`; the close button needs `aria-label="Close"`. Escape is the keyboard path for dismissal. No slide under `prefers-reduced-motion`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### BottomSheet

Switch between Mobile and Desktop, then open the same example at each width.

#### Complete a task · BottomSheet on mobile, Dialog on desktop

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--secondary" id="responsive-task">Edit display name</button>
</div>
<output class="gallery-copy" id="responsive-name">Display name: Ana Ruiz</output>
<dialog class="pana-bottom-sheet" id="task-sheet" aria-labelledby="task-sheet-title" data-purpose="form">
  <div class="pana-bottom-sheet__panel">
    <div class="pana-bottom-sheet__handle" aria-hidden="true"></div>
    <div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title" id="task-sheet-title">Edit display name</h3></div>
    <div class="pana-bottom-sheet__body" id="task-sheet-body">
      <form class="gallery-stack" id="responsive-name-form">
        <div class="pana-field">
          <div class="pana-field__labels"><label class="pana-field__label pana-field__label--hidden" for="responsive-name-input">Display name</label></div>
          <div class="pana-field__control"><div class="pana-text-input"><input class="pana-text-input__input" id="responsive-name-input" value="Ana Ruiz" required=""></div></div>
        </div>
        <div class="gallery-row pana-bottom-sheet__footer" style="justify-content: flex-end">
          <button type="submit" class="pana-button pana-button--primary">Save</button>
          <button type="button" class="pana-button pana-button--secondary" id="responsive-task-cancel">Cancel</button>
        </div>
      </form>
    </div>
  </div>
</dialog>
<dialog class="pana-dialog" id="task-dialog" aria-labelledby="task-dialog-title" data-purpose="form">
  <div class="pana-dialog__header"><h3 class="pana-dialog__title" id="task-dialog-title">Edit display name</h3></div>
  <div class="pana-dialog__content" id="task-dialog-body"></div>
</dialog>
```

#### Select filters · BottomSheet on mobile, Popover on desktop

```html

<div class="gallery-row">
  <div><button type="button" class="pana-button pana-button--secondary" id="responsive-filter-sheet" data-sheet-open="filter-sheet">Filter products</button></div>
  <div hidden=""><button type="button" class="pana-button pana-button--secondary" id="responsive-filter-popover" aria-haspopup="dialog" aria-controls="filter-popover">Filter products</button></div>
</div>
<output class="gallery-copy" id="responsive-filter-count">0 filters applied</output>
<dialog class="pana-bottom-sheet" id="filter-sheet" aria-labelledby="filter-sheet-title">
  <div class="pana-bottom-sheet__panel">
    <div class="pana-bottom-sheet__handle" aria-hidden="true"></div>
    <div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title" id="filter-sheet-title">Product filters</h3></div>
    <div class="pana-bottom-sheet__body" id="filter-sheet-body">
      <form class="gallery-stack" id="responsive-filter-form">
        <label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__label">In stock</span></label>
        <label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__label">On sale</span></label>
        <hr>
        <div class="gallery-row pana-bottom-sheet__footer" style="justify-content: flex-end">
          <button type="submit" class="pana-button pana-button--primary">Apply</button>
        </div>
      </form>
    </div>
  </div>
</dialog>
<div class="pana-popover" id="filter-popover" popover="auto" role="dialog" aria-labelledby="filter-popover-title" data-close-button="false" data-placement="below" data-alignment="start" style="width: 240px">
  <div class="gallery-stack">
    <h4 id="filter-popover-title">Product filters</h4>
    <hr>
    <div id="filter-popover-body"></div>
  </div>
</div>
```

#### Keep supplementary content open

```html

<p class="gallery-note">Open Show place details below to try the non-modal bottom sheet on mobile and the side panel on desktop.</p>
```

#### Default desktop fallback · opens the shared Dialog on desktop

```html

<button type="button" class="pana-button pana-button--primary" data-sheet-open="sh-show">Open sheet</button><dialog class="pana-bottom-sheet" id="sh-show" aria-label="Filters" data-height="hug"><div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title">Filters</h3><button type="button" class="pana-button pana-button--ghost pana-icon-button pana-bottom-sheet__close" aria-label="Close" data-sheet-close=""><svg class="pana-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div><div class="pana-bottom-sheet__body"><div style="display:flex;flex-direction:column;gap:16px"><div style="display:flex;flex-direction:column;gap:8px"><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">In stock</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">On sale</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Free shipping</span></span></label></div></div><div class="gallery-row pana-bottom-sheet__footer" style="justify-content: flex-end"><button type="button" class="pana-button pana-button--primary" data-sheet-close="">Apply</button></div></div></div></div></dialog>
```

#### Heights

```html

<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="pana-button pana-button--primary" data-sheet-open="sh-hug">Open hug</button><button type="button" class="pana-button pana-button--primary" data-sheet-open="sh-capped">Open capped</button><button type="button" class="pana-button pana-button--primary" data-sheet-open="sh-tall">Open tall</button></div><dialog class="pana-bottom-sheet" id="sh-hug" aria-label="hug height" data-height="hug"><div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title">Hug height</h3><button type="button" class="pana-button pana-button--ghost pana-icon-button pana-bottom-sheet__close" aria-label="Close" data-sheet-close=""><svg class="pana-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div><div class="pana-bottom-sheet__body"><div style="display:flex;flex-direction:column;gap:16px"><span class="gallery-copy">Hug fits short, bounded content.</span><div class="gallery-row pana-bottom-sheet__footer" style="justify-content: flex-end"><button type="button" class="pana-button pana-button--primary" data-sheet-close="">Close</button></div></div></div></div></dialog><dialog class="pana-bottom-sheet" id="sh-capped" aria-label="capped height" data-height="capped"><div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title">Capped height</h3><button type="button" class="pana-button pana-button--ghost pana-icon-button pana-bottom-sheet__close" aria-label="Close" data-sheet-close=""><svg class="pana-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div><div class="pana-bottom-sheet__body"><div style="display:flex;flex-direction:column;gap:16px"><span class="gallery-copy">Capped starts at a comfortable mid-height for lists and filters.</span><div class="gallery-row pana-bottom-sheet__footer" style="justify-content: flex-end"><button type="button" class="pana-button pana-button--primary" data-sheet-close="">Close</button></div></div></div></div></dialog><dialog class="pana-bottom-sheet" id="sh-tall" aria-label="tall height" data-height="tall"><div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title">Tall height</h3><button type="button" class="pana-button pana-button--ghost pana-icon-button pana-bottom-sheet__close" aria-label="Close" data-sheet-close=""><svg class="pana-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div><div class="pana-bottom-sheet__body"><div style="display:flex;flex-direction:column;gap:16px"><span class="gallery-copy">Tall reserves most of the viewport for long or changing content.</span><div class="gallery-row pana-bottom-sheet__footer" style="justify-content: flex-end"><button type="button" class="pana-button pana-button--primary" data-sheet-close="">Close</button></div></div></div></div></dialog>
```

#### Persistent details · BottomSheet on mobile, side panel on desktop

```html

<div style="display:flex;flex-direction:column;gap:12px"><h3>Nearby places</h3><span class="gallery-copy">Background interactions: <span id="bgc">0</span></span><div><button type="button" class="pana-button pana-button--secondary" onclick="var c=document.getElementById('bgc');c.textContent=+c.textContent+1">Interact with page</button></div><div><button type="button" class="pana-button pana-button--primary" data-sheet-open="sh-noscrim">Show place details</button></div></div><dialog class="pana-bottom-sheet" id="sh-noscrim" aria-label="Place details" data-height="hug" data-scrim="false"><div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title">Central Park</h3><button type="button" class="pana-button pana-button--ghost pana-icon-button pana-bottom-sheet__close" aria-label="Close" data-sheet-close=""><svg class="pana-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div><div class="pana-bottom-sheet__body"><div style="display:flex;flex-direction:column;gap:16px"><span class="gallery-copy">The page remains interactive while these details are open.</span><div class="gallery-row pana-bottom-sheet__footer" style="justify-content: flex-end"><button type="button" class="pana-button pana-button--primary" data-sheet-close="">Close details</button></div></div></div></div></dialog>
```

#### Snap points (96px, 50%; drag the grab bar)

```html

<button type="button" class="pana-button pana-button--primary" data-sheet-open="sh-snap">Show directions</button><dialog class="pana-bottom-sheet" id="sh-snap" aria-label="Directions" data-height="tall" data-snap="96px,50%"><div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title">Directions</h3><button type="button" class="pana-button pana-button--ghost pana-icon-button pana-bottom-sheet__close" aria-label="Close" data-sheet-close=""><svg class="pana-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div><div class="pana-bottom-sheet__body"><div style="display:flex;flex-direction:column;gap:12px"><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Head northeast on Mission St</span><small>Toward 3rd St</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">350 ft</span></div><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Turn right onto 3rd St</span><small>Pass Yerba Buena Gardens on your left</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">0.2 mi</span></div><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Continue onto Kearny St</span><small>Stay in the right lane</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">0.4 mi</span></div><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Turn left onto Market St</span><small>Cable car crossing ahead</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">0.6 mi</span></div><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Bear right onto Sutter St</span><small>Toward the Financial District</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">0.3 mi</span></div><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Continue on Sansome St</span><small>Four blocks, past Pine St</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">0.5 mi</span></div><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Make a U-turn at Washington St</span><small>Construction detour until March</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">150 ft</span></div><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Turn right onto Battery St</span><small>Follow signs for the Embarcadero</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">0.4 mi</span></div><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1;display:flex;flex-direction:column"><span class="gallery-copy">Turn left onto Sacramento St</span><small>Toward the waterfront</small></div><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">0.2 mi</span></div></div></div></div></dialog>
```

#### Form purpose (scrim and swipe do not dismiss)

```html

<button type="button" class="pana-button pana-button--secondary" data-sheet-open="sh-form">Edit note</button><dialog class="pana-bottom-sheet" id="sh-form" aria-label="Edit note" data-height="hug" data-purpose="form"><div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__header"><h3 class="pana-bottom-sheet__title">Edit note</h3><button type="button" class="pana-button pana-button--ghost pana-icon-button pana-bottom-sheet__close" aria-label="Close" data-sheet-close=""><svg class="pana-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div><div class="pana-bottom-sheet__body"><div style="display:flex;flex-direction:column;gap:16px"><span class="gallery-copy">Escape or the buttons close this sheet.</span><div class="gallery-row pana-bottom-sheet__footer" style="justify-content: flex-end"><button type="button" class="pana-button pana-button--primary" data-sheet-close="">Save</button><button type="button" class="pana-button pana-button--secondary" data-sheet-close="">Cancel</button></div></div></div></div></dialog>
```

> Use AlertDialog at both widths when the person needs to confirm one action.
