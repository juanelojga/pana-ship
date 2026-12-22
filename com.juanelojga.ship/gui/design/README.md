# Pana design system

Plain HTML, CSS and vanilla JS. No build step. This is the source: change it here, by pull request, and record the change in `CHANGELOG.md` (see Versions).

**Building UI with this system (human or agent): start with [DESIGN.md](DESIGN.md).** It has the rules, the component selection guide and the workflow; each component's own README has its markup. Official tricks also follow `docs/design.md` in the repo root, and take components with `studio design` (below).

## Rules

- **Icons: all icons come from Huge Icons. Never hand-draw or use another library.** Use the free stroke-rounded set ([hugeicons.com](https://hugeicons.com), MIT), vendored in `icons/hugeicons/` and `js/pana-icons.js`, so nothing loads from a CDN. Paste the SVG inline (`viewBox="0 0 24 24"`, `fill="none"`, `class="pana-icon ..."`, `data-icon="<name>"`) or call `PanaIcons.svg(name, cls)`. Need one that is not vendored yet: take it from `@hugeicons/core-free-icons`, add the SVG to `icons/hugeicons/` and the entry to `js/pana-icons.js`. See `components/icon/`.

## Components

One folder per component under `components/<name>/`: its CSS, a README with markup and options, and a JS file where it has behavior (the JS column). Component CSS imports `css/tokens.css`, `css/fonts.css`, `css/reset.css` then `css/base.css`, directly or through the component it builds on (IconButton, ToggleButton and the groups build on Button). This table is checked against the folders by `studio design check`; add a row when you add a folder.

| Component | Folder | JS | What it is |
| --- | --- | --- | --- |
| AlertDialog | `components/alertdialog/` | yes | A modal that asks the person to confirm or cancel an action, usually a destructive one |
| Avatar | `components/avatar/` |  | A person or workspace picture, with initials or a placeholder icon when there is no image |
| AvatarGroup | `components/avatargroup/` |  | A row of overlapping avatars, ending in a "+N" count for the rest |
| Badge | `components/badge/` |  | A small pill for a status or a label |
| Banner | `components/banner/` | yes | An inline status notice |
| BottomSheet | `components/bottomsheet/` | yes | A panel that slides up from the bottom edge |
| Button | `components/button/` |  | A clickable action |
| ButtonGroup | `components/buttongroup/` | yes | Connected buttons with a shared surface |
| Calendar | `components/calendar/` | yes | A month grid for picking a day or a range |
| Card | `components/card/` |  | A bordered content container; `--clickable` makes the whole card one link or button, `--selectable` makes it a radio or checkbox choice |
| Chat | `components/chat/` | yes | The Chat family: ChatLayout, message list, messages and bubbles, composer |
| Checkbox | `components/checkbox/` |  | The shared checkbox |
| CheckboxList | `components/checkboxlist/` |  | A labelled group of checkboxes for picking several options |
| Collapsible | `components/collapsible/` |  | A header that shows and hides content |
| CommandPalette | `components/commandpalette/` | yes | Search-and-run menu in a modal, with groups, an empty state, a footer and key caps |
| ContextMenu | `components/contextmenu/` | yes | The Dropdown menu, opened at the pointer on right-click, long-press, Shift+F10 or the Menu key |
| DateInput | `components/dateinput/` | yes | A single date field with a calendar picker |
| Dialog | `components/dialog/` | yes | A modal with a header, a scrolling body and a footer |
| Drag | `components/drag/` | yes | Pointer drag-and-drop of items between lists, like cards between board columns |
| Dropdown | `components/dropdown/` | yes | A button that opens a menu of actions; the More menu variant opens it from a three-dot icon button |
| EmptyState | `components/emptystate/` |  | A centered icon, title and one short line that fill an area with nothing in it yet, like an empty board column |
| FileInput | `components/fileinput/` | yes | Pick or drop files; shows the chosen names |
| FilterOverflow | `components/filteroverflow/` | yes | The filter row of the table-filter template that folds filters into a "More" menu when space runs out |
| Group | `components/group/` |  | A titled set of rows on one card, like a page of Settings; also used inside dialogs and sheets |
| Icon | `components/icon/` |  | An inline SVG, sized and colored to sit next to text and inside controls |
| IconButton | `components/iconbutton/` |  | A square button that holds only an icon, for compact toolbars and card actions |
| InfoTip | `components/infotip/` | yes | A small "i" button that reveals help next to a label, value or metric |
| List | `components/list/` | yes | Rows of content with start/end slots |
| Markdown | `components/markdown/` |  | Typography for rendered markdown / rich text |
| MultiSelector | `components/multiselector/` | yes | A field that picks several values from a list with checkboxes |
| NumberInput | `components/numberinput/` | yes | A numeric field |
| OverflowList | `components/overflowlist/` | yes | A row that shows the children that fit and folds the rest into an indicator |
| Pagination | `components/pagination/` | yes | Previous / page input / next, or dots |
| Popover | `components/popover/` | yes | A click-triggered surface anchored to a button, for a focused task or extra detail that does not need a dialog |
| ProgressBar | `components/progressbar/` |  | Determinate or indeterminate progress, with optional label and value |
| RadioList | `components/radiolist/` |  | A labelled group of radio buttons for picking one option |
| SegmentedControl | `components/segmentedcontrol/` | yes | A single-choice switcher for views or modes |
| Selector | `components/selector/` | yes | A field that picks one value from a short list, like the sprint on a board |
| SideNav | `components/sidenav/` |  | Vertical app navigation |
| Skeleton | `components/skeleton/` |  | A pulsing loading placeholder |
| Slider | `components/slider/` | yes | Single value or range slider with marks |
| Spinner | `components/spinner/` |  | An SVG track and rotating arc, in small, medium, and large sizes |
| StatusDot | `components/statusdot/` |  | An 8px colored dot that marks a state, usually next to a short label |
| Switch | `components/switch/` |  | An on/off toggle on a native `<input type="checkbox" role="switch">` |
| Table | `components/table/` | yes | A data table with sorting, row selection and column resizing |
| Tabs | `components/tabs/` | yes | A row of tabs for navigation or panels, with an overflow TabMenu |
| TextArea | `components/textarea/` | yes | Multi-line text field, using the Field label and status from `textinput.css` |
| TextInput | `components/textinput/` | yes | A labelled single-line field, with the shared Field label, description and status message |
| TimeInput | `components/timeinput/` | yes | A typed time field |
| Toast | `components/toast/` | yes | A short-lived inverted message, bottom center |
| ToggleButton | `components/togglebutton/` | yes | A ghost Button that stays on |
| ToggleButtonGroup | `components/togglebuttongroup/` | yes | Connected ToggleButtons |
| Token | `components/token/` |  | A compact chip for tags, filters and people |
| Tokenizer | `components/tokenizer/` | yes | A field that turns entries into removable tokens |
| Tooltip | `components/tooltip/` | yes | A short dark hint next to a control or an info icon |
| Typeahead | `components/typeahead/` | yes | A search field with a suggestion listbox |

There is no Heading or Text component: use native `h1`-`h6`, `p`, `span` and `small`, styled by the defaults at the end of `css/tokens.css`.

## Native elements and utilities

For spacious introductions, use the opt-in display typography tokens in `css/tokens.css`: `--pana-font-size-display` (32px) with `--pana-font-family-display`, `--pana-font-weight-display`, and `--pana-font-line-height-display` (38px). These do not change native heading sizes. Explanatory copy uses `--pana-font-size-large` with `--pana-font-line-height-large` (17px/24px).

Some things are not components. Their styles are base styles, in `css/base.css`, in `@layer pana-ds-base` so any component or page rule wins. The gallery shows them on the Base page.

- `css/base.css`, native elements: `<a>` (a classless link is styled; `pana-link` plus `--standalone`, `--primary`, `--secondary`, `--inherit`, `--underline`, `--truncate` for variants and for a `<button>` that looks like a link), `<hr>` (`pana-hr--strong`, `pana-hr--vertical` with `aria-orientation="vertical"`), and `<section class="pana-section">` (`--muted`, `--transparent`, `--pana-section-padding`) with its `pana-section__title`.
- `js/pana-base.js`, haptics: `data-pana-haptic="press"` on a button that commits something (Save, Done, Delete) asks the Pana app for press feedback; `PanaHaptics.press()` does it from code. Outside the app it does nothing.
- `css/base.css`, utilities: `pana-visually-hidden`; `pana-layout` with `__header`, `__header--divider` and `__content`; `pana-hstack` / `pana-vstack` with `pana-stack--gap-1` to `--gap-4`, `--between`, `--wrap`; `pana-form-layout` with `--horizontal`, `--horizontal-labels` (stacks at 480px and below), `__actions` and `__actions--end`.

## Gallery

Run `./studio/bin/studio design gallery` from the repo root and open the URL it prints (it sends no-cache, so edited CSS is never stale). The Design Gallery trick shows the same pages inside Pana. Pick a component in the left menu to see it; the address bar keeps the choice (`#card`). `?theme=dark` or `?theme=light` forces a theme, otherwise it follows the system.

## Other files

- `icons/hugeicons/` and `js/pana-icons.js`: the vendored Huge Icons set (see Rules).
- `css/tokens.css`: the single source of design values (colors, spacing, type scale, radii, shadows and motion, light and dark), plus the default styles for native text elements (`body`, `h1`-`h6`, `p`, `small`).
- Base stylesheets, in cascade order after `css/tokens.css`: `css/fonts.css` (self-hosted fonts), `css/reset.css` (color-scheme switch, layer order `reset, pana-ds-base, pana-ds-theme`, global reset), `css/base.css` (see above). `js/pana-ui.js` preserves the `PanaUI` helpers and delegates menus, selectors and tooltips to their components. Load `js/pana-base.js`, `components/dropdown/dropdown.js`, `components/selector/selector.js`, and `components/tooltip/tooltip.js` before calling `PanaUI`; also load each component's CSS. Existing `PanaUI` method signatures remain unchanged; pages that previously loaded only `pana-ui.js` must add those three component scripts. Theme, press-feedback and toolbar helpers remain in `pana-ui.js`. Drag states live only in `components/drag/drag.css`. Component CSS stays per component and imports tokens.css, fonts.css, reset.css, then base.css.
- Using it in a trick: `studio design <id> --add button,list` writes `gui/design/pana.css` and `pana.js` with the base, those components and what they need, the fonts in `gui/design/fonts/`, and `gui/design/source.json` (version and components). The page links `design/pana.css` and loads `design/pana.js`. Outside a trick there is no build step: copy `css/` and `fonts/` side by side (`css/fonts.css` loads them from the sibling `fonts/` folder), then link `css/tokens.css`, `css/fonts.css`, `css/reset.css`, `css/base.css` in that order, then the CSS of each component you use, and load `js/pana-base.js` before component scripts.
- `templates/inbox/`: a mail inbox built only from the components above (SideNav, List, Pagination, Typeahead, Collapsible, Markdown, Tokenizer, TextArea, FileInput, Toast undo, Banner, Spinner, AlertDialog, ContextMenu; its narrow-screen folder panel is a template-local drawer in `nav-drawer.css`) on fake data in its `data.js`.
- `templates/kanban-board/`: a Kanban board built from the components above (Selector, Dropdown, Tooltip, Drag, Card, Badge, EmptyState).
- `templates/table-filter/`: a filterable service-jobs table (Table, FilterOverflow, saved views, bulk actions, ProgressBar); see its README.
- `DESIGN.md`: principles, component selection guide and workflow for building with the system.
- `VERSION` and `CHANGELOG.md`: the design version tricks record, and what changed in each (see Versions).
- `index.json`: every component with what it is for, its files and the components it needs; written by `studio design index`.
- `v1/`: the previous theme (`theme.css`, `components.js`), kept for the tricks that still use it until they move to this one.
- `studio design check` (in the repo root, also part of `studio check`): fails if the Components table and `components/` folders diverge, if this README names a file that does not exist, if a component README lacks a required section, its gallery link or an html example, if an example uses a class its CSS does not define, or if a template uses an undefined `pana-*` class.

## Hover and pressed states

Load `js/pana-base.js` (the input modality guard; `studio design` always includes it) alongside component styles for touch press cancellation and hybrid input detection.

Two token pairs, one rule:

One state token, always layered. `--pana-color-state-hover` / `--pana-color-state-pressed` are a translucent warm brown (light `#5F412111` / `#5F412120`, dark `#06020026` / `#06020055`). Every hover and pressed state, on rows, ghost and icon buttons, menu items, tabs and colored components alike, paints them as a layer over the element's own background: `background-image: linear-gradient(var(--pana-color-state-hover), var(--pana-color-state-hover))`. Never set them as `background-color`. Over `background-surface` they land on the former sand fills (light `#F2F0EC` / `#E8E5E0`, dark `#2A2725` / `#22201E`). `fill-*` and `overlay-*` remain only as aliases of `state-*`. The inverted primary button keeps its own on-accent tint.

A selected table row keeps `accent-muted` on hover.

## Versions

`VERSION` is a whole number. A pull request that changes what tricks get (a class, a token, a component's look or behavior) raises it by one, once per pull request, and adds a `## v<N>` entry to `CHANGELOG.md` saying what changes on screen and every class, token or global renamed or removed. Version N is this folder as it stood last with `VERSION` at N, in git history; there are no tags (tags mark trick releases). A change to what tricks get without a new version makes `studio check` warn on every trick at that version, so raise it. Then run `studio design index` and `studio design check`.

A trick records the version it was built with in `gui/design/source.json` and keeps it until someone moves it: nothing updates a trick by itself. `studio check` says when a trick is behind; the `update-design` playbook moves it, one trick and one pull request at a time.

## Gallery categories

`index.json` owns category metadata for the standalone gallery and shared Design
System viewer. Register English names in `categories`; every component needs a
`category` referencing one of them. Add this metadata before running
`studio design index`, which preserves categories while updating generated file
and dependency fields. `studio design check` rejects missing or unknown categories.

Declare extra example pages in `galleryReferences` with a `title` and either a
`component` (inherit its category) or a `category` (standalone foundation/template).
Do not set both. New components appear automatically without editing viewer code.
