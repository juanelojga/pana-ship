# Banner

Gallery: [gallery/banner.html](../../gallery/banner.html)

## Description

A message within a page or section that stays visible until dismissed or resolved. It can include a title, explanation, and actions.

## When to use and when not

### Use when

Use it for form errors, system updates, maintenance notices, or success confirmations that the user needs to see until they act on it.

### Use another component when

| Need | Use instead |
| --- | --- |
| A short-lived confirmation of something the person just did; disappears on its own. | [Toast](../toast/README.md) |
| A blocking question that needs an answer. | [AlertDialog](../alertdialog/README.md) |
| A one-word status label. | [Badge](../badge/README.md) |

## Dependencies

- CSS: `components/banner/banner.css`.
- JS: `components/banner/banner.js`, only for the dismiss button.

## Example

```html
<div class="pana-banner-frame">
  <div class="pana-banner pana-banner--info">
    <div class="pana-banner__icon-wrap" aria-hidden="true">
      <span class="pana-banner__icon">
        <svg viewBox="0 0 24 24" fill="currentColor" width="1em" height="1em" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 4a1 1 0 100 2 1 1 0 000-2zm-.75 3.75a.75.75 0 011.5 0v5.5a.75.75 0 01-1.5 0v-5.5z"/></svg>
      </span>
    </div>
    <div class="pana-banner__content">
      <div class="pana-banner__title">Heads up</div>
      <div class="pana-banner__description">The board syncs every minute.</div>
    </div>
    <div class="pana-banner__end">
      <button class="pana-banner__dismiss" type="button" aria-label="Dismiss" data-pana-banner-dismiss>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
      </button>
    </div>
  </div>
</div>
```

## Variants and states

- Base: `.pana-banner` alone is the default neutral banner (muted fill, no icon).
- Status: `pana-banner--info`, `--success`, `--warning`, `--error`, each with its status icon; `--neutral` or no status (and no icon) for a neutral banner.
- `pana-banner--section`: square corners, for a full-width band at the top of a section.
- `pana-banner--center`: centers one-line content when there is an end action.
- Elevation on the frame: `pana-banner-frame--low`, `--med`, `--high`; none by default.

## Behavior and accessibility

- `[data-pana-banner-dismiss]` removes the frame and moves focus to the next banner's button.
- The dismiss button needs `aria-label="Dismiss"` and has a focus ring.
- For a banner that appears after load and must be announced, put `role="status"` (or `role="alert"` for errors) on the frame.
