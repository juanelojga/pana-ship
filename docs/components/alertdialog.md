# AlertDialog

A modal that asks the person to confirm or cancel an action, usually a destructive one.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![alertdialog light](../screenshots/alertdialog-light.png) | ![alertdialog dark](../screenshots/alertdialog-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/alertdialog/alertdialog.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/alertdialog/alertdialog.css), [`components/alertdialog/alertdialog.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/alertdialog/alertdialog.js) |
| Requires | [Button](button.md), [Dialog](dialog.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/alertdialog.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/alertdialog.html) |

## Spec

### Description

AlertDialog asks the user to confirm a destructive or irreversible action before it happens. Use it for things like deleting content, revoking access, or discarding unsaved changes.

### When to use and when not

#### Use when

Use it before deleting a project, discarding an unsaved draft, or disconnecting an account. Whenever the person needs to confirm the consequence.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A form, edit, or focused task rather than a single confirmation question. | [Dialog](dialog.md) |
| A reversible action can complete immediately and offer Undo. | [Toast](toast.md) with an Undo action |
| A persistent notice in the page, not a blocking question. | [Banner](banner.md) |

### Dependencies

- CSS: `components/alertdialog/alertdialog.css` (imports `components/dialog/dialog.css` and `components/button/button.css`).
- JS: `components/alertdialog/alertdialog.js`.

### Example

```html
<button type="button" class="pana-button pana-button--destructive" data-pana-alert-dialog-open="del">Delete conversation</button>

<dialog class="pana-dialog pana-dialog--alert" id="del" role="alertdialog"
        aria-labelledby="del-t" aria-describedby="del-d" style="--pana-dialog-width:400px">
  <form method="dialog" class="pana-dialog__form">
    <div class="pana-dialog__header">
      <div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="del-t">Delete this conversation?</h2></div>
    </div>
    <div class="pana-dialog__content"><span id="del-d">It moves to Trash for 30 days.</span></div>
    <div class="pana-dialog__footer">
      <button class="pana-button pana-button--secondary" value="cancel" autofocus>Cancel</button>
      <button class="pana-button pana-button--destructive" value="confirm">Delete</button>
    </div>
  </form>
</dialog>

<script>
  document.getElementById('del').addEventListener('close', (e) => {
    if (e.target.returnValue === 'confirm') deleteConversation();
  });
</script>
```

### Variants and states

- Width: `style="--pana-dialog-width:400px"`.
- Confirm button: `pana-button--primary` for neutral confirmations, `--destructive` for destructive ones.
- Loading confirm: `aria-busy="true" aria-disabled="true"` on the button; an `aria-disabled` button does not close the dialog.

### Behavior and accessibility

- `data-pana-alert-dialog-open="<id>"` opens with `showModal()`; you can also call `dialog.showModal()` / `dialog.close()`.
- No close X; the scrim never dismisses. Escape (returnValue `""`) or a footer button closes it; `dialog.returnValue` is the button's `value`.
- The page is inert while open, Tab and Shift+Tab cycle inside, focus returns to the opener.
- Use `role="alertdialog"` with `aria-labelledby` and `aria-describedby`; put `autofocus` on the least destructive button.
- The enter animation is skipped under `prefers-reduced-motion`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### AlertDialog

The Dialog alert variant: pana-dialog pana-dialog--alert with role="alertdialog". It looks exactly like the Dialog confirmation (same surface, padding, Inter title, body text, footer). Only behavior differs: no close X, the scrim never dismisses, it closes on Escape or a footer button, and returnValue says which. The old pana-alert-dialog classes still work and render the same.

#### Inline preview (button opens the modal)

```html

<div class="pana-dialog pana-dialog--alert pana-dialog--inline" role="group" aria-labelledby="i-t" style="--pana-dialog-width:400px"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="i-t">Discard draft?</h2></div></div><div class="pana-dialog__content"><span class="gallery-copy">Your reply will be lost.</span></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--secondary" data-pana-alert-dialog-open="discard">Keep editing</button><button type="button" class="pana-button pana-button--destructive" data-pana-alert-dialog-open="discard">Discard</button></div></div>
<dialog class="pana-dialog pana-dialog--alert" id="discard" role="alertdialog" aria-labelledby="discard-t" aria-describedby="discard-d" style="--pana-dialog-width:400px"><form method="dialog" class="pana-dialog__form"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="discard-t">Discard draft?</h2></div></div><div class="pana-dialog__content"><span class="gallery-copy" id="discard-d">Your reply will be lost.</span></div><div class="pana-dialog__footer"><button class="pana-button pana-button--secondary" value="cancel" autofocus="">Keep editing</button><button class="pana-button pana-button--destructive" value="confirm">Discard</button></div></form></dialog>
```

#### Modal

```html

<div class="gallery-row"><button type="button" class="pana-button pana-button--destructive" data-pana-alert-dialog-open="del">Delete conversation</button></div><dialog class="pana-dialog pana-dialog--alert" id="del" role="alertdialog" aria-labelledby="del-t" aria-describedby="del-d" style="--pana-dialog-width:400px"><form method="dialog" class="pana-dialog__form"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="del-t">Delete this conversation?</h2></div></div><div class="pana-dialog__content"><span class="gallery-copy" id="del-d">It moves to Trash for 30 days.</span></div><div class="pana-dialog__footer"><button class="pana-button pana-button--secondary" value="cancel" autofocus="">Cancel</button><button class="pana-button pana-button--destructive" value="confirm">Delete</button></div></form></dialog>
```
