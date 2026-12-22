# AlertDialog

Gallery: [gallery/alertdialog.html](../../gallery/alertdialog.html)

## Description

AlertDialog asks the user to confirm a destructive or irreversible action before it happens. Use it for things like deleting content, revoking access, or discarding unsaved changes.

## When to use and when not

### Use when

Use it before deleting a project, discarding an unsaved draft, or disconnecting an account. Whenever the person needs to confirm the consequence.

### Use another component when

| Need | Use instead |
| --- | --- |
| A form, edit, or focused task rather than a single confirmation question. | [Dialog](../dialog/README.md) |
| A reversible action can complete immediately and offer Undo. | [Toast](../toast/README.md) with an Undo action |
| A persistent notice in the page, not a blocking question. | [Banner](../banner/README.md) |

## Dependencies

- CSS: `components/alertdialog/alertdialog.css` (imports `components/dialog/dialog.css` and `components/button/button.css`).
- JS: `components/alertdialog/alertdialog.js`.

## Example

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

## Variants and states

- Width: `style="--pana-dialog-width:400px"`.
- Confirm button: `pana-button--primary` for neutral confirmations, `--destructive` for destructive ones.
- Loading confirm: `aria-busy="true" aria-disabled="true"` on the button; an `aria-disabled` button does not close the dialog.

## Behavior and accessibility

- `data-pana-alert-dialog-open="<id>"` opens with `showModal()`; you can also call `dialog.showModal()` / `dialog.close()`.
- No close X; the scrim never dismisses. Escape (returnValue `""`) or a footer button closes it; `dialog.returnValue` is the button's `value`.
- The page is inert while open, Tab and Shift+Tab cycle inside, focus returns to the opener.
- Use `role="alertdialog"` with `aria-labelledby` and `aria-describedby`; put `autofocus` on the least destructive button.
- The enter animation is skipped under `prefers-reduced-motion`.
