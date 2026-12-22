# Pana Design System docs

Documentation of every component in the [Pana Design System](https://github.com/ultr4nerd/pana-design-system) **v0.1.0** (design version 4), the UI kit for building Pana tricks.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

- **[Build a trick, start to finish](build-a-trick.md)**: the one path from an empty folder to a trick on your Pana, UI and backend, with `npm run new-trick`, `trick:add` and `trick:check`
- **[Getting started: build a trick with the design system](getting-started.md)**: the plain HTML/JS path, no build step
- **[Building a trick GUI](frontend.md)**: the SDK, refresh, navigation, deep links, the iframe, security, local mocks
- **[Building a trick backend](backend.md)**: handlers, manifest fields, languages (Python, Rust, …)
- **[Testing a trick](testing.md)**: validation, handlers, logs, the dev loop, Backstage test builds, unit, integration and end-to-end tests, CI, common mistakes
- **[Svelte, Vite and TypeScript tricks](svelte.md)**: a template and `npm run new-trick`, compiled to plain JS in `gui/`
- [Tokens](tokens.md): 175 `--pana-*` custom properties in 16 groups
- 56 components in 4 categories, below
- 3 full-screen templates: [Inbox](templates/inbox.md), [Sprint Board](templates/kanban-board.md), [Service jobs](templates/table-filter.md)
- A live showcase trick: [`com.juanelojga.design-showcase/`](../com.juanelojga.design-showcase/)

Each component page has light and dark screenshots, its files and dependencies, the full spec (when to use it, example, variants, accessibility) and the literal markup of every gallery example.

## Controls

| Component | What it is | Preview |
| --- | --- | --- |
| [Button](components/button.md) | A clickable action | <img src="screenshots/button-light.png" width="160" alt=""> |
| [ButtonGroup](components/buttongroup.md) | Connected buttons with a shared surface | <img src="screenshots/buttongroup-light.png" width="160" alt=""> |
| [ContextMenu](components/contextmenu.md) | The Dropdown menu, opened at the pointer on right-click, long-press, Shift+F10 or the Menu key | <img src="screenshots/contextmenu-light.png" width="160" alt=""> |
| [Drag](components/drag.md) | Pointer drag-and-drop of items between lists, like cards between board columns | <img src="screenshots/drag-light.png" width="160" alt=""> |
| [Dropdown](components/dropdown.md) | A button that opens a menu of actions; the More menu variant opens it from a three-dot icon button | <img src="screenshots/dropdown-light.png" width="160" alt=""> |
| [FilterOverflow](components/filteroverflow.md) | The filter row of the table-filter template that folds filters into a "More" menu when space runs out | <img src="screenshots/filteroverflow-light.png" width="160" alt=""> |
| [IconButton](components/iconbutton.md) | A square button that holds only an icon, for compact toolbars and card actions | <img src="screenshots/iconbutton-light.png" width="160" alt=""> |
| [Pagination](components/pagination.md) | Previous / page input / next, or dots | <img src="screenshots/pagination-light.png" width="160" alt=""> |
| [SegmentedControl](components/segmentedcontrol.md) | A single-choice switcher for views or modes | <img src="screenshots/segmentedcontrol-light.png" width="160" alt=""> |
| [SideNav](components/sidenav.md) | Vertical app navigation | <img src="screenshots/sidenav-light.png" width="160" alt=""> |
| [Tabs](components/tabs.md) | A row of tabs for navigation or panels, with an overflow TabMenu | <img src="screenshots/tabs-light.png" width="160" alt=""> |
| [ToggleButton](components/togglebutton.md) | A ghost Button that stays on | <img src="screenshots/togglebutton-light.png" width="160" alt=""> |
| [ToggleButtonGroup](components/togglebuttongroup.md) | Connected ToggleButtons | <img src="screenshots/togglebuttongroup-light.png" width="160" alt=""> |

## Inputs

| Component | What it is | Preview |
| --- | --- | --- |
| [Calendar](components/calendar.md) | A month grid for picking a day or a range | <img src="screenshots/calendar-light.png" width="160" alt=""> |
| [Checkbox](components/checkbox.md) | The shared checkbox | <img src="screenshots/checkbox-light.png" width="160" alt=""> |
| [CheckboxList](components/checkboxlist.md) | A labelled group of checkboxes for picking several options | <img src="screenshots/checkboxlist-light.png" width="160" alt=""> |
| [CommandPalette](components/commandpalette.md) | Search-and-run menu in a modal, with groups, an empty state, a footer and key caps | <img src="screenshots/commandpalette-light.png" width="160" alt=""> |
| [DateInput](components/dateinput.md) | A single date field with a calendar picker | <img src="screenshots/dateinput-light.png" width="160" alt=""> |
| [FileInput](components/fileinput.md) | Pick or drop files; shows the chosen names | <img src="screenshots/fileinput-light.png" width="160" alt=""> |
| [MultiSelector](components/multiselector.md) | A field that picks several values from a list with checkboxes | <img src="screenshots/multiselector-light.png" width="160" alt=""> |
| [NumberInput](components/numberinput.md) | A numeric field | <img src="screenshots/numberinput-light.png" width="160" alt=""> |
| [RadioList](components/radiolist.md) | A labelled group of radio buttons for picking one option | <img src="screenshots/radiolist-light.png" width="160" alt=""> |
| [Selector](components/selector.md) | A field that picks one value from a short list, like the sprint on a board | <img src="screenshots/selector-light.png" width="160" alt=""> |
| [Slider](components/slider.md) | Single value or range slider with marks | <img src="screenshots/slider-light.png" width="160" alt=""> |
| [Switch](components/switch.md) | An on/off toggle on a native `<input type="checkbox" role="switch">` | <img src="screenshots/switch-light.png" width="160" alt=""> |
| [TextArea](components/textarea.md) | Multi-line text field, using the Field label and status from `textinput.css` | <img src="screenshots/textarea-light.png" width="160" alt=""> |
| [TextInput](components/textinput.md) | A labelled single-line field, with the shared Field label, description and status message | <img src="screenshots/textinput-light.png" width="160" alt=""> |
| [TimeInput](components/timeinput.md) | A typed time field | <img src="screenshots/timeinput-light.png" width="160" alt=""> |
| [Tokenizer](components/tokenizer.md) | A field that turns entries into removable tokens | <img src="screenshots/tokenizer-light.png" width="160" alt=""> |
| [Typeahead](components/typeahead.md) | A search field with a suggestion listbox | <img src="screenshots/typeahead-light.png" width="160" alt=""> |

## Content

| Component | What it is | Preview |
| --- | --- | --- |
| [Avatar](components/avatar.md) | A person or workspace picture, with initials or a placeholder icon when there is no image | <img src="screenshots/avatar-light.png" width="160" alt=""> |
| [AvatarGroup](components/avatargroup.md) | A row of overlapping avatars, ending in a "+N" count for the rest | <img src="screenshots/avatargroup-light.png" width="160" alt=""> |
| [Badge](components/badge.md) | A small pill for a status or a label | <img src="screenshots/badge-light.png" width="160" alt=""> |
| [Card](components/card.md) | A bordered content container; `--clickable` makes the whole card one link or button, `--selectable` makes it a radio or checkbox choice | <img src="screenshots/card-light.png" width="160" alt=""> |
| [Chat](components/chat.md) | The Chat family: ChatLayout, message list, messages and bubbles, composer | <img src="screenshots/chat-light.png" width="160" alt=""> |
| [Collapsible](components/collapsible.md) | A header that shows and hides content | <img src="screenshots/collapsible-light.png" width="160" alt=""> |
| [Group](components/group.md) | A titled set of rows on one card, like a page of Settings; also used inside dialogs and sheets | <img src="screenshots/group-light.png" width="160" alt=""> |
| [Icon](components/icon.md) | An inline SVG, sized and colored to sit next to text and inside controls | <img src="screenshots/icon-light.png" width="160" alt=""> |
| [List](components/list.md) | Rows of content with start/end slots | <img src="screenshots/list-light.png" width="160" alt=""> |
| [Markdown](components/markdown.md) | Typography for rendered markdown / rich text | <img src="screenshots/markdown-light.png" width="160" alt=""> |
| [OverflowList](components/overflowlist.md) | A row that shows the children that fit and folds the rest into an indicator | <img src="screenshots/overflowlist-light.png" width="160" alt=""> |
| [StatusDot](components/statusdot.md) | An 8px colored dot that marks a state, usually next to a short label | <img src="screenshots/statusdot-light.png" width="160" alt=""> |
| [Table](components/table.md) | A data table with sorting, row selection and column resizing | <img src="screenshots/table-light.png" width="160" alt=""> |
| [Token](components/token.md) | A compact chip for tags, filters and people | <img src="screenshots/token-light.png" width="160" alt=""> |

## Feedback

| Component | What it is | Preview |
| --- | --- | --- |
| [AlertDialog](components/alertdialog.md) | A modal that asks the person to confirm or cancel an action, usually a destructive one | <img src="screenshots/alertdialog-light.png" width="160" alt=""> |
| [Banner](components/banner.md) | An inline status notice | <img src="screenshots/banner-light.png" width="160" alt=""> |
| [BottomSheet](components/bottomsheet.md) | A panel that slides up from the bottom edge | <img src="screenshots/bottomsheet-light.png" width="160" alt=""> |
| [Dialog](components/dialog.md) | A modal with a header, a scrolling body and a footer | <img src="screenshots/dialog-light.png" width="160" alt=""> |
| [EmptyState](components/emptystate.md) | A centered icon, title and one short line that fill an area with nothing in it yet, like an empty board column | <img src="screenshots/emptystate-light.png" width="160" alt=""> |
| [InfoTip](components/infotip.md) | A small "i" button that reveals help next to a label, value or metric | <img src="screenshots/infotip-light.png" width="160" alt=""> |
| [Popover](components/popover.md) | A click-triggered surface anchored to a button, for a focused task or extra detail that does not need a dialog | <img src="screenshots/popover-light.png" width="160" alt=""> |
| [ProgressBar](components/progressbar.md) | Determinate or indeterminate progress, with optional label and value | <img src="screenshots/progressbar-light.png" width="160" alt=""> |
| [Skeleton](components/skeleton.md) | A pulsing loading placeholder | <img src="screenshots/skeleton-light.png" width="160" alt=""> |
| [Spinner](components/spinner.md) | An SVG track and rotating arc, in small, medium, and large sizes | <img src="screenshots/spinner-light.png" width="160" alt=""> |
| [Toast](components/toast.md) | A short-lived inverted message, bottom center | <img src="screenshots/toast-light.png" width="160" alt=""> |
| [Tooltip](components/tooltip.md) | A short dark hint next to a control or an info icon | <img src="screenshots/tooltip-light.png" width="160" alt=""> |

## Templates

| Template | Preview |
| --- | --- |
| [Inbox](templates/inbox.md) | <img src="screenshots/template-inbox-light.png" width="240" alt=""> |
| [Sprint Board](templates/kanban-board.md) | <img src="screenshots/template-kanban-board-light.png" width="240" alt=""> |
| [Service jobs](templates/table-filter.md) | <img src="screenshots/template-table-filter-light.png" width="240" alt=""> |

## Regenerate

```bash
npm install
npx playwright install chromium
npm run all   # screenshots + data/catalog.json, then docs, then the trick
```
