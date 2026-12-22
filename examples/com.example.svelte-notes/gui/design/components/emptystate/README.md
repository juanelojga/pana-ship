# EmptyState

Gallery: [gallery/emptystate.html](../../gallery/emptystate.html)

## Description

EmptyState shows a placeholder when a content area has no data with a title, brief guidance, and an optional next action.

## When to use and when not

### Use when

Use it for empty lists, zero search results, first-time setups, or cleared inboxes. Always include a title and a next step so the user is not stuck.

### Use another component when

| Need | Use instead |
| --- | --- |
| Content is loading, not empty. | [Skeleton](../skeleton/README.md) / [Spinner](../spinner/README.md) |
| A message about the page while content is present. | [Banner](../banner/README.md) |
| Search inside either component returns no matches. | The built-in empty result in [CommandPalette](../commandpalette/README.md) or [Typeahead](../typeahead/README.md) |

## Dependencies

- CSS: `components/emptystate/emptystate.css`, `components/icon/icon.css`; `components/button/button.css` for an action. No JS.

## Example

```html
<div class="pana-empty-state">
  <div class="pana-empty-state__icon" aria-hidden="true"><svg class="pana-icon pana-icon--lg pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="inbox"><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M21.5 13.5H16.5743C15.7322 13.5 15.0706 14.2036 14.6995 14.9472C14.2963 15.7551 13.4889 16.5 12 16.5C10.5111 16.5 9.70373 15.7551 9.30054 14.9472C8.92942 14.2036 8.26777 13.5 7.42566 13.5H2.5" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/></svg></div>
  <div class="pana-empty-state__text">
    <h3 class="pana-empty-state__title">Nothing done yet</h3>
    <p class="pana-empty-state__description">Completed items appear here.</p>
  </div>
  <div class="pana-empty-state__actions"><button type="button" class="pana-button pana-button--primary">Add item</button></div>
</div>
```

## Variants and states

- `pana-empty-state--compact`: tighter, smaller text, for narrow columns and cards.
- `pana-empty-state--fill`: grows to fill its parent and centers there (an empty chat pane).
- Illustration instead of the icon: `<div class="pana-empty-state__art" aria-hidden="true">` with `<img class="pana-empty-state__art-light">` and `<img class="pana-empty-state__art-dark">`; the one for the current theme shows. Bring your own art.
- The title uses the serif face. Keep the description to one sentence.

## Behavior and accessibility

- Static. Pick the title's heading level to fit the page outline. The icon or art is decorative (`aria-hidden`).
- If it replaces results after a search, put it in a `role="status"` region so the change is announced.
