# ToggleButton

Gallery: [gallery/togglebutton.html](../../gallery/togglebutton.html)

## Description

A button with an on/off state that remains visibly selected while it is on. Activating it again turns it off.

## When to use and when not

### Use when

Use it for Bold in a text editor, Pin on a toolbar, or “Overdue only” in a filter bar when the button should remain selected until clicked again.

### Use another component when

| Need | Use instead |
| --- | --- |
| Several connected toggle buttons, with one or multiple selections | [ToggleButtonGroup](../togglebuttongroup/README.md) |
| An on/off setting in a settings list or form, such as notifications | [Switch](../switch/README.md) |
| A checked/unchecked form value, such as accepting terms | [Checkbox](../checkbox/README.md) |
| An action that runs once per click, such as Save or Send | [Button](../button/README.md) |

## Dependencies

- CSS: `components/togglebutton/togglebutton.css` (imports `components/button/button.css`); `components/icon/icon.css` and `components/iconbutton/iconbutton.css` for icon toggles.
- JS: `components/togglebutton/togglebutton.js`.

## Example

```html
<button type="button" class="pana-button pana-toggle-button" aria-pressed="false">
  <span class="pana-toggle-button__label" data-label="Bold">Bold</span>
</button>

<script>
  document.querySelector('.pana-toggle-button').addEventListener('pana-toggle', (e) => console.log(e.detail.pressed));
</script>
```

## Variants and states

- Off: a ghost Button (no background fill). On: the secondary Button fill and a semibold label; space is reserved for the heavier text so the button does not shift.
- `aria-pressed` is the standard accessibility attribute for the toggle state: `"true"` means on, `"false"` means off.
- Icon-only: add `pana-icon-button` and an `aria-label`.
- Icon swap: two icons with `pana-toggle-button__off` and `pana-toggle-button__on`.
- Sizes (`pana-button--sm`, `--lg`) and disabled (`aria-disabled="true"`) as Button.

## Behavior and accessibility

- Click (or Enter/Space) flips `aria-pressed` and fires `pana-toggle` `{detail: {pressed}}`; `preventDefault()` on it reverts the flip.
- Buttons inside a `pana-toggle-button-group` are managed by the group instead.
- Screen readers announce "toggle button, pressed / not pressed"; keep the label constant (do not change the text on toggle).
