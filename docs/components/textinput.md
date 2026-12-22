# TextInput

A labelled single-line field, with the shared Field label, description and status message.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![textinput light](../screenshots/textinput-light.png) | ![textinput dark](../screenshots/textinput-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/textinput/textinput.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/textinput/textinput.css), [`components/textinput/textinput.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/textinput/textinput.js) |
| Requires | nothing |
| Used by | [CheckboxList](checkboxlist.md), [DateInput](dateinput.md), [MultiSelector](multiselector.md), [NumberInput](numberinput.md), [RadioList](radiolist.md), [TextArea](textarea.md), [TimeInput](timeinput.md), [Tokenizer](tokenizer.md), [Typeahead](typeahead.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/textinput.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/textinput.html) |

## Spec

### Description

TextInput collects short-form text like names, emails, or search queries.

### When to use and when not

#### Use when

Use it for single-line values where the expected input is brief. Pair it with validation status to guide users through required or formatted fields.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Multi-line text. | [TextArea](textarea.md) |
| A numeric quantity, calendar date, or time needs specialized input behavior. | [NumberInput](numberinput.md), [DateInput](dateinput.md), [TimeInput](timeinput.md) |
| Search with suggestions. | [Typeahead](typeahead.md) |
| Several entries that become chips. | [Tokenizer](tokenizer.md) |
| A value from a fixed list. | [Selector](selector.md) |

### Dependencies

- CSS: `components/textinput/textinput.css`; `components/icon/icon.css` for icons, `components/button/button.css` + `components/iconbutton/iconbutton.css` for the clear button.
- JS: `components/textinput/textinput.js` (click-to-focus and clear); `components/tooltip/tooltip.js` for the info tip.

### Example

```html
<div class="pana-field">
  <div class="pana-field__labels"><label class="pana-field__label" for="email">Email</label></div>
  <div class="pana-text-input pana-text-input--error">
    <input class="pana-text-input__input" id="email" type="email" placeholder=" " aria-invalid="true" aria-describedby="email-s">
  </div>
  <div class="pana-field__status pana-field__status--error" id="email-s">Please enter a valid email address.</div>
</div>

<div class="pana-field">
  <div class="pana-field__labels">
    <label class="pana-field__label" for="q">Search <span class="pana-field__marker">Optional</span></label>
    <span class="pana-field__description" id="q-d">Matches titles and notes.</span>
  </div>
  <div class="pana-field__control">
    <div class="pana-text-input">
      <svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="search-01"><path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
      <input class="pana-text-input__input" id="q" aria-describedby="q-d">
      <button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button pana-text-input__clear" aria-label="Clear Search field"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
    </div>
  </div>
</div>
```

### Variants and states

- Label: static, above the field (`pana-field__labels` > `__label`, `__description`, `__marker`). `pana-field__label--hidden` keeps it for screen readers only. The same static label is used by TextArea, Tokenizer, Selector, Typeahead and the date/time inputs.
- Sizes: `pana-text-input--sm` (36px), default md (40px), `--lg` (44px).
- Status: `pana-text-input--error | --warning | --success` plus `pana-field__status--<type>`; add `pana-field__status--detached` for the floating message.
- Start icon: a `pana-icon pana-icon--sm pana-icon--secondary` before the input. Clear: `pana-text-input__clear` after it.
- Disabled: `pana-text-input--disabled` on the box, `pana-field--disabled` on the field, `aria-disabled="true" readonly` on the input.
- Loading: `aria-busy="true"` on the input and a `pana-text-input__spinner` svg after it.

### Behavior and accessibility

- Clicking anywhere in the box focuses the input; the clear button empties it (firing a real `input` event) and hides while empty; `aria-disabled` inputs ignore typing. Auto-attaches; `PanaTextInput.attach(el)` for added content.
- Disabled fields stay in the tab order (`aria-disabled` + `readonly`).
- Tie description and status to the input with `aria-describedby`; set `aria-invalid="true"` on error. The clear button needs an `aria-label`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### TextInput

Hover over a field or press Tab to see its live states.

#### Sizes

```html

<div class="gallery-stack" style="width: 100%; max-width: 300px">
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti2">Small</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--sm"><input id="ti2" class="pana-text-input__input" type="text" placeholder="Enter text"></div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti3">Medium</label></div><div class="pana-field__control"><div class="pana-text-input"><input id="ti3" class="pana-text-input__input" type="text" placeholder="Enter text"></div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti4">Large</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--lg"><input id="ti4" class="pana-text-input__input" type="text" placeholder="Enter text"></div></div></div>
</div>
```

#### States

```html

<div class="gallery-stack" style="width: 100%; max-width: 300px">
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti5">Error message</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--error"><input id="ti5" class="pana-text-input__input" type="text" value="sarah@" placeholder="Enter text" aria-invalid="true" aria-describedby="ti5-s"><svg class="pana-icon pana-icon--error" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-circle"><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.9994 15L12 12.0003M12 12.0003L9 9M12 12.0003L9.00064 15M12 12.0003L15 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-field__status pana-field__status--error" id="ti5-s">Please enter a valid email address.</div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti6">Warning message</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--warning"><input id="ti6" class="pana-text-input__input" type="text" value="sarah_chen" placeholder="Enter text" aria-describedby="ti6-s"><svg class="pana-icon pana-icon--warning" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="alert-02"><path d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12 9V13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-field__status pana-field__status--warning" id="ti6-s">This username is already taken — try adding a number.</div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti7">Success message</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--success"><input id="ti7" class="pana-text-input__input" type="text" value="https://sarahchen.dev" placeholder="Enter text" aria-describedby="ti7-s"><svg class="pana-icon pana-icon--success" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="checkmark-circle-02"><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-width="1.5"></path><path d="M8 12.5L10.5 15L16 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-field__status pana-field__status--success" id="ti7-s">URL is valid and reachable.</div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti8">Status without message</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--error"><input id="ti8" class="pana-text-input__input" type="text" value="test" placeholder="Enter text" aria-invalid="true"><svg class="pana-icon pana-icon--error" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-circle"><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.9994 15L12 12.0003M12 12.0003L9 9M12 12.0003L9.00064 15M12 12.0003L15 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div></div></div>
  <div class="pana-field pana-field--disabled"><div class="pana-field__labels"><label class="pana-field__label" for="ti9">Disabled field</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--disabled"><input id="ti9" class="pana-text-input__input" type="text" placeholder="Enter text" aria-disabled="true" readonly=""></div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti10">Loading field</label></div><div class="pana-field__control"><div class="pana-text-input"><input id="ti10" class="pana-text-input__input" type="text" value="sarahc" aria-busy="true" placeholder="Enter text"><svg class="pana-text-input__spinner" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5"></circle><circle cx="7" cy="7" r="5"></circle></svg></div></div></div>
</div>
```

#### Status variant

```html

<div class="gallery-row" style="gap: 20px; align-items: flex-start"><div class="gallery-stack" style="gap: 8px; width: 300px"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-medium)">attached (default)</span><div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti11">Email</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--error"><input id="ti11" class="pana-text-input__input" type="text" value="sarah@" placeholder="you@example.com" aria-invalid="true" aria-describedby="ti11-s"><svg class="pana-icon pana-icon--error" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-circle"><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.9994 15L12 12.0003M12 12.0003L9 9M12 12.0003L9.00064 15M12 12.0003L15 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-field__status pana-field__status--error" id="ti11-s">Please enter a valid email address.</div></div></div><small>Message overlaps directly below the input.</small></div><div class="gallery-stack" style="gap: 8px; width: 300px"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-medium)">detached</span><div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti12">Email</label></div><div class="pana-field__control"><div class="pana-text-input pana-text-input--error"><input id="ti12" class="pana-text-input__input" type="text" value="sarah@" placeholder="you@example.com" aria-invalid="true" aria-describedby="ti12-s"></div><div class="pana-field__status pana-field__status--error pana-field__status--detached" id="ti12-s"><svg class="pana-icon pana-icon--sm pana-icon--error" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-circle"><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.9994 15L12 12.0003M12 12.0003L9 9M12 12.0003L9.00064 15M12 12.0003L15 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg><span>Please enter a valid email address.</span></div></div></div><small>Message floats below as a separate element with spacing.</small></div></div>
```

#### Types

```html

<div class="gallery-stack" style="width: 100%; max-width: 300px">
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti14">Password field</label></div><div class="pana-field__control"><div class="pana-text-input"><input id="ti14" class="pana-text-input__input" type="password" value="hunter42" placeholder="Enter your password"></div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti15">Email field</label></div><div class="pana-field__control"><div class="pana-text-input"><input id="ti15" class="pana-text-input__input" type="email" value="sarah@example.com" placeholder="you@example.com"></div></div></div>
  <div class="pana-field">
    <div class="pana-field__labels"><label class="pana-field__label" for="ti-url">Website</label></div>
    <div class="pana-field__control">
      <div class="pana-text-input"><input id="ti-url" class="pana-text-input__input" type="url" placeholder="https://example.com"></div>
    </div>
  </div>
  <div class="pana-field">
    <div class="pana-field__labels"><label class="pana-field__label" for="ti-tel">Phone number</label></div>
    <div class="pana-field__control">
      <div class="pana-text-input"><input id="ti-tel" class="pana-text-input__input" type="tel" placeholder="Enter phone number"></div>
    </div>
  </div>
</div>
```

#### Labels and help

```html

<div class="gallery-stack" style="width: 100%; max-width: 300px">
  <div class="gallery-stack">
    <span class="gallery-copy">Visually hidden label</span>
    <div class="pana-field">
      <div class="pana-field__labels">
        <label class="pana-field__label pana-field__label--hidden" for="ti-hidden">Project name</label>
      </div>
      <div class="pana-field__control">
        <div class="pana-text-input"><input id="ti-hidden" class="pana-text-input__input" type="text" placeholder="Enter project name"></div>
      </div>
    </div>
  </div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti13">Default field</label><span class="pana-field__description" id="ti13-d">Descriptions can be used to provide additional information about a field.</span></div><div class="pana-field__control"><div class="pana-text-input"><input id="ti13" class="pana-text-input__input" type="text" placeholder="Enter text" aria-describedby="ti13-d"></div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti16">Field tooltip</label></div><div class="pana-field__control"><div class="pana-text-input"><input id="ti16" class="pana-text-input__input" type="text" placeholder="Enter your API key" aria-describedby="ti16-tip"><span class="pana-field__info" tabindex="0" role="img" aria-label="About Field tooltip" aria-describedby="ti16-tip" data-pana-tooltip="Your unique API key for authentication. Keep this secret!"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="information-circle"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-visually-hidden" id="ti16-tip">Your unique API key for authentication. Keep this secret!</span></div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti17">Project name <span class="pana-field__marker">Required</span></label></div><div class="pana-field__control"><div class="pana-text-input"><input id="ti17" class="pana-text-input__input" type="text" required="" placeholder="Enter text"></div></div></div>
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti18">Nickname <span class="pana-field__marker">Optional</span></label></div><div class="pana-field__control"><div class="pana-text-input"><input id="ti18" class="pana-text-input__input" type="text" placeholder="Enter text"></div></div></div>
</div>
```

#### Leading icon

```html

<div class="gallery-stack" style="width: 100%; max-width: 300px">
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti19">Full name</label></div><div class="pana-field__control"><div class="pana-text-input"><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="user"><path d="M20 21.0001C19.713 17.269 16.7289 14.3151 12.995 14.0662L12 13.9999C11.6446 14.0096 11.3134 14.0225 11.0008 14.0378C7.3 14.2192 4.28417 17.3057 4 21.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><circle cx="12" cy="6.99988" r="4" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle></svg><input id="ti19" class="pana-text-input__input" type="text" placeholder="Sarah Chen"></div></div></div>
</div>
```

#### Search with a clear button

```html

<div class="gallery-stack" style="width: 100%; max-width: 300px">
  <div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="ti23">Search field with value</label></div><div class="pana-field__control"><div class="pana-text-input"><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="search-01"><path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg><input id="ti23" class="pana-text-input__input" type="text" value="design systems" placeholder="Filter…"><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button pana-text-input__clear" aria-label="Clear Search field with value" data-pana-tooltip="Clear"><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div></div>
</div>
```
