# Button

Gallery: [gallery/button.html](../../gallery/button.html)

## Description

Button triggers an action when clicked.

## When to use and when not

### Use when

Use it for form submissions, confirmations, navigation, or any interaction that needs a clear call to action.

### Use another component when

| Need | Use instead |
| --- | --- |
| A compact action with a familiar icon and no visible text label. | [IconButton](../iconbutton/README.md) |
| An option stays selected until clicked again (Bold, Pin, Mute). | [ToggleButton](../togglebutton/README.md) |
| Several connected buttons sharing one surface. | [ButtonGroup](../buttongroup/README.md) |
| A button that opens a menu of actions. | [Dropdown](../dropdown/README.md) |
| Navigation, not an action. | A link styled as text (`pana-link` in `css/base.css`) |

## Dependencies

- CSS: `components/button/button.css`. Add `components/icon/icon.css` if the button holds an icon. No JS.

## Example

```html
<button type="button" class="pana-button pana-button--primary">Save</button>
<button type="button" class="pana-button pana-button--secondary">Cancel</button>
<button type="button" class="pana-button pana-button--primary" aria-busy="true" aria-disabled="true">Saving</button>
```

## Variants and states

- Variants: `pana-button--primary` (default look), `--secondary`, `--ghost`, `--destructive`.
- Sizes: `pana-button--sm` (32px), default md (40px), `pana-button--lg` (52px). Heights use `--pana-button-height-sm`, `--pana-button-height-md`, and `--pana-button-height-lg`. Small and medium use 15px/21px text with 12px and 16px horizontal padding respectively. Large uses 17px/24px text and 24px horizontal padding. Sizes are shared across variants. Icon-only buttons remain 32px with no padding. Corners: sm and md use the 8px control radius (`--pana-radius-control`); every `--lg` button is a full pill regardless of variant, and an `--lg` icon-only button is a circle.
- Elevation for floating buttons: `pana-button--elevation-low`, `--elevation-med`, `--elevation-high`.
- Hover, pressed and focus from `:hover`, `:active`, `:focus-visible`.
- Disabled: `aria-disabled="true"` (preferred, stays focusable) or `disabled`.
- Loading: `aria-busy="true" aria-disabled="true"` hides the label and shows a spinner.

## Behavior and accessibility

- Use a real `<button>` with `type="button"` unless it submits a form.
- With `aria-disabled`, your click handler must ignore clicks itself; the CSS only changes the look.
- A loading button keeps its text, so screen readers still announce the label.
- Transitions are off under `prefers-reduced-motion`.
