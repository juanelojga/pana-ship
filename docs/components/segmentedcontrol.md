# SegmentedControl

A single-choice switcher for views or modes.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![segmentedcontrol light](../screenshots/segmentedcontrol-light.png) | ![segmentedcontrol dark](../screenshots/segmentedcontrol-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/segmentedcontrol/segmentedcontrol.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/segmentedcontrol/segmentedcontrol.css), [`components/segmentedcontrol/segmentedcontrol.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/segmentedcontrol/segmentedcontrol.js) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/segmentedcontrol.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/segmentedcontrol.html) |

## Spec

### Description

A segmented button group that allows users to make a single selection from a small set of mutually exclusive options.

### When to use and when not

#### Use when

Use it for switching how the same content is displayed, such as Board, List, or Calendar. One option stays selected.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Navigating between different content panels or pages. | [Tabs](tabs.md) |
| A form value submitted later. | [RadioList](radiolist.md) |
| Formatting-style toggles, possibly multi-select. | [ToggleButtonGroup](togglebuttongroup.md) |
| More options than fit comfortably in a compact segmented control. | [Selector](selector.md) |

### Dependencies

- CSS: `components/segmentedcontrol/segmentedcontrol.css`; `components/icon/icon.css` for icons.
- JS: `components/segmentedcontrol/segmentedcontrol.js`.

### Example

```html
<div class="pana-segmented" role="radiogroup" aria-label="View">
  <button type="button" role="radio" class="pana-segmented__item" aria-checked="true" tabindex="0" data-value="board">Board</button>
  <button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1" data-value="list">List</button>
  <button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1" data-value="calendar">Calendar</button>
</div>

<script>
  document.querySelector('.pana-segmented').addEventListener('change', (e) => console.log(e.detail.value));
</script>
```

### Variants and states

- Sizes: `pana-segmented--sm` (24px items), md (28px), `--lg` (32px).
- `pana-segmented--fill`: segments share the full width equally.
- Icons: a `pana-icon` inside an item (14/16/18px by size); icon-only items need `aria-label`.
- Disabled items: `disabled` or `aria-disabled="true"`; skipped by the keys.
- Selected: `aria-checked="true"`; the JS adds a `pana-segmented__thumb` that glides between options.

### Behavior and accessibility

- Click, Arrow keys (RTL aware), Home/End move the selection with roving `tabindex`; fires `change` on the group with `detail.value` (`data-value` or the text).
- Groups added later: `PanaSegmented.bind(el)`.
- Reduced motion snaps the thumb; forced colors hides it and relies on the selected styling.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### SegmentedControl

#### Basic: the white thumb slides between options (click or arrow keys)

```html

<div><div class="pana-segmented" role="radiogroup" aria-label="View"><button type="button" role="radio" class="pana-segmented__item" aria-checked="true" tabindex="0">Board</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">List</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">Calendar</button></div></div>
<p id="seg-out" style="margin:8px 0 0;font-size:12px">Selected: Board</p>
```

#### Sizes (sm, md, lg)

```html

<div style="display:flex;flex-direction:column;gap:12px;align-items:flex-start">
  <div class="pana-segmented pana-segmented--sm" role="radiogroup" aria-label="sm"><button type="button" role="radio" class="pana-segmented__item" aria-checked="true" tabindex="0">Day</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">Week</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">Month</button></div>
  <div class="pana-segmented" role="radiogroup" aria-label="md"><button type="button" role="radio" class="pana-segmented__item" aria-checked="true" tabindex="0">Day</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">Week</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">Month</button></div>
  <div class="pana-segmented pana-segmented--lg" role="radiogroup" aria-label="lg"><button type="button" role="radio" class="pana-segmented__item" aria-checked="true" tabindex="0">Day</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">Week</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">Month</button></div>
</div>
```

#### Fill, with a disabled item

```html

<div style="max-width:400px"><div class="pana-segmented pana-segmented--fill" role="radiogroup" aria-label="Theme"><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1">Light</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="true" tabindex="0">Dark</button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1" aria-disabled="true">High contrast</button></div></div>
```

#### Icon only

```html

<div><div class="pana-segmented" role="radiogroup" aria-label="Layout"><button type="button" role="radio" class="pana-segmented__item" aria-checked="true" tabindex="0" aria-label="Grid"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="grid-view"><path d="M3.88884 9.66294C4.39329 10 5.09552 10 6.49998 10C7.90445 10 8.60668 10 9.11113 9.66294C9.32951 9.51702 9.51701 9.32952 9.66292 9.11114C9.99998 8.60669 9.99998 7.90446 9.99998 6.5C9.99998 5.09554 9.99998 4.39331 9.66292 3.88886C9.51701 3.67048 9.32951 3.48298 9.11113 3.33706C8.60668 3 7.90445 3 6.49998 3C5.09552 3 4.39329 3 3.88884 3.33706C3.67046 3.48298 3.48296 3.67048 3.33705 3.88886C2.99998 4.39331 2.99998 5.09554 2.99998 6.5C2.99998 7.90446 2.99998 8.60669 3.33705 9.11114C3.48296 9.32952 3.67046 9.51702 3.88884 9.66294Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.8888 9.66294C15.3933 10 16.0955 10 17.5 10C18.9044 10 19.6067 10 20.1111 9.66294C20.3295 9.51702 20.517 9.32952 20.6629 9.11114C21 8.60669 21 7.90446 21 6.5C21 5.09554 21 4.39331 20.6629 3.88886C20.517 3.67048 20.3295 3.48298 20.1111 3.33706C19.6067 3 18.9044 3 17.5 3C16.0955 3 15.3933 3 14.8888 3.33706C14.6705 3.48298 14.483 3.67048 14.337 3.88886C14 4.39331 14 5.09554 14 6.5C14 7.90446 14 8.60669 14.337 9.11114C14.483 9.32952 14.6705 9.51702 14.8888 9.66294Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path><path d="M3.88884 20.6629C4.39329 21 5.09552 21 6.49998 21C7.90445 21 8.60668 21 9.11113 20.6629C9.32951 20.517 9.51701 20.3295 9.66292 20.1111C9.99998 19.6067 9.99998 18.9045 9.99998 17.5C9.99998 16.0955 9.99998 15.3933 9.66292 14.8889C9.51701 14.6705 9.32951 14.483 9.11113 14.3371C8.60668 14 7.90445 14 6.49998 14C5.09552 14 4.39329 14 3.88884 14.3371C3.67046 14.483 3.48296 14.6705 3.33705 14.8889C2.99998 15.3933 2.99998 16.0955 2.99998 17.5C2.99998 18.9045 2.99998 19.6067 3.33705 20.1111C3.48296 20.3295 3.67046 20.517 3.88884 20.6629Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.8888 20.6629C15.3933 21 16.0955 21 17.5 21C18.9044 21 19.6067 21 20.1111 20.6629C20.3295 20.517 20.517 20.3295 20.6629 20.1111C21 19.6067 21 18.9045 21 17.5C21 16.0955 21 15.3933 20.6629 14.8889C20.517 14.6705 20.3295 14.483 20.1111 14.3371C19.6067 14 18.9044 14 17.5 14C16.0955 14 15.3933 14 14.8888 14.3371C14.6705 14.483 14.483 14.6705 14.337 14.8889C14 15.3933 14 16.0955 14 17.5C14 18.9045 14 19.6067 14.337 20.1111C14.483 20.3295 14.6705 20.517 14.8888 20.6629Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"></path></svg></button><button type="button" role="radio" class="pana-segmented__item" aria-checked="false" tabindex="-1" aria-label="Rows"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="left-to-right-list-bullet"><path d="M8 5.5L20 5.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"></path><path d="M8 12.5L20 12.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"></path><path d="M8 19.5L20 19.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"></path><path d="M4.375 5.5H4.25M4.5 5.5C4.5 5.63807 4.38807 5.75 4.25 5.75C4.11193 5.75 4 5.63807 4 5.5C4 5.36193 4.11193 5.25 4.25 5.25C4.38807 5.25 4.5 5.36193 4.5 5.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M4.375 12.5H4.25M4.5 12.5C4.5 12.6381 4.38807 12.75 4.25 12.75C4.11193 12.75 4 12.6381 4 12.5C4 12.3619 4.11193 12.25 4.25 12.25C4.38807 12.25 4.5 12.3619 4.5 12.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M4.375 19.5H4.25M4.5 19.5C4.5 19.6381 4.38807 19.75 4.25 19.75C4.11193 19.75 4 19.6381 4 19.5C4 19.3619 4.11193 19.25 4.25 19.25C4.38807 19.25 4.5 19.3619 4.5 19.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div>
```
