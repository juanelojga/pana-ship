# TimeInput

Gallery: [gallery/timeinput.html](../../gallery/timeinput.html)

## Description

A field for entering a time of day. It accepts loose typed formats such as “930a” and presents a formatted time.

## When to use and when not

### Use when

Use it for a meeting start time, a daily reminder, or a scheduled routine’s time of day.

### Use another component when

| Need | Use instead |
| --- | --- |
| A date; pair the two for date and time. | [DateInput](../dateinput/README.md) |
| A duration in minutes or hours. | [NumberInput](../numberinput/README.md) |
| A few fixed time slots. | [Selector](../selector/README.md) |

## Dependencies

- CSS: `components/timeinput/timeinput.css`, `components/textinput/textinput.css`, `components/icon/icon.css`.
- JS: `components/timeinput/timeinput.js`.

## Example

```html
<div class="pana-field">
  <div class="pana-field__labels"><label class="pana-field__label" for="standup">Standup</label></div>
  <div class="pana-field__control">
    <div class="pana-text-input pana-time-input" data-value="09:30">
      <svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="clock-01"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/><path d="M12 8V12L14 14" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
      <input class="pana-text-input__input" id="standup" autocomplete="off" placeholder="Select a time">
    </div>
  </div>
</div>
```

## Variants and states

- Value: 24h `HH:MM` on `data-value`; shown as `9:30 AM`, or `09:30` with `data-hour-format="24"`. `box.panaTimeInput.set('14:00')` / `.get()`.
- `data-step` on the box: minutes per arrow step (default 1).
- Sizes, status, disabled and static label above, as TextInput. Min width 120px.

## Behavior and accessibility

- Typing `14:05`, `2:05 pm`, `9`, `930a` is committed on blur or Enter; a bad entry reverts. `change` fires on the input.
- ArrowUp/ArrowDown step (Shift ×15), wrapping at midnight.
- Label with `<label for>`; it is a plain text input, so screen readers read the formatted time.
