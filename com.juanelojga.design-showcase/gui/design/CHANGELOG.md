# Design changelog

One entry per version, newest first. A pull request that changes what tricks get from `design/` raises `VERSION` by one (once per pull request) and adds its entry here: what changes on screen, and every class, token or global that was renamed or removed, so `update-design` can port a trick from one version to the next.

## v4: Declarative gallery categories

- Every component declares a category in index.json. The gallery and Design System viewer use that same catalog.
- Gallery references inherit their component's category or declare a registered category. Missing and unknown categories are rejected.
- No component classes, tokens or runtime globals changed.

## v3 — Design system v2.1

Studio uses the integer version 3 for this v2.1 update.

- Card classes now use the `pana-` prefix; markup and selectors must migrate together. No visual changes or compatibility aliases. Renames: `card` → `pana-card`, `card--blue` → `pana-card--blue`, `card--clickable` → `pana-card--clickable`, `card--cyan` → `pana-card--cyan`, `card--dashed` → `pana-card--dashed`, `card--fill` → `pana-card--fill`, `card--flush` → `pana-card--flush`, `card--gray` → `pana-card--gray`, `card--green` → `pana-card--green`, `card--high` → `pana-card--high`, `card--low` → `pana-card--low`, `card--med` → `pana-card--med`, `card--muted` → `pana-card--muted`, `card--orange` → `pana-card--orange`, `card--pink` → `pana-card--pink`, `card--purple` → `pana-card--purple`, `card--red` → `pana-card--red`, `card--selectable` → `pana-card--selectable`, `card--teal` → `pana-card--teal`, `card--transparent` → `pana-card--transparent`, `card--yellow` → `pana-card--yellow`, `card__footer` → `pana-card__footer`, `card__header` → `pana-card__header`, `card__search` → `pana-card__search`, `card__target` → `pana-card__target`, `card__title` → `pana-card__title`, `card__title--display` → `pana-card__title--display`.

- `PanaUI` delegates Tooltip, Menu and Selector behavior to the dedicated components. Its methods remain available; standalone callers must now load those component scripts as documented in README.md. No intended visual changes.

- Clickable Group rows now use contained-List-style inset hover/pressed surfaces and focus rings. Dividers align with row text and disappear beside active rows; row spacing is unchanged.
- Group titles use the 13 px secondary text size, and adjacent groups have 24 px of space between them.
- BottomSheet places the grab handle above the header, supports left or centered titles, and stacks footer actions at full width. Header spacing stays consistent across compact widths. Non-modal sheets layer above page controls and dock to the side on desktop.
- Modal BottomSheet opens the shared Dialog above 480 px. The gallery and filter overlays share this cutoff. Removed the sheet-only `data-desktop="dialog"` and `data-layout` options and the static preview classes. Explicit `data-desktop="popover"` remains available for anchored pickers.
- Removed the Profile and Routed Profile Dialog variants and their profile-only classes `pana-dialog__hero`, `pana-dialog__close-x`, and `pana-dialog__close-back`. Standard, fullscreen, and grouped-content dialogs remain available.
- Dialog close buttons use the shared ghost IconButton shape and interaction states. Dialogs use 12 px between the header and body.
- AlertDialog now uses shared Dialog markup throughout. Removed `pana-alert-dialog` and its `__header`, `__title`, `__description`, and `__actions` classes. The Inbox delete confirmation uses `pana-dialog--alert`.
- Tables keep readable minimum widths for flexible columns and scroll inside a keyboard-accessible `pana-table-scroll` region when space runs out.
- Filter overflow keeps nested menus within the panel and closes them before restoring the filter row.
- Applied filters use the muted accent background so their selected state reads separately from hover and press.
- Small Selectors use the shared 32 px control height and align with small Buttons.
- Removed Toolbar from the design system and gallery. Removed `pana-toolbar`, `pana-toolbar__lane`, `pana-toolbar__lane--end`, `pana-toolbar--pane-header` and the `PanaToolbar` global. The Kanban template keeps its responsive header layout in its own CSS.

- Token gains `pana-token--action`, a clickable value chip with the neutral card-muted ground, pill shape and a touch-sized vertical hit area.
- Contained List dividers can be aligned with a leading control through `--pana-list-divider-inset-inline-start` and `--pana-list-divider-inset-inline-end` on the list.
- List rows gain `pana-list__item--emphasized`, a medium-weight title for rows that are destinations or primary objects without the unread state.
- BottomSheet's `data-desktop="popover"` mode now positions programmatic `PanaSheet.open(sheet, opener)` openings, does not scroll-lock the page on desktop, and accepts `--pana-sheet-popover-width`. Modal sheets also receive pointer events again so scrim taps can actually dismiss them. Desktop popover sheets re-anchor when their content changes size.


## v2

The Pana design system, flattened from cavarres/pana-design-system at `aa592ce`, replaces the v1 theme. v1 stays in `design/v1/` for the tricks that still use it.

- One folder per component (`components/<name>/`: CSS, README, JS where it has behavior). A trick takes only the components it lists, through `studio design <id>`: `gui/design/pana.css`, `pana.js`, `fonts/` and `source.json`.
- Squarer shapes: controls use one rounded-square radius (8px); only a large primary button is a pill. Sizes small 32px, medium 40px (the default), large 48px.
- Fonts ship with the trick (`gui/design/fonts/`, variable Inter and Zodiak, JetBrains Mono) instead of the hosted static files.
- New here: Group (`components/group/`, the Settings-style section title, card, rows and helper; Dialog and BottomSheet import it), and `js/pana-base.js` with the input modality guard (moved out of `js/pana-ui.js`) and haptics (`data-pana-haptic="press"`, `PanaHaptics.press()`).
- Renamed from v1: every `paco-*` class is now a `pana-*` component class (`paco-button primary` → `pana-button pana-button--primary`, `paco-group`/`paco-row` → `pana-group`/`pana-group__row`, `paco-dialog paco-alert` → `pana-dialog pana-dialog--alert`, `paco-sheet` → `pana-bottom-sheet`, `paco-toast` → Toast), `--theme-*`/`--paco-*` tokens → `--pana-*`, `PacoSheets`/`PacoControls` → `PanaDialog`/`PanaSheet`/`PanaSelector`, `PacoHaptics` → `PanaHaptics`, `data-paco-haptic` → `data-pana-haptic`.
