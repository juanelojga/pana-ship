# Toast

Gallery: [gallery/toast.html](../../gallery/toast.html)

## Description

Toast shows a brief, non-blocking notification to confirm an action or present temporary information.

## When to use and when not

### Use when

Use it after an action completes, such as “Changes saved”, “Link copied”, or “Conversation archived” with an Undo action.

### Use another component when

| Need | Use instead |
| --- | --- |
| A persistent message tied to the page that must stay until resolved. | [Banner](../banner/README.md) |
| A question that needs an answer before continuing. | [AlertDialog](../alertdialog/README.md) |
| A field needs an error message beside the invalid value. | The field’s status message (`pana-field__status` in [TextInput](../textinput/README.md)) |

## Dependencies

- CSS: `components/toast/toast.css`; `components/button/button.css` for the trigger in this example.
- JS: `components/toast/toast.js`.

## Example

```html
<button type="button" class="pana-button pana-button--secondary" id="archive">Archive</button>

<script>
  document.getElementById('archive').addEventListener('click', function () {
    archiveConversation();
    PanaToast.show({ message: 'Conversation archived', action: 'Undo', onAction: unarchiveConversation, duration: 5000 });
  });
</script>
```

## Variants and states

- `PanaToast.show({message, action?, onAction?, duration? = 5000})` returns `{dismiss, el}`.
- Rendered as `pana-toast` (`__message`, optional `__action`, `__close`) inside one `pana-toast-region`; several toasts stack.
- Entering and leaving states animate (`--entering`, `--leaving`).

## Behavior and accessibility

- The region is `aria-live="polite"` and each toast `role="status"`, so the message is announced without moving focus.
- Hovering pauses the timer; the action runs `onAction` then dismisses; the close button (`aria-label="Dismiss"`) dismisses.
- Toasts do not take focus: anything essential must also be reachable elsewhere, and keep the duration long enough to reach the action (5s or more).
