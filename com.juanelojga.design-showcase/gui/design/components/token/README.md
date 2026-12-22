# Token

Gallery: [gallery/token.html](../../gallery/token.html)

## Description

A compact representation of a value, such as a tag, selected recipient, or applied filter. It can be static, clickable, or removable.

## When to use and when not

### Use when

Use it for applied filters above a table, tags on a record, or selected recipients inside a compose field.

### Use another component when

| Need | Use instead |
| --- | --- |
| A non-interactive status or category label. | [Badge](../badge/README.md) |
| An action. | [Button](../button/README.md) (`pana-button--sm`) |
| A person picture; a Token can hold a person's name. | [Avatar](../avatar/README.md) |

## Dependencies

- CSS: `components/token/token.css`, `components/icon/icon.css` for icons. No JS.

## Example

```html
<span class="pana-token pana-token--blue">
  <span class="pana-token__label">Sarah Chen</span>
  <button type="button" class="pana-token__remove" aria-label="Remove Sarah Chen"><svg class="pana-icon pana-icon--xsm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
</span>

<button type="button" class="pana-token pana-token--red"><span class="pana-token__label">Bug</span></button>
<button type="button" class="pana-token pana-token--lg pana-token--action"><span class="pana-token__label">Today</span></button>
```

## Variants and states

- Element: `span.pana-token` (static) or `button` / `a.pana-token` (clickable, hover/pressed overlay).
- Sizes: `pana-token--sm` (24px), md (28px, default), `--lg` (32px).
- Colors: neutral (default), `--red`, `--orange`, `--yellow`, `--green`, `--teal`, `--cyan`, `--blue`, `--purple`, `--pink`, `--gray`.
- Leading icon: a `pana-icon pana-icon--sm` before the label; end content after it; `pana-token__remove` for a remove button.
- `pana-token--action`: a clickable value chip (for example a task's day or deadline). It uses the neutral card-muted ground, a pill shape, and expands its hit area vertically to the touch target while staying visually compact.
- Disabled: `aria-disabled="true"` or `disabled` (0.5 opacity).

## Behavior and accessibility

- The remove button needs `aria-label="Remove <label>"`; it has a 24px hit area.
- The Token has no behavior of its own: removal and clicks are handled by you or by Tokenizer.
