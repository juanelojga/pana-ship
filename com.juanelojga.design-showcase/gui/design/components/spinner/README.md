# Spinner

Gallery: [gallery/spinner.html](../../gallery/spinner.html)

## Description

An animated busy indicator for work whose progress is not measurable, with optional text explaining what is happening.

## When to use and when not

### Use when

Use it beside “Loading”, within a panel fetching data, or during a short operation whose percentage complete is unknown.

### Use another component when

| Need | Use instead |
| --- | --- |
| An action button is busy. | [Button](../button/README.md) with `aria-busy="true"`, which supplies its own spinner |
| Measurable progress, or a page-level refresh bar. | [ProgressBar](../progressbar/README.md) |
| Content placeholders while a known layout loads. | [Skeleton](../skeleton/README.md) |

## Dependencies

- CSS: `components/spinner/spinner.css`. No JS.

## Example

```html
<span class="pana-spinner pana-spinner--md" role="progressbar" aria-label="Loading">
  <svg class="pana-spinner__track" aria-hidden="true"><circle cx="50%" cy="50%" r="7"></circle></svg>
  <svg class="pana-spinner__arc" aria-hidden="true"><circle cx="50%" cy="50%" r="7" stroke-dasharray="16.493361431346415 27.48893571891069"></circle></svg>
</span>

<span class="pana-spinner-label">
  <span class="pana-spinner pana-spinner--lg" role="progressbar" aria-label="Loading">
    <svg class="pana-spinner__track" aria-hidden="true"><circle cx="50%" cy="50%" r="9"></circle></svg>
    <svg class="pana-spinner__arc" aria-hidden="true"><circle cx="50%" cy="50%" r="9" stroke-dasharray="21.206 35.343"></circle></svg>
  </span>
  <span class="pana-spinner-label__text">Loading mail</span>
</span>
```

## Variants and states

- Sizes: small (no modifier), `pana-spinner--md`, `pana-spinner--lg`. Each size has its own circle radius and dash array; copy them from the gallery page for the size you use.
- `pana-spinner-label` with `__text`: spinner plus visible text.

## Behavior and accessibility

- `role="progressbar"` with an `aria-label`; the SVGs are `aria-hidden`.
- Under `prefers-reduced-motion` the rotation slows almost to a stop.
