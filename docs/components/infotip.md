# InfoTip

A small "i" button that reveals help next to a label, value or metric.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![infotip light](../screenshots/infotip-light.png) | ![infotip dark](../screenshots/infotip-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/infotip/infotip.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/infotip/infotip.css), [`components/infotip/infotip.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/infotip/infotip.js) |
| Requires | [Tooltip](tooltip.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/infotip.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/infotip.html) |

## Spec

### Description

An info icon that reveals help: a small "i" button.

### When to use and when not

#### Use when

Use it next to labels, values, and metrics for permission notes, metric definitions, and field help.

#### Use another component when

| Need | Use instead |
| --- | --- |
| The name or a short hint for an existing icon-only control. | [Tooltip](tooltip.md) |
| Help everyone should read, shown inline. | Field description (`pana-field__description` in TextInput) |
| Rich or interactive help (links, buttons). | [Popover](popover.md) |

### Dependencies

- CSS: `components/infotip/infotip.css`, `components/tooltip/tooltip.css`.
- JS: `components/tooltip/tooltip.js`, `components/infotip/infotip.js`.

### Example

```html
<button type="button" class="pana-infotip" aria-label="About WIP limit" data-pana-infotip="Max cards allowed in this column.">
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="information-circle"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
</button>

<script>PanaInfoTip.init(document);</script>
```

### Variants and states

- Icon sizes: `pana-infotip--xsm` (12px), default sm (16px), `--md` (20px), `--lg` (24px).
- Color: secondary text, primary on hover or while pinned (`aria-expanded="true"`).
- `data-placement` chooses the tooltip side, as Tooltip.
- Inside a Field label, use it in place of `pana-field__info`.

### Behavior and accessibility

- Hover and keyboard focus preview; click, Enter or Space pin it until Escape, a second press, a press outside, or focus leaving. Touch taps toggle.
- The press stops at the button, so an InfoTip inside a `<label>` or clickable row does not toggle it.
- `aria-label` ("About …") is required; the tip text is linked with `aria-describedby`.
- `PanaInfoTip.init(root)` wires every `.pana-infotip[data-pana-infotip]`; call it again for added content.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### InfoTip

#### Basic (hover or focus previews, click pins, Escape closes)

```html

<div class="gallery-row" style="gap:4px;align-items:center"><span class="gallery-copy">WIP limit</span><button type="button" class="pana-infotip" aria-label="About WIP limit" data-pana-infotip="Max cards allowed in this column."><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="information-circle"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div>
```

#### Sizes (xsm 12, sm 16, md 20, lg 24)

```html

<div class="gallery-row" style="gap:12px;align-items:center">
  <button type="button" class="pana-infotip pana-infotip--xsm" aria-label="About xsm" data-pana-infotip="Extra small"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="information-circle"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
  <button type="button" class="pana-infotip" aria-label="About sm" data-pana-infotip="Small (default)"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="information-circle"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
  <button type="button" class="pana-infotip pana-infotip--md" aria-label="About md" data-pana-infotip="Medium"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="information-circle"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
  <button type="button" class="pana-infotip pana-infotip--lg" aria-label="About lg" data-pana-infotip="Large"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="information-circle"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
</div>
```

#### In a Field label

```html

<div class="pana-field" style="max-width:320px"><div class="pana-field__labels"><label class="pana-field__label" for="r">Retention <button type="button" class="pana-infotip" aria-label="About retention" data-pana-infotip="Days we keep deleted items before purging them."><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="information-circle"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></circle><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></label></div><div class="pana-field__control"><div class="pana-text-input"><input class="pana-text-input__input" id="r" value="30"></div></div></div>
```
