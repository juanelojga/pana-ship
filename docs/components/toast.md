# Toast

A short-lived inverted message, bottom center.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![toast light](../screenshots/toast-light.png) | ![toast dark](../screenshots/toast-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/toast/toast.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/toast/toast.css), [`components/toast/toast.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/toast/toast.js) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/toast.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/toast.html) |

## Spec

### Description

Toast shows a brief, non-blocking notification to confirm an action or present temporary information.

### When to use and when not

#### Use when

Use it after an action completes, such as “Changes saved”, “Link copied”, or “Conversation archived” with an Undo action.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A persistent message tied to the page that must stay until resolved. | [Banner](banner.md) |
| A question that needs an answer before continuing. | [AlertDialog](alertdialog.md) |
| A field needs an error message beside the invalid value. | The field’s status message (`pana-field__status` in [TextInput](textinput.md)) |

### Dependencies

- CSS: `components/toast/toast.css`; `components/button/button.css` for the trigger in this example.
- JS: `components/toast/toast.js`.

### Example

```html
<button type="button" class="pana-button pana-button--secondary" id="archive">Archive</button>

<script>
  document.getElementById('archive').addEventListener('click', function () {
    archiveConversation();
    PanaToast.show({ message: 'Conversation archived', action: 'Undo', onAction: unarchiveConversation, duration: 5000 });
  });
</script>
```

### Variants and states

- `PanaToast.show({message, action?, onAction?, duration? = 5000})` returns `{dismiss, el}`.
- Rendered as `pana-toast` (`__message`, optional `__action`, `__close`) inside one `pana-toast-region`; several toasts stack.
- Entering and leaving states animate (`--entering`, `--leaving`).

### Behavior and accessibility

- The region is `aria-live="polite"` and each toast `role="status"`, so the message is announced without moving focus.
- Hovering pauses the timer; the action runs `onAction` then dismisses; the close button (`aria-label="Dismiss"`) dismisses.
- Toasts do not take focus: anything essential must also be reachable elsewhere, and keep the duration long enough to reach the action (5s or more).

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Toast

#### Trigger

```html

<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="pana-button pana-button--secondary" onclick="PanaToast.show({message:'Conversation archived',action:'Undo',onAction:function(){PanaToast.show({message:'Restored'})}})">Archive</button><button type="button" class="pana-button pana-button--secondary" onclick="PanaToast.show({message:'Saved to drafts'})">Plain</button></div>
```
