# TextArea

Gallery: [gallery/textarea.html](../../gallery/textarea.html)

## Description

A labelled field for text that can span several lines, such as a note, reply, or description. It can grow with its content.

## When to use and when not

### Use when

Use it for comments, replies, notes, or descriptions that are likely to span more than one line.

### Use another component when

| Need | Use instead |
| --- | --- |
| Single-line values. | [TextInput](../textinput/README.md) |
| Message input in a conversation, with a send action. | [Chat](../chat/README.md) composer |
| Lists of entries. | [Tokenizer](../tokenizer/README.md) |

## Dependencies

- CSS: `components/textarea/textarea.css` (imports `components/textinput/textinput.css`).
- JS: `components/textarea/textarea.js`, only for `data-pana-autosize`.

## Example

```html
<div class="pana-field">
  <label class="pana-field__label" for="reply">Reply</label>
  <div class="pana-text-area">
    <textarea class="pana-text-area__control" id="reply" rows="4" data-pana-autosize></textarea>
  </div>
</div>
```

## Variants and states

- Status: `pana-text-area--error`, `--warning`, `--success`, with a `pana-field__status--<type>` message.
- Disabled: `pana-text-area--disabled` (with `aria-disabled="true" readonly` on the control).
- Resize: vertical (default), `pana-text-area--resize-none`.
- `data-pana-autosize`: grows with content up to the CSS max-height.
- Label: static, above the box: `pana-field__labels` > `<label class="pana-field__label" for="…">`.

## Behavior and accessibility

- Native `<textarea>`; label it with `<label for>`; tie status with `aria-describedby` and set `aria-invalid` on error.
- Autosize runs on input; after setting the value from script, call `PanaTextArea.fit(textarea)`.
