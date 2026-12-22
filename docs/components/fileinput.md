# FileInput

Pick or drop files; shows the chosen names.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![fileinput light](../screenshots/fileinput-light.png) | ![fileinput dark](../screenshots/fileinput-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/fileinput/fileinput.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/fileinput/fileinput.css), [`components/fileinput/fileinput.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/fileinput/fileinput.js) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/fileinput.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/fileinput.html) |

## Spec

### Description

FileInput provides file upload with optional drag-and-drop support.

### When to use and when not

#### Use when

Use it for single or multiple file selection with built-in validation for file type, size, and count. Pair with validation status for upload feedback.

#### Use another component when

| Need | Use instead |
| --- | --- |
| The person supplies a URL rather than selecting a local file. | [TextInput](textinput.md) |
| The action starts an upload for files already selected. FileInput handles selection, not the transfer itself. | [Button](button.md) |

### Dependencies

- CSS: `components/fileinput/fileinput.css`.
- JS: `components/fileinput/fileinput.js`.

### Example

```html
<label class="pana-file-input" data-pana-file-input>
  <svg class="pana-file-input__icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="attachment-01"><path d="M9.5 8V14.5C9.5 15.8807 10.6193 17 12 17C13.3807 17 14.5 15.8807 14.5 14.5V6.5C14.5 4.01472 12.4853 2 10 2C7.51472 2 5.5 4.01472 5.5 6.5V15.5C5.5 19.0899 8.41015 22 12 22C15.5899 22 18.5 19.0899 18.5 15.5V6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
  <span class="pana-file-input__text">Attach files</span>
  <input class="pana-file-input__native" type="file" multiple>
</label>
<ul class="pana-file-input__files"></ul>

<label class="pana-file-input pana-file-input--dropzone" data-pana-file-input>
  <span>Drop files here or click to browse</span>
  <input class="pana-file-input__native" type="file" multiple>
</label>
```

### Variants and states

- `pana-file-input--dropzone`: large dashed drop target.
- `pana-file-input--dragover`: added by the JS while files are dragged over.
- `pana-file-input--error`: error look.
- The JS fills the next `pana-file-input__files` list with `__file` rows (name, `__size`, `__remove` button).

### Behavior and accessibility

- `[data-pana-file-input]` is wired automatically; it fires `pana-files` with `detail.files` after picks, drops and removals.
- The native input stays in the label, so Tab focuses it, Enter/Space opens the picker, and the label text names it.
- Each remove button is a real button labelled with the file name.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### FileInput

#### Button

```html

<label class="pana-file-input" data-pana-file-input="" style="align-self: flex-start"><svg class="pana-file-input__icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="attachment-01"><path d="M9.5 8V14.5C9.5 15.8807 10.6193 17 12 17C13.3807 17 14.5 15.8807 14.5 14.5V6.5C14.5 4.01472 12.4853 2 10 2C7.51472 2 5.5 4.01472 5.5 6.5V15.5C5.5 19.0899 8.41015 22 12 22C15.5899 22 18.5 19.0899 18.5 15.5V6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg><span class="pana-file-input__text">Attach files</span><input class="pana-file-input__native" type="file" multiple=""></label>
```

#### Dropzone

```html

<div style="width: 100%; max-width: 360px"><label class="pana-file-input pana-file-input--dropzone" data-pana-file-input=""><span>Drop files here or click to browse</span><input class="pana-file-input__native" type="file" multiple=""></label></div>
```
