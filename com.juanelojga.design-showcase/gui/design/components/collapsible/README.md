# Collapsible

Gallery: [gallery/collapsible.html](../../gallery/collapsible.html)

## Description

Collapsible hides and reveals content behind a trigger button.

## When to use and when not

### Use when

Use it in settings panels, FAQ pages, or detail views to keep the page scannable while letting users drill into sections they care about.

### Use another component when

| Need | Use instead |
| --- | --- |
| Switch between peer panels where only one shows. | [Tabs](../tabs/README.md) |
| A focused task needs its own modal surface. | [Dialog](../dialog/README.md) |

## Dependencies

- CSS: `components/collapsible/collapsible.css`. No JS.

## Example

```html
<div class="pana-collapsible-group">
  <details class="pana-collapsible" open>
    <summary class="pana-collapsible__trigger">
      <span class="pana-collapsible__title">Shipping</span>
      <svg class="pana-collapsible__chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
    </summary>
    <div class="pana-collapsible__content">Content for shipping.</div>
  </details>
  <details class="pana-collapsible">
    <summary class="pana-collapsible__trigger">
      <span class="pana-collapsible__title">Returns</span>
      <svg class="pana-collapsible__chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
    </summary>
    <div class="pana-collapsible__content">Content for returns.</div>
  </details>
</div>
```

## Variants and states

- `pana-collapsible--sm`: smaller trigger.
- `pana-collapsible-group`: dividers between consecutive collapsibles.
- Open: the `open` attribute; the chevron rotates.

## Behavior and accessibility

- Native: the summary is focusable, Enter/Space toggles, the expanded state is announced.
- Listen for the `toggle` event on `<details>` if you need to react.
