# Popover

A click-triggered surface anchored to a button, for a focused task or extra detail that does not need a dialog.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![popover light](../screenshots/popover-light.png) | ![popover dark](../screenshots/popover-dark.png) |

| | |
| --- | --- |
| Category | Feedback |
| Files | [`components/popover/popover.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/popover/popover.css), [`components/popover/popover.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/popover/popover.js) |
| Requires | nothing |
| Used by | [DateInput](dateinput.md), [FilterOverflow](filteroverflow.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/popover.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/popover.html) |

## Spec

### Description

A small surface anchored to its trigger for extra details or a brief interaction, without blocking the whole page.

### When to use and when not

#### Use when

Use it for secondary actions, inline confirmations, or supplementary information that does not warrant a full dialog, like quick settings, a small share form, or extra details beside the button or item that opened them.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Blocking tasks, longer forms, anything that needs a scrim. | [Dialog](dialog.md) |
| A list of actions. | [Dropdown](dropdown.md) |
| One value chosen from a predefined list. | [Selector](selector.md) |
| Short read-only text on hover or focus. | [Tooltip](tooltip.md) / [InfoTip](infotip.md) |
| Larger content needs a bottom panel on a narrow screen. | [BottomSheet](bottomsheet.md) |

### Dependencies

- CSS: `components/popover/popover.css`; `components/button/button.css` for the trigger.
- JS: `components/popover/popover.js`.

### Example

```html
<button type="button" class="pana-button pana-button--secondary" aria-haspopup="dialog" aria-controls="settings">Settings</button>
<div class="pana-popover" id="settings" popover="auto" role="dialog" aria-modal="true" aria-label="Settings"
     data-placement="below" data-alignment="start" style="width: 280px">
  <p>Board settings go here.</p>
  <button type="button" class="pana-button pana-button--primary">Save</button>
</div>
```

### Variants and states

- `data-placement`: `below` (default), `above`, `start`, `end`; flips when it does not fit; start/end follow RTL.
- `data-alignment`: `start` (default), `center`, `end`.
- Width via `style="width: …"`, capped to the viewport; scrolls when taller.
- Padding `--pana-popover-padding` (12px); `0` for flush content.
- `data-autofocus="false"` keeps focus on the trigger. `data-close-button="false"` skips the visually hidden "Close popover" button (`data-close-label` renames it). `data-static` renders in the page flow for previews.

### Behavior and accessibility

- Any button with `aria-controls="<id>"` toggles it (auto), or `PanaPopover.attach(trigger)` → `{open, close, isOpen, el}`.
- Escape and an outside click close it. Opening moves focus to the first control inside; closing returns it to the trigger.
- The trigger gets `aria-expanded`; `pana-open-change` fires with `{detail: {isOpen}}`.
- Give the surface `role="dialog"` and an `aria-label`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Popover

#### Showcase

```html

<div class="gallery-row"><button aria-haspopup="dialog" aria-controls="pop1" type="button" class="pana-button pana-button--secondary">Settings</button><div class="pana-popover" id="pop1" popover="auto" role="dialog" aria-modal="true" aria-label="Settings" data-placement="below" data-alignment="start" data-autofocus="false" style="width: 280px"><div style="display:flex;flex-direction:column;gap:12px"><h4 tabindex="0">Settings</h4><hr><p class="gallery-copy">Notifications, dark mode, and sound preferences.</p></div></div></div>
<span>Open state (static preview)</span>
<div class="gallery-row"><div class="pana-popover" data-static="" data-close-button="false" style="width: 280px" inert="" aria-hidden="true"><div style="display:flex;flex-direction:column;gap:12px"><h4 tabindex="0">Settings</h4><hr><p class="gallery-copy">Notifications, dark mode, and sound preferences.</p></div></div></div>
```

#### Confirm action

```html

<div class="gallery-row"><button aria-haspopup="dialog" aria-controls="pop2" type="button" class="pana-button pana-button--destructive">Delete project</button><div class="pana-popover" id="pop2" popover="auto" role="dialog" aria-modal="true" aria-label="Confirm deletion" data-placement="below" data-alignment="start" style="width: 300px"><div style="display:flex;flex-direction:column;gap:12px"><h4>Delete project?</h4><p class="gallery-copy">This will permanently delete the project and all its data. This action cannot be undone.</p><div style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><button type="button" class="pana-button pana-button--destructive" data-popover-close="">Delete</button><button type="button" class="pana-button pana-button--ghost" data-popover-close="">Cancel</button></div></div></div></div>
<span>Open state (static preview)</span>
<div class="gallery-row"><div class="pana-popover" data-static="" data-close-button="false" style="width: 300px" aria-hidden="true"><div style="display:flex;flex-direction:column;gap:12px"><h4>Delete project?</h4><p class="gallery-copy">This will permanently delete the project and all its data. This action cannot be undone.</p><div style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><button type="button" class="pana-button pana-button--destructive" data-popover-close="">Delete</button><button type="button" class="pana-button pana-button--ghost" data-popover-close="">Cancel</button></div></div></div></div>
```

#### Filter panel

```html

<div class="gallery-row"><button aria-haspopup="dialog" aria-controls="pop3" type="button" class="pana-button pana-button--secondary">Filter</button><div class="pana-popover" id="pop3" popover="auto" role="dialog" aria-modal="true" aria-label="Filter" data-placement="below" data-alignment="start" style="width: 240px"><div style="display:flex;flex-direction:column;gap:12px"><h4>Filter by status</h4><hr><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Active</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Archived</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Drafts</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Shared with me</span></span></label></div><hr><div style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><button type="button" class="pana-button pana-button--primary" data-popover-close="">Apply</button><button type="button" class="pana-button pana-button--ghost">Reset</button></div></div></div></div>
<span>Open state (static preview)</span>
<div class="gallery-row"><div class="pana-popover" data-static="" data-close-button="false" style="width: 240px" aria-hidden="true"><div style="display:flex;flex-direction:column;gap:12px"><h4>Filter by status</h4><hr><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Active</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Archived</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox" checked=""><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Drafts</span></span></label></div><div class="pana-checkbox-input"><label class="pana-checkbox-input__row"><input type="checkbox" class="pana-checkbox"><span class="pana-checkbox-input__labels"><span class="pana-checkbox-input__label">Shared with me</span></span></label></div><hr><div style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><button type="button" class="pana-button pana-button--primary" data-popover-close="">Apply</button><button type="button" class="pana-button pana-button--ghost">Reset</button></div></div></div></div>
```

#### Keyboard shortcuts

```html

<div class="gallery-row"><button aria-haspopup="dialog" aria-controls="pop4" type="button" class="pana-button pana-button--secondary">Shortcuts</button><div class="pana-popover" id="pop4" popover="auto" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" data-placement="below" data-alignment="start" style="width: 260px"><div style="display:flex;flex-direction:column;gap:8px"><h4>Keyboard shortcuts</h4><hr><div style="display:flex;gap:12px;align-items:center"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">⌘K</span><span class="gallery-copy">Command palette</span></div><div style="display:flex;gap:12px;align-items:center"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">⌘/</span><span class="gallery-copy">Toggle sidebar</span></div><div style="display:flex;gap:12px;align-items:center"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">⌘.</span><span class="gallery-copy">Quick actions</span></div></div></div></div>
<span>Open state (static preview)</span>
<div class="gallery-row"><div class="pana-popover" data-static="" data-close-button="false" style="width: 260px" aria-hidden="true"><div style="display:flex;flex-direction:column;gap:8px"><h4>Keyboard shortcuts</h4><hr><div style="display:flex;gap:12px;align-items:center"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">⌘K</span><span class="gallery-copy">Command palette</span></div><div style="display:flex;gap:12px;align-items:center"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">⌘/</span><span class="gallery-copy">Toggle sidebar</span></div><div style="display:flex;gap:12px;align-items:center"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">⌘.</span><span class="gallery-copy">Quick actions</span></div></div></div></div>
```

#### Settings panel

```html

<div class="gallery-row"><button aria-haspopup="dialog" aria-controls="pop5" type="button" class="pana-button pana-button--secondary">Settings</button><div class="pana-popover" id="pop5" popover="auto" role="dialog" aria-modal="true" aria-label="Settings" data-placement="below" data-alignment="start" style="width: 280px"><div style="display:flex;flex-direction:column;gap:12px"><h4>Settings</h4><hr><label style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between"><span style="display:flex;flex-direction:column"><span class="gallery-copy">Notifications</span><small>Receive push notifications</small></span><input type="checkbox" role="switch" class="pana-switch" checked=""></label><label style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between"><span style="display:flex;flex-direction:column"><span class="gallery-copy">Dark mode</span><small>Use dark color theme</small></span><input type="checkbox" role="switch" class="pana-switch"></label><label style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between"><span style="display:flex;flex-direction:column"><span class="gallery-copy">Sounds</span><small>Play sounds for actions</small></span><input type="checkbox" role="switch" class="pana-switch" checked=""></label></div></div></div>
<span>Open state (static preview)</span>
<div class="gallery-row"><div class="pana-popover" data-static="" data-close-button="false" style="width: 280px" aria-hidden="true"><div style="display:flex;flex-direction:column;gap:12px"><h4>Settings</h4><hr><label style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between"><span style="display:flex;flex-direction:column"><span class="gallery-copy">Notifications</span><small>Receive push notifications</small></span><input type="checkbox" role="switch" class="pana-switch" checked=""></label><label style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between"><span style="display:flex;flex-direction:column"><span class="gallery-copy">Dark mode</span><small>Use dark color theme</small></span><input type="checkbox" role="switch" class="pana-switch"></label><label style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between"><span style="display:flex;flex-direction:column"><span class="gallery-copy">Sounds</span><small>Play sounds for actions</small></span><input type="checkbox" role="switch" class="pana-switch" checked=""></label></div></div></div>
```

#### Hook usage (alignment center, padding 0)

```html

<div style="display:flex;justify-content:center;align-items:center;height:240px"><button aria-haspopup="dialog" aria-controls="pop6" type="button" class="pana-button pana-button--secondary">Open actions</button><div class="pana-popover" id="pop6" popover="auto" role="dialog" aria-modal="true" aria-label="Quick actions" data-placement="below" data-alignment="center" style="--pana-popover-padding: 0"><div class="pana-card pana-card--transparent" style="width:220px;--pana-card-padding:12px"><div style="display:flex;flex-direction:column;gap:8px"><span class="gallery-copy" style="font-weight: var(--pana-font-weight-bold)">Quick actions</span><button type="button" class="pana-button pana-button--primary pana-button--sm">Create task</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Share report</button></div></div></div></div>
```

#### placement=below × alignment

```html

<div class="gallery-row" style="justify-content:center;padding:8px 0"><button aria-haspopup="dialog" aria-controls="pop7" type="button" class="pana-button pana-button--secondary pana-button--sm">below start</button><div class="pana-popover" id="pop7" popover="auto" role="dialog" aria-modal="true" aria-label="below start" data-placement="below" data-alignment="start" style="width: 200px"><p class="gallery-copy">placement=below, alignment=start</p></div><button aria-haspopup="dialog" aria-controls="pop8" type="button" class="pana-button pana-button--secondary pana-button--sm">below center</button><div class="pana-popover" id="pop8" popover="auto" role="dialog" aria-modal="true" aria-label="below center" data-placement="below" data-alignment="center" style="width: 200px"><p class="gallery-copy">placement=below, alignment=center</p></div><button aria-haspopup="dialog" aria-controls="pop9" type="button" class="pana-button pana-button--secondary pana-button--sm">below end</button><div class="pana-popover" id="pop9" popover="auto" role="dialog" aria-modal="true" aria-label="below end" data-placement="below" data-alignment="end" style="width: 200px"><p class="gallery-copy">placement=below, alignment=end</p></div></div>
```

#### placement=above × alignment

```html

<div class="gallery-row" style="justify-content:center;padding:8px 0"><button aria-haspopup="dialog" aria-controls="pop10" type="button" class="pana-button pana-button--secondary pana-button--sm">above start</button><div class="pana-popover" id="pop10" popover="auto" role="dialog" aria-modal="true" aria-label="above start" data-placement="above" data-alignment="start" style="width: 200px"><p class="gallery-copy">placement=above, alignment=start</p></div><button aria-haspopup="dialog" aria-controls="pop11" type="button" class="pana-button pana-button--secondary pana-button--sm">above center</button><div class="pana-popover" id="pop11" popover="auto" role="dialog" aria-modal="true" aria-label="above center" data-placement="above" data-alignment="center" style="width: 200px"><p class="gallery-copy">placement=above, alignment=center</p></div><button aria-haspopup="dialog" aria-controls="pop12" type="button" class="pana-button pana-button--secondary pana-button--sm">above end</button><div class="pana-popover" id="pop12" popover="auto" role="dialog" aria-modal="true" aria-label="above end" data-placement="above" data-alignment="end" style="width: 200px"><p class="gallery-copy">placement=above, alignment=end</p></div></div>
```

#### placement=start × alignment

```html

<div class="gallery-row" style="justify-content:center;padding:8px 0"><button aria-haspopup="dialog" aria-controls="pop13" type="button" class="pana-button pana-button--secondary pana-button--sm">start start</button><div class="pana-popover" id="pop13" popover="auto" role="dialog" aria-modal="true" aria-label="start start" data-placement="start" data-alignment="start" style="width: 200px"><p class="gallery-copy">placement=start, alignment=start</p></div><button aria-haspopup="dialog" aria-controls="pop14" type="button" class="pana-button pana-button--secondary pana-button--sm">start center</button><div class="pana-popover" id="pop14" popover="auto" role="dialog" aria-modal="true" aria-label="start center" data-placement="start" data-alignment="center" style="width: 200px"><p class="gallery-copy">placement=start, alignment=center</p></div><button aria-haspopup="dialog" aria-controls="pop15" type="button" class="pana-button pana-button--secondary pana-button--sm">start end</button><div class="pana-popover" id="pop15" popover="auto" role="dialog" aria-modal="true" aria-label="start end" data-placement="start" data-alignment="end" style="width: 200px"><p class="gallery-copy">placement=start, alignment=end</p></div></div>
```

#### placement=end × alignment

```html

<div class="gallery-row" style="justify-content:center;padding:8px 0"><button aria-haspopup="dialog" aria-controls="pop16" type="button" class="pana-button pana-button--secondary pana-button--sm">end start</button><div class="pana-popover" id="pop16" popover="auto" role="dialog" aria-modal="true" aria-label="end start" data-placement="end" data-alignment="start" style="width: 200px"><p class="gallery-copy">placement=end, alignment=start</p></div><button aria-haspopup="dialog" aria-controls="pop17" type="button" class="pana-button pana-button--secondary pana-button--sm">end center</button><div class="pana-popover" id="pop17" popover="auto" role="dialog" aria-modal="true" aria-label="end center" data-placement="end" data-alignment="center" style="width: 200px"><p class="gallery-copy">placement=end, alignment=center</p></div><button aria-haspopup="dialog" aria-controls="pop18" type="button" class="pana-button pana-button--secondary pana-button--sm">end end</button><div class="pana-popover" id="pop18" popover="auto" role="dialog" aria-modal="true" aria-label="end end" data-placement="end" data-alignment="end" style="width: 200px"><p class="gallery-copy">placement=end, alignment=end</p></div></div>
```

#### padding: 0, 1, 2, 3 (default), 4, 6

```html

<div class="gallery-row" style="gap:16px;align-items:flex-start"><div class="pana-popover" data-static="" style="--pana-popover-padding: 0px" aria-hidden="true"><div style="background:var(--pana-color-background-muted);padding:4px 8px">padding 0</div></div><div class="pana-popover" data-static="" style="--pana-popover-padding: 4px" aria-hidden="true"><div style="background:var(--pana-color-background-muted);padding:4px 8px">padding 4</div></div><div class="pana-popover" data-static="" style="--pana-popover-padding: 8px" aria-hidden="true"><div style="background:var(--pana-color-background-muted);padding:4px 8px">padding 8</div></div><div class="pana-popover" data-static="" style="--pana-popover-padding: 12px" aria-hidden="true"><div style="background:var(--pana-color-background-muted);padding:4px 8px">padding 12</div></div><div class="pana-popover" data-static="" style="--pana-popover-padding: 16px" aria-hidden="true"><div style="background:var(--pana-color-background-muted);padding:4px 8px">padding 16</div></div><div class="pana-popover" data-static="" style="--pana-popover-padding: 24px" aria-hidden="true"><div style="background:var(--pana-color-background-muted);padding:4px 8px">padding 24</div></div></div>
```
