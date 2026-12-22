# TextArea

Multi-line text field, using the Field label and status from `textinput.css`.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![textarea light](../screenshots/textarea-light.png) | ![textarea dark](../screenshots/textarea-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/textarea/textarea.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/textarea/textarea.css), [`components/textarea/textarea.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/textarea/textarea.js) |
| Requires | [TextInput](textinput.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/textarea.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/textarea.html) |

## Spec

### Description

A labelled field for text that can span several lines, such as a note, reply, or description. It can grow with its content.

### When to use and when not

#### Use when

Use it for comments, replies, notes, or descriptions that are likely to span more than one line.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Single-line values. | [TextInput](textinput.md) |
| Message input in a conversation, with a send action. | [Chat](chat.md) composer |
| Lists of entries. | [Tokenizer](tokenizer.md) |

### Dependencies

- CSS: `components/textarea/textarea.css` (imports `components/textinput/textinput.css`).
- JS: `components/textarea/textarea.js`, only for `data-pana-autosize`.

### Example

```html
<div class="pana-field">
  <label class="pana-field__label" for="reply">Reply</label>
  <div class="pana-text-area">
    <textarea class="pana-text-area__control" id="reply" rows="4" data-pana-autosize></textarea>
  </div>
</div>
```

### Variants and states

- Status: `pana-text-area--error`, `--warning`, `--success`, with a `pana-field__status--<type>` message.
- Disabled: `pana-text-area--disabled` (with `aria-disabled="true" readonly` on the control).
- Resize: vertical (default), `pana-text-area--resize-none`.
- `data-pana-autosize`: grows with content up to the CSS max-height.
- Label: static, above the box: `pana-field__labels` > `<label class="pana-field__label" for="…">`.

### Behavior and accessibility

- Native `<textarea>`; label it with `<label for>`; tie status with `aria-describedby` and set `aria-invalid` on error.
- Autosize runs on input; after setting the value from script, call `PanaTextArea.fit(textarea)`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### TextArea

#### Default

```html

<div class="pana-field" style="width: 100%; max-width: 360px"><div class="pana-field__labels"><label class="pana-field__label" for="ta">Message</label><span class="pana-field__description" id="ta-d">Enter your message below.</span></div><div class="pana-text-area "><textarea class="pana-text-area__control" id="ta" rows="3" placeholder="Type your message here." data-pana-autosize=""></textarea></div></div>
```

#### Error

```html

<div class="pana-field" style="width: 100%; max-width: 360px"><div class="pana-field__labels"><label class="pana-field__label" for="tapana-text-area--error">Message</label><span class="pana-field__description" id="tapana-text-area--error-d">Enter your message below.</span></div><div class="pana-text-area pana-text-area--error"><textarea class="pana-text-area__control" id="tapana-text-area--error" rows="3" placeholder="Type your message here." data-pana-autosize=""></textarea></div><div class="pana-field__status pana-field__status--error">Message is required</div></div>
```

#### Disabled

```html

<div class="pana-field" style="width: 100%; max-width: 360px"><div class="pana-field__labels"><label class="pana-field__label" for="tapana-text-area--disabled">Message</label><span class="pana-field__description" id="tapana-text-area--disabled-d">Enter your message below.</span></div><div class="pana-text-area pana-text-area--disabled"><textarea class="pana-text-area__control" id="tapana-text-area--disabled" rows="3" placeholder="Type your message here." data-pana-autosize="" disabled=""></textarea></div></div>
```
