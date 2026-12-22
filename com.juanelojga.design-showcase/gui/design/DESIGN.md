# DESIGN.md: building with the Pana design system

Read this before writing any UI on top of this repo. Each component's README is the spec for its markup; this file tells you which one to pick and how to use it. It links the READMEs and never repeats them.

## Core principles

1. **Prefer native HTML.** Use `<button>`, `<a>`, `<dialog>`, `<details>`, `<input>`, `<label>`, `<table>`, `h1`–`h6`, `p`. Native text elements and links are already styled by `css/tokens.css` and `css/base.css`; there is no Heading or Text component.
2. **Reuse components.** If a component in `components/` does the job, use it with its documented markup. Compose components rather than building a new one.
3. **Use tokens.** Every color, space, radius, font size, shadow and motion value comes from a `--pana-*` custom property in `css/tokens.css`. No raw hex, px radii or ad-hoc shadows.
4. **Compose freely from what exists.** New screens and tricks are built by combining existing components, tokens and the layout utilities in `css/base.css`, as boldly as the job needs. This system is the starting point, not a ceiling: when the person you build for wants something it does not cover, go further and give them what they asked for, building the new part from tokens.
5. **Keep components intact.** Inside the system, do not restyle a component with hand-written CSS or add a `pana-*` class or variant its README does not list. Page CSS lays things out (grid, flex, gaps with tokens, widths) and may set documented custom properties (`--pana-dialog-width`, `--pana-card-padding`, …). If you need a component to look different, that is a new variant to propose here, not a local override.
6. **Icons are Huge Icons only**, vendored in `icons/hugeicons/` and `js/pana-icons.js`. See [Icon](components/icon/README.md).

`studio design check` (run from the repo root) enforces part of this: every class in a README example and every `pana-*` class in `templates/` must exist in component or base CSS.

## In a trick

Official tricks follow `docs/design.md` in the repo root on top of this file: two rules (outward actions need the user's OK, secrets in a password field) and defaults such as the Pana app owning the chrome (no trick-name heading, no back or close button, no chat box), both themes and every state designed. So Chat and SideNav are not for trick screens.

A trick carries only what it uses. `./studio/bin/studio design list` shows the components; `studio design <id> --add list,toast` adds them and writes `gui/design/` (`pana.css`, `pana.js`, `fonts/`, `source.json`). Each component brings the ones it needs; optional ones (a tooltip on an icon button, an avatar in a list row) you add yourself. `studio check` warns when a screen uses a `pana-*` class from a component the trick did not add. A trick stays at the design version in its `source.json`: a component or variant that came later needs the trick moved first (`studio design diff <id>`, then `studio design <id> --version <N> --add <name>`; the `update-design` playbook), and both `studio check` and `--add` say so. Never edit `gui/design/`: a change goes into this folder and reaches tricks through `studio design`.

The page links them like this (the full page is in `studio/template/gui/index.html`):

```html
<link rel="stylesheet" href="design/pana.css">
<link rel="stylesheet" href="app.css">
<script src="design/pana.js"></script>
```

## Workflow

1. **Find the component** with the selection guide below. When two look alike, follow the explicit pick.
2. **Read its README** (`components/<name>/README.md`): Description, When to use and when not, Dependencies, Example, Variants and states, Behavior and accessibility.
3. **Load its dependencies.** In a trick, `studio design <id> --add <name>` (and any optional dependency the README lists that you use). Elsewhere, exactly as listed: the component CSS (it `@import`s tokens, fonts, reset and base) and the CSS of any component it builds on, then `js/pana-base.js` and its JS. Outside the repo, copy `css/` and `fonts/` side by side (see [README.md](README.md)).
4. **Copy the Example markup** and change only content, ids and documented modifiers. Keep roles, `aria-*` and `data-*` attributes.
5. **Check it against the gallery page** linked at the top of each README (`./studio/bin/studio design gallery` in the repo root).
6. **Use the templates as reference** for whole screens: `templates/inbox/` (mail app), `templates/kanban-board/` (board with drag), `templates/table-filter/` (filterable data table).

## Component selection guide

### Actions

| Need | Use | Not |
| --- | --- | --- |
| One action with a label | [Button](components/button/README.md) | a styled `<a>` or `<div>` |
| One action, icon only, tight space | [IconButton](components/iconbutton/README.md) | Button with an empty label |
| Press feedback on a button that commits (Save, Delete) | `data-pana-haptic="press"` (`js/pana-base.js`) | vibrating from the trick |
| A button that stays on/off (Bold, Pin) | [ToggleButton](components/togglebutton/README.md) | Switch (that is a setting) |
| Connected related actions | [ButtonGroup](components/buttongroup/README.md) | separate buttons |
| Connected toggles, single or multiple | [ToggleButtonGroup](components/togglebuttongroup/README.md) | SegmentedControl (when "none" or several are valid) |
| A menu of actions from a button, or a ⋯ More menu | [Dropdown](components/dropdown/README.md) | Selector (that picks a value) |
| The same menu on right-click / long-press | [ContextMenu](components/contextmenu/README.md), always with a Dropdown too | ContextMenu alone |
| Search-and-run anything, Cmd/Ctrl+K | [CommandPalette](components/commandpalette/README.md) | Typeahead |

### Picking values

| Need | Use | Not |
| --- | --- | --- |
| One value from a short fixed list | [Selector](components/selector/README.md) | Dropdown, Typeahead |
| One value from a long or remote list, by typing | [Typeahead](components/typeahead/README.md) | Selector with 200 rows |
| Several values from a fixed list | [MultiSelector](components/multiselector/README.md) | Tokenizer |
| A few always-visible options, several allowed | [CheckboxList](components/checkboxlist/README.md) | MultiSelector |
| A few always-visible options, exactly one | [RadioList](components/radiolist/README.md) | Selector |
| Free entries that become chips (emails, new tags) | [Tokenizer](components/tokenizer/README.md) | MultiSelector |
| Switch the view or mode now (Board / List) | [SegmentedControl](components/segmentedcontrol/README.md) | Tabs, RadioList |
| A setting that applies immediately | [Switch](components/switch/README.md) | Checkbox |
| A yes/no form value, or row selection | [Checkbox](components/checkbox/README.md) | Switch |
| Rich, card-sized choices (plans) | [Card](components/card/README.md) `pana-card--selectable` | RadioList |
| Settings-style single choice with a check | [List](components/list/README.md) choice rows | RadioList |

Selector vs Typeahead vs MultiSelector, in one line each: Selector picks **one** from a **short** list; Typeahead **searches** a long list for one; MultiSelector picks **many** from a list.

### Text and numbers

| Need | Use |
| --- | --- |
| Single-line text, and the shared Field label/description/status | [TextInput](components/textinput/README.md) |
| Multi-line text | [TextArea](components/textarea/README.md) |
| An exact number | [NumberInput](components/numberinput/README.md) |
| An approximate value or a range | [Slider](components/slider/README.md) |
| One date / a time | [DateInput](components/dateinput/README.md) / [TimeInput](components/timeinput/README.md) |
| An always-visible month grid | [Calendar](components/calendar/README.md) |
| Files | [FileInput](components/fileinput/README.md) |

### Overlays

| Need | Use | Not |
| --- | --- | --- |
| A blocking task or form | [Dialog](components/dialog/README.md) on wide screens, [BottomSheet](components/bottomsheet/README.md) on narrow screens | Popover |
| Confirm or cancel one (often destructive) action | [AlertDialog](components/alertdialog/README.md) | Dialog with an X |
| Select filters | [Popover](components/popover/README.md) on wide screens, BottomSheet on narrow screens | AlertDialog |
| Small interactive content anchored to a button, no scrim | [Popover](components/popover/README.md) | Dialog |
| The name of an icon-only control | [Tooltip](components/tooltip/README.md) | InfoTip |
| Optional help behind an "i", can be pinned | [InfoTip](components/infotip/README.md) | Tooltip |

See [BottomSheet’s responsive overlay guidance](components/bottomsheet/README.md#when-to-use-and-when-not) for the desktop equivalents, including supplementary content that stays open. Use AlertDialog at either width for a confirmation.

### Feedback and status

| Need | Use | Not |
| --- | --- | --- |
| Confirm something just done, maybe with Undo; disappears | [Toast](components/toast/README.md) | Banner |
| A persistent notice in the page or section | [Banner](components/banner/README.md) | Toast |
| A status or category pill | [Badge](components/badge/README.md) | Token |
| A removable or clickable chip | [Token](components/token/README.md) | Badge |
| A colored state dot next to text | [StatusDot](components/statusdot/README.md) | Badge in dense rows |
| Measurable progress, or a page refresh bar | [ProgressBar](components/progressbar/README.md) | Spinner |
| A short busy indicator | [Spinner](components/spinner/README.md) (Button has its own: `aria-busy`) | ProgressBar |
| Placeholder while a known layout loads | [Skeleton](components/skeleton/README.md) | Spinner |
| Nothing here yet | [EmptyState](components/emptystate/README.md) | a bare sentence |

Toast vs Banner: Toast reacts to **what the person just did** and goes away; Banner describes **the state of the page** and stays until resolved or dismissed.

### Navigation and structure

| Need | Use | Not |
| --- | --- | --- |
| Sections or panels of one page/object | [Tabs](components/tabs/README.md) | SegmentedControl |
| App-level navigation | [SideNav](components/sidenav/README.md) (inside a BottomSheet on narrow screens) | Tabs |
| Pages of results | [Pagination](components/pagination/README.md) | — |
| Show/hide a section | [Collapsible](components/collapsible/README.md) | Tabs |
| A row that folds what does not fit | [OverflowList](components/overflowlist/README.md) | manual hiding |
| A filter row that folds into "+N" | [FilterOverflow](components/filteroverflow/README.md) | OverflowList alone |

Tabs vs SegmentedControl: Tabs change **what content** you are looking at (different sections); SegmentedControl changes **how the same content** is shown (Board / List), and always has exactly one selected.

### Content and data

| Need | Use | Not |
| --- | --- | --- |
| A container for one item | [Card](components/card/README.md) | `pana-section` |
| Rows of similar items | [List](components/list/README.md) | Table |
| A few titled settings rows on a card, like Pana's Settings | [Group](components/group/README.md) | List for a growing collection |
| Records across comparable columns | [Table](components/table/README.md) | List |
| Rendered markdown / rich text | [Markdown](components/markdown/README.md) | wrapping UI in `.pana-markdown` |
| Person or workspace picture / several of them | [Avatar](components/avatar/README.md) / [AvatarGroup](components/avatargroup/README.md) | — |
| Any glyph | [Icon](components/icon/README.md) | other icon sets |
| Drag items between lists (always with a menu alternative) | [Drag](components/drag/README.md) | custom drag code |

### Chat

| Need | Use |
| --- | --- |
| A conversation: messages, composer | [Chat](components/chat/README.md) |

### Not components

Layout helpers and native element styles live in `css/base.css`: `pana-section`, `pana-layout`, `pana-hstack` / `pana-vstack`, `pana-form-layout`, `pana-link`, `pana-hr`, `pana-visually-hidden`. Use them for page structure instead of writing layout CSS; see the "Native elements and utilities" section of [README.md](README.md).
