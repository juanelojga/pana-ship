# Dialog

A modal with a header, a scrolling body and a footer.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![dialog light](../screenshots/dialog-light.png) | ![dialog dark](../screenshots/dialog-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/dialog/dialog.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/dialog/dialog.css), [`components/dialog/dialog.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/dialog/dialog.js) |
| Requires | [Button](button.md), [Group](group.md), [Icon](icon.md), [IconButton](iconbutton.md) |
| Used by | [AlertDialog](alertdialog.md), [BottomSheet](bottomsheet.md), [CommandPalette](commandpalette.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/dialog.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/dialog.html) |

## Spec

### Description

Dialog displays a modal overlay that blocks interaction with the page until the user responds.

### When to use and when not

#### Use when

Use it to edit a profile, complete a short form, or review details that need focused attention before returning to the page.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A yes/no confirmation (no X, scrim never dismisses). | [AlertDialog](alertdialog.md) |
| Supporting content must stay open while the page remains interactive; it docks to the side on wide screens. | [BottomSheet](bottomsheet.md) in non-modal mode |
| A task should open from the bottom edge on a narrow screen. | [BottomSheet](bottomsheet.md) |
| A small anchored surface; no scrim. | [Popover](popover.md) |
| A searchable launcher for commands or destinations. | [CommandPalette](commandpalette.md) |

### Dependencies

- CSS: `components/dialog/dialog.css`, plus `components/button/button.css`, `components/iconbutton/iconbutton.css`, `components/icon/icon.css` for the close and footer buttons.
- JS: `components/dialog/dialog.js`.

### Example

```html
<button type="button" class="pana-button pana-button--secondary" data-dialog-open="d-show">Open dialog</button>

<dialog class="pana-dialog" id="d-show" aria-labelledby="d-show-t" style="--pana-dialog-width: 480px">
  <div class="pana-dialog__header">
    <div class="pana-dialog__titles">
      <h2 class="pana-dialog__title" id="d-show-t" tabindex="-1">Edit profile</h2>
      <p class="pana-dialog__subtitle">Update your display name and bio</p>
    </div>
    <div class="pana-dialog__actions">
      <button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close aria-label="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
    </div>
  </div>
  <div class="pana-dialog__content">Dialog content goes here.</div>
  <div class="pana-dialog__footer">
    <button type="button" class="pana-button pana-button--secondary" data-dialog-close>Cancel</button>
    <button type="button" class="pana-button pana-button--primary" data-dialog-close>Confirm</button>
  </div>
</dialog>
```

### Header anatomy

The header gives the dialog a clear name and keeps its dismissal control easy to find. It is part of Dialog, not a separate component.

- `pana-dialog__header` arranges the title area and actions.
- `pana-dialog__titles` contains the title and optional subtitle.
- `pana-dialog__title` names the task. Keep it brief and non-interactive; connect its ID to the dialog’s `aria-labelledby`.
- `pana-dialog__subtitle` provides short supporting context. Put lengthy explanations and form fields in the body.
- `pana-dialog__actions` holds the close button or other header actions. Give icon-only buttons accessible names.

The header supplies structure; opening, dismissal, focus placement, and focus return belong to Dialog’s behavior below. Do not assume that the title receives focus automatically.

### Variants and states

- Width `--pana-dialog-width` (400px default, capped at 100dvw − 32px); max height `--pana-dialog-max-height` (75dvh); padding `--pana-dialog-padding` (24px, 20px under 480px).
- `pana-dialog--fullscreen`: full viewport with safe-area padding.
- `pana-dialog--inline` on a `<div>`: static in-page preview.
- `pana-dialog--alert`: see AlertDialog.
- `data-purpose="form"`: the scrim does not dismiss (Escape still does).

### Behavior and accessibility

- `[data-dialog-open="id"]` opens, `[data-dialog-close]` inside closes; `PanaDialog.open(el)` / `PanaDialog.close(el)`. Fires `pana-open-change` with `{detail: {open}}`.
- Escape closes; a scrim click closes unless `data-purpose="form"`.
- Focus goes to `[autofocus]`, else the dialog (never ringing the X), and returns to the opener on close. If you call `showModal()` yourself, put `autofocus` on the `<dialog>`.
- Label with `aria-labelledby` pointing at the title. Enter animation is reduced under `prefers-reduced-motion`.

### Mobile footer

Under 480px the footer buttons stack full width in a column, primary (or destructive) first, with at least `--pana-space-6` between the body and the first button. Use default (medium) buttons, which keep the 12px control radius. Do not add `pana-button--lg` or `pana-button--full`. On desktop the footer stays a right-aligned row.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Dialog

#### Showcase (open)

```html

<div class="gallery-row"><button type="button" class="pana-button pana-button--primary" data-dialog-open="d-show">Open dialog</button></div><dialog class="pana-dialog" id="d-show" aria-labelledby="d-show-t" data-purpose="info"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-show-t" tabindex="-1">Dialog title</h2></div><div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close="" aria-label="Close" data-pana-tooltip="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div><div class="pana-dialog__content"><span class="gallery-copy">Dialog content goes here.</span></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--secondary" data-dialog-close="">Cancel</button><button type="button" class="pana-button pana-button--primary" data-dialog-close="">Confirm</button></div></dialog>
```

#### Confirmation dialog (inline preview; button opens the modal) · for a blocking confirm with no X, use the alert variant (pana-dialog--alert, role="alertdialog"): same look

```html

<div class="pana-dialog pana-dialog--inline" aria-labelledby="d-ci-t" data-purpose="form" style="--pana-dialog-width:400px" role="dialog"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-ci-t" tabindex="-1">Delete project?</h2></div><div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-open="d-cm" aria-label="Close" data-pana-tooltip="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div><div class="pana-dialog__content"><span class="gallery-copy">This will permanently delete "Marketing Dashboard" and all of its data. This action cannot be undone.</span></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--secondary" data-dialog-close="">Cancel</button><button type="button" class="pana-button pana-button--destructive" data-dialog-close="">Delete</button></div></div><dialog class="pana-dialog" id="d-cm" aria-labelledby="d-cm-t" data-purpose="form" style="--pana-dialog-width:400px"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-cm-t" tabindex="-1">Delete project?</h2></div><div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close="" aria-label="Close" data-pana-tooltip="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div><div class="pana-dialog__content"><span class="gallery-copy">This will permanently delete "Marketing Dashboard" and all of its data. This action cannot be undone.</span></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--secondary" data-dialog-close="">Cancel</button><button type="button" class="pana-button pana-button--destructive" data-dialog-close="">Delete</button></div></dialog>
```

#### Form dialog (inline preview; purpose=form, scrim does not dismiss)

```html

<div class="pana-dialog pana-dialog--inline" aria-labelledby="d-fi-t" data-purpose="form" style="--pana-dialog-width:480px" role="dialog"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-fi-t" tabindex="-1">Edit profile</h2><p class="pana-dialog__subtitle">Update your display name and bio</p></div><div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-open="d-fm" aria-label="Close" data-pana-tooltip="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div><div class="pana-dialog__content"><div class="pana-form-layout"><div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="d-fin">Display name</label></div><div class="pana-field__control"><div class="pana-text-input"><input class="pana-text-input__input" id="d-fin" value="" placeholder="Enter text"></div></div></div><div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="d-fib">Bio</label></div><div class="pana-field__control"><div class="pana-text-area"><textarea class="pana-text-area__control" id="d-fib" rows="3" placeholder="Tell us about yourself"></textarea></div></div></div></div></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--secondary" data-dialog-close="">Cancel</button><button type="button" class="pana-button pana-button--primary" data-dialog-close="">Save</button></div></div><dialog class="pana-dialog" id="d-fm" aria-labelledby="d-fm-t" data-purpose="form" style="--pana-dialog-width:480px"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-fm-t" tabindex="-1">Edit profile</h2><p class="pana-dialog__subtitle">Update your display name and bio</p></div><div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close="" aria-label="Close" data-pana-tooltip="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div><div class="pana-dialog__content"><div class="pana-form-layout"><div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="d-fmn">Display name</label></div><div class="pana-field__control"><div class="pana-text-input"><input class="pana-text-input__input" id="d-fmn" value="" placeholder="Enter text"></div></div></div><div class="pana-field"><div class="pana-field__labels"><label class="pana-field__label" for="d-fmb">Bio</label></div><div class="pana-field__control"><div class="pana-text-area"><textarea class="pana-text-area__control" id="d-fmb" rows="3" placeholder="Tell us about yourself"></textarea></div></div></div></div></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--secondary" data-dialog-close="">Cancel</button><button type="button" class="pana-button pana-button--primary" data-dialog-close="">Save</button></div></dialog>
```

#### With subtitle (inline)

```html

<div class="pana-dialog pana-dialog--inline" aria-labelledby="d-sub-t" data-purpose="info" style="--pana-dialog-width:400px" role="dialog"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-sub-t" tabindex="-1">Share document</h2><p class="pana-dialog__subtitle">Anyone with the link can view</p></div><div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close="" aria-label="Close" data-pana-tooltip="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div><div class="pana-dialog__content"><span class="gallery-copy">Invite people to collaborate on this document.</span></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--secondary">Copy link</button><button type="button" class="pana-button pana-button--primary">Done</button></div></div>
```

#### Scrolling content

```html

<div class="gallery-row"><button type="button" class="pana-button pana-button--secondary" data-dialog-open="d-scroll">Read terms</button></div><dialog class="pana-dialog" id="d-scroll" aria-labelledby="d-scroll-t" data-purpose="info" style="--pana-dialog-width:480px;--pana-dialog-max-height:60dvh"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-scroll-t" tabindex="-1">Terms of service</h2></div><div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close="" aria-label="Close" data-pana-tooltip="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div><div class="pana-dialog__content"><div style="display:flex;flex-direction:column;gap:12px"><p class="gallery-copy" style="display:block;margin:0">Section 1. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 2. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 3. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 4. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 5. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 6. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 7. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 8. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 9. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 10. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 11. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 12. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 13. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 14. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p><p class="gallery-copy" style="display:block;margin:0">Section 15. Terms of service paragraph with enough words to fill the line and make the content scroll inside the dialog body while the header and footer stay put.</p></div></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--secondary" data-dialog-close="">Decline</button><button type="button" class="pana-button pana-button--primary" data-dialog-close="">Accept</button></div></dialog>
```

#### Fullscreen dialog

```html

<div class="pana-card" style="width:320px"><div style="display:flex;flex-direction:column;gap:12px"><div style="display:flex;flex-direction:column;gap:4px"><span class="gallery-copy" style="font-weight:700">Help &amp; Documentation</span><small>5 articles · Last updated Apr 2026</small></div><button type="button" class="pana-button pana-button--secondary" data-dialog-open="d-full">Open documentation</button></div></div><dialog class="pana-dialog pana-dialog--fullscreen" id="d-full" aria-labelledby="d-full-t" data-purpose="info" style="--pana-dialog-width:400px"><div class="pana-dialog__header"><div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-full-t" tabindex="-1">Help &amp; Documentation</h2></div><div class="pana-dialog__actions"><button type="button" class="pana-button pana-button--ghost pana-icon-button" data-dialog-close="" aria-label="Close" data-pana-tooltip="Close"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div><div class="pana-dialog__content"><div style="display:flex;flex-direction:column;gap:24px"><div style="display:flex;flex-direction:column;gap:4px"><h3>Getting started</h3><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">Create your first project by clicking New Project in the sidebar. Choose a template or start from scratch.</span></div><div style="display:flex;flex-direction:column;gap:4px"><h3>Team members</h3><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">Invite collaborators from Settings &gt; Team. Each member can have Admin, Editor, or Viewer permissions.</span></div><div style="display:flex;flex-direction:column;gap:4px"><h3>Billing</h3><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">Free plans include up to 3 projects. Upgrade to Pro for unlimited projects and priority support.</span></div><div style="display:flex;flex-direction:column;gap:4px"><h3>API access</h3><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">Generate API keys from Settings &gt; Developer. Rate limits are 1,000 requests per minute on free plans.</span></div><div style="display:flex;flex-direction:column;gap:4px"><h3>Data export</h3><span class="gallery-copy" style="color: var(--pana-color-text-secondary)">Export your data anytime from Settings &gt; Data. Exports are available as CSV or JSON within 24 hours.</span></div></div></div><div class="pana-dialog__footer"><button type="button" class="pana-button pana-button--primary" data-dialog-close="">Close</button></div></dialog>
```

#### Dialog with grouped content

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--secondary" data-dialog-open="d-grouped">Open grouped dialog</button>
</div>
<dialog class="pana-dialog" id="d-grouped" aria-labelledby="d-grouped-title">
  <div class="pana-dialog__header">
    <div class="pana-dialog__titles"><h2 class="pana-dialog__title" id="d-grouped-title">Workspace details</h2></div>
  </div>
  <div class="pana-dialog__content">
    <section class="pana-group" aria-labelledby="d-grouped-workspace">
      <h3 class="pana-group__label" id="d-grouped-workspace">Workspace</h3>
      <div class="pana-group__card">
        <div class="pana-group__row"><span>Name</span><span class="pana-group__value">Design Team</span></div>
        <div class="pana-group__row"><span>Members</span><span class="pana-group__value">8</span></div>
      </div>
    </section>
  </div>
  <div class="pana-dialog__footer">
    <button type="button" class="pana-button pana-button--primary" data-dialog-close="">Done</button>
  </div>
</dialog>
```
