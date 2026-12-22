# Dialog

Gallery: [gallery/dialog.html](../../gallery/dialog.html)

## Description

Dialog displays a modal overlay that blocks interaction with the page until the user responds.

## When to use and when not

### Use when

Use it to edit a profile, complete a short form, or review details that need focused attention before returning to the page.

### Use another component when

| Need | Use instead |
| --- | --- |
| A yes/no confirmation (no X, scrim never dismisses). | [AlertDialog](../alertdialog/README.md) |
| Supporting content must stay open while the page remains interactive; it docks to the side on wide screens. | [BottomSheet](../bottomsheet/README.md) in non-modal mode |
| A task should open from the bottom edge on a narrow screen. | [BottomSheet](../bottomsheet/README.md) |
| A small anchored surface; no scrim. | [Popover](../popover/README.md) |
| A searchable launcher for commands or destinations. | [CommandPalette](../commandpalette/README.md) |

## Dependencies

- CSS: `components/dialog/dialog.css`, plus `components/button/button.css`, `components/iconbutton/iconbutton.css`, `components/icon/icon.css` for the close and footer buttons.
- JS: `components/dialog/dialog.js`.

## Example

```html
<button type="button" class="pana-button pana-button--secondary" data-dialog-open="d-show">Open dialog</button>

<dialog class="pana-dialog" id="d-show" aria-labelledby="d-show-t" style="--pana-dialog-width: 480px">
  <div class="pana-dialog__header">
    <div class="pana-dialog__titles">
      <h2 class="pana-dialog__title" id="d-show-t" tabindex="-1">Edit profile</h2>
      <p class="pana-dialog__subtitle">Update your display name and bio</p>
    </div>
    <div class="pana-dialog__actions">
      <button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close aria-label="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
    </div>
  </div>
  <div class="pana-dialog__content">Dialog content goes here.</div>
  <div class="pana-dialog__footer">
    <button type="button" class="pana-button pana-button--secondary" data-dialog-close>Cancel</button>
    <button type="button" class="pana-button pana-button--primary" data-dialog-close>Confirm</button>
  </div>
</dialog>
```

## Header anatomy

The header gives the dialog a clear name and keeps its dismissal control easy to find. It is part of Dialog, not a separate component.

- `pana-dialog__header` arranges the title area and actions.
- `pana-dialog__titles` contains the title and optional subtitle.
- `pana-dialog__title` names the task. Keep it brief and non-interactive; connect its ID to the dialog’s `aria-labelledby`.
- `pana-dialog__subtitle` provides short supporting context. Put lengthy explanations and form fields in the body.
- `pana-dialog__actions` holds the close button or other header actions. Give icon-only buttons accessible names.

The header supplies structure; opening, dismissal, focus placement, and focus return belong to Dialog’s behavior below. Do not assume that the title receives focus automatically.

## Variants and states

- Width `--pana-dialog-width` (400px default, capped at 100dvw − 32px); max height `--pana-dialog-max-height` (75dvh); padding `--pana-dialog-padding` (24px, 20px under 480px).
- `pana-dialog--fullscreen`: full viewport with safe-area padding.
- `pana-dialog--inline` on a `<div>`: static in-page preview.
- `pana-dialog--alert`: see AlertDialog.
- `data-purpose="form"`: the scrim does not dismiss (Escape still does).

## Behavior and accessibility

- `[data-dialog-open="id"]` opens, `[data-dialog-close]` inside closes; `PanaDialog.open(el)` / `PanaDialog.close(el)`. Fires `pana-open-change` with `{detail: {open}}`.
- Escape closes; a scrim click closes unless `data-purpose="form"`.
- Focus goes to `[autofocus]`, else the dialog (never ringing the X), and returns to the opener on close. If you call `showModal()` yourself, put `autofocus` on the `<dialog>`.
- Label with `aria-labelledby` pointing at the title. Enter animation is reduced under `prefers-reduced-motion`.

## Mobile footer

Under 480px the footer buttons stack full width in a column, primary (or destructive) first, with at least `--pana-space-6` between the body and the first button. Use default (medium) buttons, which keep the 12px control radius. Do not add `pana-button--lg` or `pana-button--full`. On desktop the footer stays a right-aligned row.
