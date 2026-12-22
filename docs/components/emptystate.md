# EmptyState

A centered icon, title and one short line that fill an area with nothing in it yet, like an empty board column.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![emptystate light](../screenshots/emptystate-light.png) | ![emptystate dark](../screenshots/emptystate-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/emptystate/emptystate.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/emptystate/emptystate.css) |
| Requires | [Icon](icon.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/emptystate.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/emptystate.html) |

## Spec

### Description

EmptyState shows a placeholder when a content area has no data with a title, brief guidance, and an optional next action.

### When to use and when not

#### Use when

Use it for empty lists, zero search results, first-time setups, or cleared inboxes. Always include a title and a next step so the user is not stuck.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Content is loading, not empty. | [Skeleton](skeleton.md) / [Spinner](spinner.md) |
| A message about the page while content is present. | [Banner](banner.md) |
| Search inside either component returns no matches. | The built-in empty result in [CommandPalette](commandpalette.md) or [Typeahead](typeahead.md) |

### Dependencies

- CSS: `components/emptystate/emptystate.css`, `components/icon/icon.css`; `components/button/button.css` for an action. No JS.

### Example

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

### Variants and states

- `pana-empty-state--compact`: tighter, smaller text, for narrow columns and cards.
- `pana-empty-state--fill`: grows to fill its parent and centers there (an empty chat pane).
- Illustration instead of the icon: `<div class="pana-empty-state__art" aria-hidden="true">` with `<img class="pana-empty-state__art-light">` and `<img class="pana-empty-state__art-dark">`; the one for the current theme shows. Bring your own art.
- The title uses the serif face. Keep the description to one sentence.

### Behavior and accessibility

- Static. Pick the title's heading level to fit the page outline. The icon or art is decorative (`aria-hidden`).
- If it replaces results after a search, put it in a `role="status"` region so the change is announced.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### EmptyState

```html

<div class="gallery-row" style="gap:var(--pana-space-3)">
  <div class="pana-card pana-card--muted" style="--pana-card-padding:var(--pana-space-2)">
    <div class="pana-empty-state">
      <div class="pana-empty-state__icon" aria-hidden="true"><svg class="pana-icon pana-icon--lg pana-icon--secondary" viewBox="0 0 24 24" fill="none" data-icon="inbox"><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M21.5 13.5H16.5743C15.7322 13.5 15.0706 14.2036 14.6995 14.9472C14.2963 15.7551 13.4889 16.5 12 16.5C10.5111 16.5 9.70373 15.7551 9.30054 14.9472C8.92942 14.2036 8.26777 13.5 7.42566 13.5H2.5" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path></svg></div>
      <div class="pana-empty-state__text">
        <h3 class="pana-empty-state__title">Your Panas can talk</h3>
        <p class="pana-empty-state__description">Add a friend or colleague so your Pana can coordinate with theirs.</p>
      </div>
    </div>
  </div>
</div>
<div class="gallery-row" style="gap:var(--pana-space-3)">
  <div class="pana-card pana-card--muted" style="--pana-card-padding:var(--pana-space-2)">
    <div class="pana-empty-state pana-empty-state--compact">
      <div class="pana-empty-state__icon" aria-hidden="true"><svg class="pana-icon pana-icon--lg pana-icon--secondary" viewBox="0 0 24 24" fill="none" data-icon="inbox"><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M21.5 13.5H16.5743C15.7322 13.5 15.0706 14.2036 14.6995 14.9472C14.2963 15.7551 13.4889 16.5 12 16.5C10.5111 16.5 9.70373 15.7551 9.30054 14.9472C8.92942 14.2036 8.26777 13.5 7.42566 13.5H2.5" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path></svg></div>
      <div class="pana-empty-state__text">
        <h3 class="pana-empty-state__title">To-do is empty</h3>
        <p class="pana-empty-state__description">Items pulled into this sprint appear here.</p>
      </div>
    </div>
  </div>
  <div class="pana-card pana-card--muted" style="--pana-card-padding:var(--pana-space-2)">
    <div class="pana-empty-state">
      <div class="pana-empty-state__icon" aria-hidden="true"><svg class="pana-icon pana-icon--lg pana-icon--secondary" viewBox="0 0 24 24" fill="none" data-icon="checkmark-circle-02"><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-width="1.5"></path><path d="M8 12.5L10.5 15L16 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div>
      <div class="pana-empty-state__text">
        <h3 class="pana-empty-state__title">Nothing done yet</h3>
        <p class="pana-empty-state__description">Completed items appear here.</p>
      </div>
    </div>
  </div>
</div>
```

> Compact, then default.
