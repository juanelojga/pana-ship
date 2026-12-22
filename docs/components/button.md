# Button

A clickable action.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![button light](../screenshots/button-light.png) | ![button dark](../screenshots/button-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/button/button.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/button/button.css) |
| Requires | [Icon](icon.md) |
| Used by | [AlertDialog](alertdialog.md), [BottomSheet](bottomsheet.md), [ButtonGroup](buttongroup.md), [Card](card.md), [Chat](chat.md), [Dialog](dialog.md), [Dropdown](dropdown.md), [FilterOverflow](filteroverflow.md), [IconButton](iconbutton.md), [ToggleButton](togglebutton.md) |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/button.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/button.html) |

## Spec

### Description

Button triggers an action when clicked.

### When to use and when not

#### Use when

Use it for form submissions, confirmations, navigation, or any interaction that needs a clear call to action.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A compact action with a familiar icon and no visible text label. | [IconButton](iconbutton.md) |
| An option stays selected until clicked again (Bold, Pin, Mute). | [ToggleButton](togglebutton.md) |
| Several connected buttons sharing one surface. | [ButtonGroup](buttongroup.md) |
| A button that opens a menu of actions. | [Dropdown](dropdown.md) |
| Navigation, not an action. | A link styled as text (`pana-link` in `css/base.css`) |

### Dependencies

- CSS: `components/button/button.css`. Add `components/icon/icon.css` if the button holds an icon. No JS.

### Example

```html
<button type="button" class="pana-button pana-button--primary">Save</button>
<button type="button" class="pana-button pana-button--secondary">Cancel</button>
<button type="button" class="pana-button pana-button--primary" aria-busy="true" aria-disabled="true">Saving</button>
```

### Variants and states

- Variants: `pana-button--primary` (default look), `--secondary`, `--ghost`, `--destructive`.
- Sizes: `pana-button--sm` (32px), default md (40px), `pana-button--lg` (52px). Heights use `--pana-button-height-sm`, `--pana-button-height-md`, and `--pana-button-height-lg`. Small and medium use 15px/21px text with 12px and 16px horizontal padding respectively. Large uses 17px/24px text and 24px horizontal padding. Sizes are shared across variants. Icon-only buttons remain 32px with no padding. Corners: sm and md use the 8px control radius (`--pana-radius-control`); every `--lg` button is a full pill regardless of variant, and an `--lg` icon-only button is a circle.
- Elevation for floating buttons: `pana-button--elevation-low`, `--elevation-med`, `--elevation-high`.
- Hover, pressed and focus from `:hover`, `:active`, `:focus-visible`.
- Disabled: `aria-disabled="true"` (preferred, stays focusable) or `disabled`.
- Loading: `aria-busy="true" aria-disabled="true"` hides the label and shows a spinner.

### Behavior and accessibility

- Use a real `<button>` with `type="button"` unless it submits a form.
- With `aria-disabled`, your click handler must ignore clicks itself; the CSS only changes the look.
- A loading button keeps its text, so screen readers still announce the label.
- Transitions are off under `prefers-reduced-motion`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Button

Hover over a button or press Tab to see its live states.

#### Variants

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary">Primary</button>
  <button type="button" class="pana-button pana-button--secondary">Secondary</button>
  <button type="button" class="pana-button pana-button--ghost">Ghost</button>
  <button type="button" class="pana-button pana-button--destructive">Destructive</button>
</div>
<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary" aria-disabled="true">Primary</button>
  <button type="button" class="pana-button pana-button--secondary" aria-disabled="true">Secondary</button>
  <button type="button" class="pana-button pana-button--ghost" aria-disabled="true">Ghost</button>
  <button type="button" class="pana-button pana-button--destructive" aria-disabled="true">Destructive</button>
</div>
<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary" aria-busy="true" aria-disabled="true">Primary</button>
  <button type="button" class="pana-button pana-button--secondary" aria-busy="true" aria-disabled="true">Secondary</button>
  <button type="button" class="pana-button pana-button--ghost" aria-busy="true" aria-disabled="true">Ghost</button>
  <button type="button" class="pana-button pana-button--destructive" aria-busy="true" aria-disabled="true">Destructive</button>
</div>
```

#### Sizes

_sm 32px, md 40px, lg 52px. sm and md use the 8px control radius; every lg button is a full pill._

```html


<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary pana-button--sm">Small</button>
  <button type="button" class="pana-button pana-button--primary">Medium</button>
  <button type="button" class="pana-button pana-button--primary pana-button--lg">Large</button>
</div>
<div class="gallery-row">
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">Small</button>
  <button type="button" class="pana-button pana-button--secondary">Medium</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--lg">Large</button>
</div>
```

#### Icon

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>New item</button>
</div>
```

#### End slot

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--secondary">Messages<span class="pana-button__end">3</span></button>
  <button type="button" class="pana-button pana-button--secondary">Notifications<span class="pana-button__end">12</span></button>
  <button type="button" class="pana-button pana-button--secondary">Updates<span class="pana-button__end">New</span></button>
</div>
```

#### Floating

_Floating action buttons — raised above content with `elevation="med"`_

```html


<div class="gallery-row" style="gap:var(--pana-space-3); align-items:center">
  <button type="button" class="pana-button pana-button--primary pana-button--elevation-med"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>Primary</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--elevation-med"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>Secondary</button>
  <button type="button" class="pana-button pana-button--ghost pana-button--elevation-med"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>Ghost</button>
  <button type="button" class="pana-button pana-button--destructive pana-button--elevation-med"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>Destructive</button>
</div>
```

#### primary

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary pana-button--sm">sm</button>
  <button type="button" class="pana-button pana-button--primary">md</button>
  <button type="button" class="pana-button pana-button--primary pana-button--lg">lg</button>
</div>
<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary" data-gallery-state="hover">Hover</button>
  <button type="button" class="pana-button pana-button--primary" data-gallery-state="focus">Focus</button>
  <button type="button" class="pana-button pana-button--primary" aria-disabled="true">Disabled</button>
  <button type="button" class="pana-button pana-button--primary" aria-busy="true" aria-disabled="true">Loading</button>
</div>
```

#### secondary

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--secondary pana-button--sm">sm</button>
  <button type="button" class="pana-button pana-button--secondary">md</button>
  <button type="button" class="pana-button pana-button--secondary pana-button--lg">lg</button>
</div>
<div class="gallery-row">
  <button type="button" class="pana-button pana-button--secondary" data-gallery-state="hover">Hover</button>
  <button type="button" class="pana-button pana-button--secondary" data-gallery-state="focus">Focus</button>
  <button type="button" class="pana-button pana-button--secondary" aria-disabled="true">Disabled</button>
  <button type="button" class="pana-button pana-button--secondary" aria-busy="true" aria-disabled="true">Loading</button>
</div>
```

#### ghost

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--ghost pana-button--sm">sm</button>
  <button type="button" class="pana-button pana-button--ghost">md</button>
  <button type="button" class="pana-button pana-button--ghost pana-button--lg">lg</button>
</div>
<div class="gallery-row">
  <button type="button" class="pana-button pana-button--ghost" data-gallery-state="hover">Hover</button>
  <button type="button" class="pana-button pana-button--ghost" data-gallery-state="focus">Focus</button>
  <button type="button" class="pana-button pana-button--ghost" aria-disabled="true">Disabled</button>
  <button type="button" class="pana-button pana-button--ghost" aria-busy="true" aria-disabled="true">Loading</button>
</div>
```

#### destructive

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--destructive pana-button--sm">sm</button>
  <button type="button" class="pana-button pana-button--destructive">md</button>
  <button type="button" class="pana-button pana-button--destructive pana-button--lg">lg</button>
</div>
<div class="gallery-row">
  <button type="button" class="pana-button pana-button--destructive" data-gallery-state="hover">Hover</button>
  <button type="button" class="pana-button pana-button--destructive" data-gallery-state="focus">Focus</button>
  <button type="button" class="pana-button pana-button--destructive" aria-disabled="true">Disabled</button>
  <button type="button" class="pana-button pana-button--destructive" aria-busy="true" aria-disabled="true">Loading</button>
</div>
```

#### with icon

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>Add</button>
  <button type="button" class="pana-button pana-button--secondary"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>Add</button>
  <button type="button" class="pana-button pana-button--ghost"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>Add</button>
</div>
```

#### icon only

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--primary pana-button--icon-only pana-button--sm" aria-label="Add" title="Add"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
  <button type="button" class="pana-button pana-button--secondary pana-button--icon-only" aria-label="Add" title="Add"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
  <button type="button" class="pana-button pana-button--ghost pana-button--icon-only pana-button--lg" aria-label="Add" title="Add"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button>
</div>
```

#### end content

```html

<div class="gallery-row">
  <button type="button" class="pana-button pana-button--secondary">Inbox<span class="pana-button__end">12</span></button>
</div>
```

#### link

```html

<div class="gallery-row">
  <a class="pana-button pana-button--secondary" href="#button">Open docs</a>
</div>
```

#### full width

```html

<button type="button" class="pana-button pana-button--primary pana-button--full">Continue</button>
```
