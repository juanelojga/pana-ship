# Group

A titled set of rows on one card, like a page of Settings; also used inside dialogs and sheets.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![group light](../screenshots/group-light.png) | ![group dark](../screenshots/group-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/group/group.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/group/group.css) |
| Requires | nothing |
| Used by | [BottomSheet](bottomsheet.md), [Dialog](dialog.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/group.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/group.html) |

## Spec

### Description

A titled card containing a few related settings, facts, or controls, with title above and optional helper text below. It keeps information about one topic together.

### When to use and when not

#### Use when

Use it for related settings or for a few labelled facts inside a dialog or sheet.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A long or growing collection of similar items (messages, people, tasks); a group holds a handful of rows that rarely change. | [List](list.md) |
| One self-contained piece of content, not a set of rows. | [Card](card.md) |

### Dependencies

- CSS: `components/group/group.css`; `components/icon/icon.css` for the chevron, and the CSS of any control a row holds (`components/switch/switch.css`, `components/selector/selector.css`, …).

### Example

```html
<section class="pana-group" aria-labelledby="g-rules">
  <h2 class="pana-group__label" id="g-rules">Acting now</h2>
  <div class="pana-group__card">
    <label class="pana-group__row">
      <span>Morning summary</span>
      <input type="checkbox" role="switch" class="pana-switch" checked>
    </label>
    <a class="pana-group__row" href="#rule-1">
      <span>Reply drafts</span>
      <span class="pana-group__value">Off</span>
      <svg class="pana-icon pana-icon--sm pana-group__chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-right-01"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a>
  </div>
  <p class="pana-group__helper">Nothing is sent without your OK.</p>
</section>
```

### Variants and states

- Adjacent Groups use `--pana-space-6` (24 px). Group titles use `--pana-font-size-secondary` (13 px) and `--pana-font-line-height-secondary` (18 px).

- Dividers are inset to the row text. Clickable links and buttons use the same rounded inset hover/pressed surface as contained Lists; adjacent dividers hide during hover, press, and keyboard focus. Value and control rows keep their own interaction behavior.
- Row kinds: a `<div>` for a value or a control, a `<label>` that wraps a Switch or Checkbox (the whole row toggles it), an `<a>` or `<button>` that opens a page or does one thing (hover and pressed state layers, focus ring inside the card).
- `pana-group__value`: trailing muted text (a status, the current choice). `pana-group__chevron`: a row that opens another page.
- Inside a Dialog, AlertDialog or BottomSheet the card takes the group surface over the sheet's muted background.
- One thing per row end: a value, a control or a chevron (a value plus a chevron is fine). Never a switch, a delete button and a chevron on one row.

### Behavior and accessibility

- Give the section `aria-labelledby` pointing at its `pana-group__label`, so screen readers announce the group name. Use the heading level that fits the page outline.
- A clickable row is a real `<a>` or `<button>`; never a `<div>` with a click handler.
- The chevron is decorative (`aria-hidden="true"`); the row's text says where it goes.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Group

#### A settings page: groups of rows with a section title and helper text

```html

<div style="max-width: 420px; padding: 16px; background: var(--pana-color-background-body);">
  <section class="pana-group" aria-labelledby="g-connection">
    <h2 class="pana-group__label" id="g-connection">Connection</h2>
    <div class="pana-group__card">
      <a class="pana-group__row" href="#group">
        <span>WhatsApp</span>
        <span class="pana-group__value">Connected</span>
        <svg class="pana-icon pana-icon--sm pana-group__chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-right-01"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
      </a>
    </div>
  </section>
  <section class="pana-group" aria-labelledby="g-preferences">
    <h2 class="pana-group__label" id="g-preferences">Preferences</h2>
    <div class="pana-group__card">
      <a class="pana-group__row" href="#group"><span>Language</span><span class="pana-group__value">English</span></a>
      <button type="button" class="pana-group__row"><span>Time zone</span><span class="pana-group__value">Pacific</span></button>
      <a class="pana-group__row" href="#group"><span>Notifications</span><span class="pana-group__value">On</span></a>
    </div>
  </section>
  <section class="pana-group" aria-labelledby="g-rules">
    <h2 class="pana-group__label" id="g-rules">Acting now</h2>
    <div class="pana-group__card">
      <label class="pana-group__row">
        <span>Morning summary</span>
        <input type="checkbox" role="switch" class="pana-switch" checked="">
      </label>
      <label class="pana-group__row">
        <span>Reply drafts</span>
        <input type="checkbox" role="switch" class="pana-switch">
      </label>
      <div class="pana-group__row">
        <span>Last run</span>
        <span class="pana-group__value">Today, 8:00</span>
      </div>
    </div>
    <p class="pana-group__helper">Nothing is sent without your OK.</p>
  </section>
</div>
```
