# Building a trick GUI with Svelte, Vite and TypeScript

Pana serves a trick's `gui/` folder as static files, and Backstage installs the trick folder from git as is: it runs no build and does not follow submodules. The design system is plain HTML, CSS and JS, so a trick needs no build step ([frontend §15](frontend.md#15-performance)). This page covers the other path: write the GUI in **Svelte 5 + TypeScript**, compile it with **Vite** into plain `gui/index.html`, `gui/app.js` and `gui/app.css`, and commit that output.

Everything on this page is in this repo: the template in [`templates/svelte-trick/`](../templates/svelte-trick/), the build in [`scripts/vite/pana-trick.mjs`](../scripts/vite/pana-trick.mjs), the commands in [`scripts/trick.mjs`](../scripts/trick.mjs), and a scaffolded, built example in [`examples/com.example.svelte-notes/`](../examples/com.example.svelte-notes/).

## 1. Make a trick

```bash
npm install
npm run new-trick -- com.you.mytrick "My trick"
```

This copies the template to `./com.you.mytrick/` (use `--dir examples` to put it elsewhere), fills in the id and name, and runs the first build, so `gui/` exists right away. The template is a complete trick: a notes list with the `list_notes` query and the `note_added` and `note_removed` events, a Python backend, and tests. Rename or replace them for your trick.

```
com.you.mytrick/                 folder name == manifest id
  manifest.json  SKILL.md  install.sh  uninstall.sh
  scripts/run.sh  backend/app.py   handlers (docs/backend.md)
  backend/pana_trick.py            the shared handler library: do not edit
  tests/backend/  tests/run.sh     backend tests (python3 only, run on the host too)
  ui/                              the source you edit
    index.html                     theme boot + <!-- pana:design --> + #app + /src/main.ts
    vite.config.ts                 svelte() and panaTrick({ components: [...] })
    src/main.ts                    exports start(trick): what gui/index.html calls
    src/App.svelte                 the screen
    src/lib/api.ts                 the only file that names handlers
    src/lib/notes.svelte.ts        screen state with runes, refresh rules
    src/lib/design.ts              toast(), iconSvg(), the use:pana action
    src/lib/sdk.ts  src/pana.d.ts  types for the SDK and the design system globals
    src/dev/mock-sdk.ts            dev only, never built
    src/**/*.test.ts               vitest
  gui/                             BUILD OUTPUT: commit it, never edit it
```

Backstage installs trick folders that sit at the **root** of the repo it watches ([getting-started §6](getting-started.md#6-install-it-on-your-pana)). The build tooling lives in this repo, so either develop tricks here at the root, or copy the finished folder (with `gui/`) into the watched repo. `ui/` ships with the trick but Pana never serves it: only `gui/` is the entrypoint's folder.

## 2. The commands

| Command | What it does |
| --- | --- |
| `npm run trick:dev -- <folder>` | Vite dev server on `ui/` with hot reload and the mock SDK. |
| `npm run trick:build -- <folder>` | `svelte-check` (fails on warnings), then `vite build` into `gui/`. |
| `npm run trick:test -- <folder>` | vitest on `ui/`, then `tests/run.sh` (backend). |
| `npm run trick:preview -- <folder>` | Serves the **built** `gui/` under `/tricks/<id>/` the way Pana does, and runs the real handlers. |
| `npm run trick:add -- <folder> event\|query <name> [--field key:type]…` | Adds a handler to `manifest.json`, `backend/app.py`, `api.ts`, the mock, `SKILL.md` and the backend tests, marked `TODO(trick:add)` ([build a trick §3](build-a-trick.md#3-add-each-handler)). |
| `npm run trick:add -- <folder> component <id>…` | Adds design components to `ui/vite.config.ts`. |
| `npm run trick:remove -- <folder> event\|query <name>` | The inverse of `trick:add`: removes the handler from the same six files, and lists the uses it cannot remove safely (the GUI, the store, other tests) for you to remove by hand ([build a trick §3](build-a-trick.md#3-add-each-handler)). |
| `npm run trick:check -- <folder> [--strict]` | Validates the manifest the way the validator and installer do, checks that every file names the same handlers, and lists leftover `TODO(trick:add)`s. Warns when the branch changed `version`. |
| `npm run trick:bump -- <folder> [patch\|minor\|major]` | Bumps `version` in `manifest.json`. Merges into `release/next` and `main` bump patch for you. |
| `npm run trick:verify -- <folder>` | Runs `trick:check --strict`, lints and format-checks the trick, rebuilds, and fails if the `gui/` on disk was stale (it warns when `gui/` is not committed yet): run it before you commit. |

`<folder>` is a path such as `examples/com.example.svelte-notes`, or an id at the repo root. Keep it inside this repo because the build resolves from its `node_modules`. Open the local URL printed by `trick:dev` or `trick:preview` in a browser.

## 3. What the build produces, and why

`panaTrick()` ([`scripts/vite/pana-trick.mjs`](../scripts/vite/pana-trick.mjs)) turns `ui/` into the page shape from [frontend §2](frontend.md#2-the-page-skeleton):

```html
<script>/* theme boot, from ui/index.html, before any CSS */</script>
<link rel="stylesheet" href="design/components/list/list.css">  <!-- the components you listed, and what they require -->
<link rel="stylesheet" href="app.css">                          <!-- Svelte component styles and src/app.css -->
<script src="design/js/pana-base.js"></script>                  <!-- then pana-icons.js and component JS -->
...
<main id="app" tabindex="-1"></main>
<script type="module">
  import { Trick } from '{{CP_BASE_URL}}/sdk/trick.v3.js';
  import { start } from './app.js';
  start(Trick({ id: location.pathname.split('/')[2] }));
</script>
```

| Rule | How the build keeps it |
| --- | --- |
| `{{CP_BASE_URL}}` is substituted only in `.html` files [DOC + SRV] | The SDK import is written inline into `gui/index.html`. `src/main.ts` only exports `start(trick)`. The build fails if `app.js` contains `{{` or loses the `start` export. |
| Never copy `trick.v3.js` [SDK] | The SDK is never bundled; the mock in `src/dev/` is only imported under `import.meta.env.DEV`, which the build removes. |
| The trick lives under `/tricks/<id>/` | `base: './'`: every path in `gui/` is relative. |
| Backstage does not follow submodules | The design system is copied from `vendor/pana-design-system` into `gui/design/`: `css/`, `fonts/`, `js/` and only the components you list (plus what they require, from `design/index.json`). |
| Never edit `gui/design/` | `gui/` is wiped and rewritten on every build. |
| Updates show on next load; no cache-busting names needed [SRV] | Output names are fixed (`app.js`, `app.css`), and the build is reproducible, so `git diff gui/` shows only real changes. |

Pick the design components in `ui/vite.config.ts`. Ids are the component page names in [docs/README.md](README.md):

```ts
panaTrick({ components: ['button', 'list', 'emptystate', 'skeleton', 'banner', 'alertdialog', 'toast', 'tooltip'] })
```

## 4. Svelte and the design system

The design system is markup plus CSS plus small classic scripts that set `window.Pana*`. Svelte renders the markup; the rules from [frontend §10](frontend.md#10-using-the-design-system) still apply: copy the markup from the component page, keep every `role`, `aria-*` and `data-*` attribute, lay out with your own CSS and never restyle a component. Global classes are fine: Svelte scopes only styles written in a component's `<style>`, so keep those for layout.

Component scripts come in two kinds:

- **Listen on `document`** (Dialog, AlertDialog, Banner, Toast, SegmentedControl clicks): they work with anything Svelte renders. Open dialogs with `dialog.showModal()` and read `returnValue` in `onclose`, as `App.svelte` does.
- **Bind to an element** (Tooltip, Tabs, ButtonGroup, Slider, Table, Selector…): their scripts scan the page on `DOMContentLoaded`, before Svelte renders. Attach each one as it mounts with the `use:pana` action from `src/lib/design.ts`:

```svelte
<button class="pana-button pana-button--ghost pana-icon-button" aria-label="Remove note"
        use:pana={['PanaTooltip', 'Remove note']}>
  <Icon name="delete-02" />
</button>
<div class="pana-tabs" use:pana={['PanaTabs']}>…</div>
```

Declare the globals you call in `src/pana.d.ts`, so TypeScript checks them.

Icons: `<Icon name="inbox" class="pana-icon pana-icon--lg" />` renders `PanaIcons.svg()` with `{@html}`. That is the only `{@html}` in the template, and it only ever gets design-system SVG. Render data as text (`{note.text}`), never with `{@html}`: notes and names can come from anyone the agent talked to ([frontend §13](frontend.md#13-security-and-privacy)).

## 5. Data, freshness and the SDK

- `src/lib/sdk.ts` types the SDK's four members ([frontend §3](frontend.md#3-the-sdk)). `src/lib/api.ts` is the only file that names handlers, and its `call()` turns both failures (a throw and `{ ok: false }`) into one thrown error.
- `src/lib/notes.svelte.ts` is the screen state, a class with `$state` fields. It follows [frontend §4](frontend.md#4-data-flow-and-freshness): one load at a time, skip unchanged data, refetch on `mano-trick-data-changed` (checking `event.source === window.parent` and the trick id), on becoming visible, and every 10 s while visible. A failed refresh keeps the list and shows a Banner; a failed first load shows an EmptyState with **Try again**.
- Removing asks first in an AlertDialog that names the note, disables the button while the event runs, and reports the result in a Toast.
- New notes come from chat, not from a form: the empty state says what to ask Pana.

## 6. Develop and test

**Dev server.** `npm run trick:dev -- <folder>` serves `ui/` with the mock SDK (`src/dev/mock-sdk.ts`, the same shape and failure modes as the real one). In the browser console:

```js
localStorage.mockMode = 'slow'   // or 'empty', 'error', '' ; then reload
mock.add('Buy milk')             // what the agent does from chat, plus Pana's data-changed message
mock.reset()
```

Open `?theme=light` and `?theme=dark`, at 375px and desktop widths. Keep the mock's handlers in step with `manifest.json`.

**Unit tests.** `npm run trick:test -- <folder>` runs vitest (jsdom, `@testing-library/svelte`) on `src/**/*.test.ts` and the backend tests. The template tests `call()`, the store's states and refresh rules, and the three screen states.

**The built page.** `npm run trick:preview -- <folder>` serves the committed `gui/` at `http://127.0.0.1:8766/tricks/<id>/`. Like Pana, it substitutes `{{CP_BASE_URL}}` in HTML only, serves a stand-in `/sdk/trick.v3.js`, and runs `install.sh` and the real handlers with `TRICK_*` variables (data in your temp folder). Add data the way the agent would:

```bash
curl -X POST -d '{"text":"Call the plumber"}' http://127.0.0.1:8766/tricks/com.you.mytrick/_api/events/note_added
```

The preview has no token, Back bridge, toolbar or media tickets, and no data-changed messages (the page picks changes up on its 10 s poll). Check those on a real Pana: push a branch and install it as a Preview build through Backstage ([testing](testing.md)).

**Code style.** The repo root holds one config for every trick: Prettier (`.prettierrc.json`, with the Svelte plugin), ESLint (`eslint.config.js`: JS, TypeScript and Svelte rules, Prettier wins on formatting), Ruff and mypy for Python (`pyproject.toml`) and `.editorconfig`. Before you commit:

```bash
npm run format
```

`npm run check` runs every check without writing (it is what CI runs), and `trick:verify` runs the same checks on one trick. For Python that is Ruff (formatting, plus lint rules for likely bugs, modern syntax, naming, unsafe SQL and missing annotations), `mypy --strict` on each trick's `backend/` and `tests/backend/`, and a check that every `backend/pana_trick.py` matches the template's ([backend](backend.md#the-dispatcher-pattern-recommended); `npm run trick:sync-py` updates the copies). Ruff and mypy run through `uvx`, so install [uv](https://docs.astral.sh/uv/); nothing is added to the Pana host, where backends still need only `python3`. Built `gui/` folders, the vendored design system and generated `docs/` are ignored (`.prettierignore`, which ESLint reads too).

## 7. Release

1. `npm run trick:verify -- <folder>`: lints, rebuilds and fails if `gui/` was stale. Commit what it rebuilt. CI (`.github/workflows/check.yml`) runs it on every pull request.
2. Leave `version` alone: a merge into `release/next` or `main` bumps the patch version of every trick it changed ([`.github/workflows/bump.yml`](../.github/workflows/bump.yml)).
3. Commit `ui/` and `gui/` together, then push. Backstage installs `main` on Production, `release/next` on Development, any other branch on Preview.

**New design system version:** update the submodule (README, "Update to a new design system version"), then rebuild each trick and commit its `gui/`.

## Open questions

1. ~~Whether the trick validator minds extra top-level folders such as `ui/`.~~ It does not: neither the validator nor the installer checks the layout. [CODE, confirmed by Pana Dec 2026]
2. The validator scans `gui/**/*.js` for URL params the GUI reads ([frontend §7](frontend.md#7-deep-links)). It sees the minified `app.js`, so read params with `new URLSearchParams(location.search).get('x')` written literally, and declare each in `links`; whether it recognizes them after minification was not checked. [INF]
