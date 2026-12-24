# Build a trick, start to finish

This page is the single path from an empty folder to a trick that runs on your Pana. The trick has a Python backend and a Svelte GUI. Every step gives the exact command. Each step also links the page that explains *why*, so you only open those pages when you need them.

A **trick** is an app inside Pana: a folder with a `manifest.json`, a `SKILL.md` that tells the agent what the trick can do, handlers that read and change data, and a GUI that Pana shows next to the chat. Both the GUI and the agent use the same handlers.

```
 chat ──► Pana (reads SKILL.md) ──┐
                                  ├──► /_api/events|queries/<name> ──► scripts/run.sh ──► backend/app.py ──► JSON
 GUI (gui/app.js, from ui/) ──────┘                                                         │
      ▲                                                                                       └── $TRICK_APP_SUPPORT/data.db
      └── Pana says "data changed" after every event, and the GUI queries again
```

**`manifest.json` is the source of truth.** Every event and query appears in six files. `npm run trick:add` writes all six for you, and `npm run trick:check` fails when they drift apart:

| File | What it holds for each handler |
| --- | --- |
| `manifest.json` | the name, the event's `schema` or the query's `params`, and the handler script |
| `backend/app.py` | `@trick.handler("name")`: the code |
| `ui/src/lib/api.ts` | the typed method the GUI calls (optional: not every handler is for the GUI) |
| `ui/src/dev/mock-sdk.ts` | a fake handler for the dev server |
| `SKILL.md` | one line telling Pana what it does and when to use it |
| `tests/backend/test_handlers.py` | a test that runs it the way Pana does |

## The flow

Every trick change follows the same flow. Use the steps below from the terminal or ask a coding assistant to follow [build-trick](../.agents/skills/build-trick/SKILL.md). The skills are adapted from [Matt Pocock's skills](https://github.com/mattpocock/skills).

| Step | Skill | What comes out |
| --- | --- | --- |
| 1. Agree on the design | [grill-with-docs](../.agents/skills/grill-with-docs/SKILL.md) | Answers for the checklist in §2, plus new terms in `GLOSSARY.md` and ADRs in `docs/adr/` |
| 2. Write it down (several sessions only) | [to-spec](../.agents/skills/to-spec/SKILL.md) | A `trick-spec` GitHub issue |
| 3. Slice it (several sessions only) | [to-tickets](../.agents/skills/to-tickets/SKILL.md) | Sub-issues for the scaffold, each handler and the preview, with blocking links |
| 4. Build | [implement](../.agents/skills/implement/SKILL.md) | Test-first code on a feature branch, checked by `trick:verify` and reviewed by `trick-review` |
| 5. Ship | [pr](../.agents/skills/pr/SKILL.md) | A PR into `release/next` with a screenshot and a merge-danger call |
| 6. Improve the tools | [retro](../.agents/skills/retro/SKILL.md) | New `trick:check` rules, docs or glossary terms |

A small trick (about three handlers and one screen) skips steps 2 and 3. For a bigger one, keep steps 1–3 in one session, then run each ticket in a fresh one. The sections below are what step 4 does.

## 0. Prerequisites (once)

```bash
git clone --recurse-submodules git@github.com:juanelojga/pana-ship.git
cd pana-ship
npm install
```

You need Node 22, Python 3.12 (`python3`) and [uv](https://docs.astral.sh/uv/), which runs Ruff and mypy. On the Pana host, backends need only `python3` and its standard library. Do not add pip packages: nothing installs them there ([backend §3](backend.md#3-languages)).

## 1. Scaffold the trick

```bash
npm run new-trick -- com.you.todo "Todo" --description "Keeps the user's todo list and shows it."
```

- The id is reverse-DNS, in lowercase. The folder name always equals the id.
- Keep the folder **inside this repo**, at the root, which is the default. The build tools resolve from this repo's `node_modules`, and Backstage installs only trick folders at the root of the repo it watches.
- `--description` becomes the `SKILL.md` description. Pana reads it to decide when the trick is relevant.
- The command copies [`templates/svelte-trick/`](../templates/svelte-trick/), fills in the id and name, and runs the first build.

The new trick is a working **notes** sample: a backend, a GUI, tests and an `overview` query. Run it once before you change anything:

```bash
npm run trick:test -- com.you.todo
npm run trick:dev -- com.you.todo        # http://127.0.0.1:5173, on the mock SDK
```

## 2. Design the data and the handlers

Before you write any code, write down:

- **The data**: which tables and which columns.
- **Events**, which change something: `todo_added { text }`, `todo_done { id, done }`, `todo_removed { id }`.
- **Queries**, which only read: `list_todos`, plus `overview`: a cheap count you can call after every install to see that the trick and its data are alive (a convention; Pana does not require it).
- **What the person asks Pana in chat** for each event and query. This becomes `SKILL.md`.
- **What the screen shows**, and which handlers it calls. Apply the [UI and UX standards](ui-ux-standards.md) to each new or changed flow. Record the entry point, primary action, chosen surface, confirmation if needed, and what happens on failure, Cancel and Back. For example, keep configuration on a page and open at most one confirmation over it.

Rules ([backend §1-2](backend.md#1-manifest-fields)):

- Names are `lower_snake_case`. Events are things that happened (`todo_added`); queries are what they return (`list_todos`).
- Event fields are `string`, `integer`, `number` or `boolean`, and all of them are required. Use an object or an array only by passing a JSON string.
- Query params always arrive as strings. The manifest declares them `string`, and the handler converts them.
- Every change goes through an event, from the GUI too. Then Pana tells open GUIs to refresh, and the chat and the screen never disagree.

## 3. Add each handler

```bash
npm run trick:add -- com.you.todo event todo_added --field text:string
npm run trick:add -- com.you.todo event todo_done --field id:integer --field done:boolean
npm run trick:add -- com.you.todo event todo_removed --field id:integer
npm run trick:add -- com.you.todo query list_todos --returns object
```

| Flag | Meaning |
| --- | --- |
| `--field key:type` | One per field. `type` is `string` (the default), `integer`, `number` or `boolean`. For a query it becomes a string param, converted in the handler with `trick.param(key, int)`. |
| `--returns object\|array` | Queries only. It documents the reply; Pana does not enforce it. |
| `--no-gui` | Skip `api.ts`, for handlers that only the agent calls. |

Each run writes a stub in all six files. Every place you still have to fill in is marked `TODO(trick:add)`. This command lists them:

```bash
npm run trick:check -- com.you.todo
```

**Remove the sample.** Once your handlers exist, remove the notes handlers from the six files. `trick:remove` is the inverse of `trick:add`:

```bash
npm run trick:remove -- com.you.todo event note_added
npm run trick:remove -- com.you.todo event note_removed
npm run trick:remove -- com.you.todo query list_notes
```

Each run removes the handler from `manifest.json`, its function from `backend/app.py`, its `api.ts` method (and the `XxxReply` type `trick:add` wrote, once nothing uses it), its mock, its `SKILL.md` line, and the tests in `test_handlers.py` that run no other handler still in the manifest. It never touches code it cannot remove safely. It lists those lines under **Remove by hand**, with any import Ruff now finds unused. For the sample, that list covers the sample screen (`ui/src/lib/notes.svelte.ts`, its test and the notes markup in `App.svelte`), `api.test.ts`, `tests/backend/test_app.py`, `mock.add` in the mock, and the tests that also check `overview` or `uninstall.sh`. Delete or rewrite those yourself, then point `overview` at your own table. `trick:check` tells you which file still mentions a handler the manifest no longer has, or the other way round.

## 4. Write the backend

All of it lives in `backend/app.py`. [`backend/pana_trick.py`](../templates/svelte-trick/backend/pana_trick.py) is a shared library: do not edit it (`npm run trick:sync-py` keeps every copy the same).

```python
MIGRATIONS = [
    "CREATE TABLE IF NOT EXISTS todos(id INTEGER PRIMARY KEY, text TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0)",
]  # only ever append: never edit a step that shipped

@trick.handler("todo_added")
def todo_added() -> Result:
    text = trick.payload("text").strip()
    if not text:
        raise Fail("A todo needs some text.")          # → {"ok": false, "error": "..."}, shown to the person
    with trick.db() as conn:                           # one transaction, migrations applied
        todo_id = conn.execute("INSERT INTO todos(text) VALUES (?)", (text,)).lastrowid
    return {"id": todo_id}                             # → {"ok": true, "id": 1}

@trick.handler("list_todos")
def list_todos() -> Result:
    with trick.db() as conn:
        rows = conn.execute("SELECT id, text, done FROM todos ORDER BY id").fetchall()
    return {"items": [{**dict(r), "done": bool(r["done"])} for r in rows]}
```

| Helper | Use |
| --- | --- |
| `trick.payload("key", int)` | An event field, decoded and type-checked. Missing or wrong → `Fail`. |
| `trick.param("key", int)` | A query param, converted from its string. |
| `trick.db()` | SQLite in `$TRICK_APP_SUPPORT/data.db`. Always use `?` placeholders, never f-strings. |
| `raise Fail("...")` | A business error, in words the person understands. |
| `trick.log("...")` | A line on stderr, which ends up in the server log. |

Any other exception becomes a generic `{"ok": false}`, and its traceback goes to the log. Handlers must answer within 30 s ([backend §2](backend.md#2-handlers-the-contract)).

Try one by hand:

```bash
cd com.you.todo
TRICK_APP_SUPPORT=/tmp/todo TRICK_PAYLOAD_TEXT='"Buy milk"' python3 backend/app.py todo_added
TRICK_APP_SUPPORT=/tmp/todo python3 backend/app.py list_todos
```

## 5. Write the backend tests

| File | What it tests |
| --- | --- |
| `tests/backend/test_app.py` | Unit tests: `trick.call("todo_added", app_support=tmp, payload={...})` runs a handler in-process. |
| `tests/backend/test_handlers.py` | Integration tests: each handler run exactly as Pana runs it (`bash scripts/run.sh`), plus the manifest checks. `trick:add` wrote one stub test per handler; replace its `TODO(trick:add)` with real values and assertions. |

Test the happy path, every `Fail`, and a reply's exact shape. Details: [testing §10-11](testing.md#10-backend-unit-tests).

## 6. Write the GUI

The source is in `ui/src/`. The build writes `gui/`, which you never edit.

1. **Pick components.** Browse [docs/README.md](README.md) and copy the markup from each component page. Keep every `role`, `aria-*` and `data-*` attribute, and never restyle a component. Register each one:
   ```bash
   npm run trick:add -- com.you.todo component checkbox list emptystate
   ```
2. **Call the backend only through `api.ts`.** `trick:add` wrote a typed method, such as `api.todoAdded({ text })` or `api.listTodos()`. Replace each `XxxReply` type marked `TODO(trick:add)` with the real fields, and unwrap the reply the way `listNotes` does.
3. **Screen state** goes in a class with `$state` fields, like [`notes.svelte.ts`](../templates/svelte-trick/ui/src/lib/notes.svelte.ts). It refreshes on Pana's `mano-trick-data-changed` message, when the page becomes visible, and every 10 s, and it never overlaps loads ([frontend §4](frontend.md#4-data-flow-and-freshness)).
4. **Design every state.** Follow the [feedback rules](ui-ux-standards.md#feedback) and [frontend §5](frontend.md#5-every-state-is-designed). Distinguish an initial failure from a failed refresh. Keep existing data and show a retry banner when a refresh fails.
5. **Components whose JS binds to an element** (Tooltip, Tabs, Slider, Table, …) need `use:pana={['PanaTooltip', 'label']}`. Declare each global you call in `ui/src/pana.d.ts` ([svelte §4](svelte.md#4-svelte-and-the-design-system)).
6. **Render data as text** (`{todo.text}`), never with `{@html}`. Data can come from anyone the agent talked to.
7. Check light and dark (`?theme=dark`), and widths of 375 px and desktop.

## 7. Make the mock behave like the backend

`ui/src/dev/mock-sdk.ts` is what `trick:dev` runs on. Replace each `TODO(trick:add)` stub with the same behaviour and the **same error messages** as `app.py`, and replace the seed data with yours. In the dev server's console:

```js
localStorage.mockMode = 'empty' // or 'error', 'slow', ''  then reload
mock.reset()
```

Update `mock.add` to call your own event. It plays the agent: it adds an item from "chat" and sends the data-changed message.

## 8. Write SKILL.md

`SKILL.md` is where Pana learns about your trick. A fresh chat loads only its `description`, so write that in the words a person would use. Move long or rare instructions to `references/<topic>.md` and say when to open each ([backend §5](backend.md#5-how-the-gui-and-the-agent-call-it)). Write one line per event and query: what it does, the fields, what it returns, and **when to use it**. Add one line on what the screen shows.

```markdown
- Event `todo_added` `{ text: string }`: add a todo. Use when the user says "add … to my list" or "remind me to …".
- Event `todo_removed` `{ id: integer }`: delete a todo. Ask first, naming it.
- Query `list_todos`: `{ ok, items: [{ id, text, done }] }`. Use before answering "what's on my list?" and to find an id.
```

## 9. Test, preview and check

```bash
npm run trick:test -- com.you.todo       # vitest (ui/) + backend tests
npm run trick:dev -- com.you.todo        # the GUI on the mock, hot reload
npm run trick:build -- com.you.todo      # svelte-check (warnings fail), then ui/ → gui/
npm run trick:preview -- com.you.todo    # the BUILT gui/ with the REAL handlers, served like Pana
```

While the preview runs, act like the agent:

```bash
curl -X POST -d '{"text":"Buy milk"}' http://127.0.0.1:8766/tricks/com.you.todo/_api/events/todo_added
curl http://127.0.0.1:8766/tricks/com.you.todo/_api/queries/list_todos
```

Open the URL printed by `trick:dev` or `trick:preview` in a browser. Pass `--port <number>` to either command if you need a different port. When scaffolding for Claude's browser pane, pass `--claude-launch` to `new-trick` to add the optional dev and preview entries to `.claude/launch.json`.

For every UI change, run the [UI and UX review checklist](ui-ux-standards.md#review-checklist) during preview. Record the flows tested, results, any gaps and the reasons for SHOULD exceptions. Fix MUST violations and recheck before approval. The strict check cannot verify interaction behavior.

Before you commit, the strict check must pass. It fails on any `TODO(trick:add)` left:

```bash
npm run format
npm run trick:verify -- com.you.todo     # trick:check --strict, lint, rebuild, gui/ must match ui/
```

## 10. Release

1. **Leave `version` alone.** When a merge into `release/next` or `main` changes `gui/`, `backend/`, `scripts/`, `SKILL.md`, `install.sh`, `uninstall.sh` or anything in `manifest.json` besides `version`, [`.github/workflows/bump.yml`](../.github/workflows/bump.yml) bumps that trick's patch version and commits it. After a merge into `main` it also merges `main` back into `release/next`. For a minor or major version, run `npm run trick:bump -- com.you.todo minor` in a PR of its own.
2. **Commit `ui/` and `gui/` together.** Pana serves only `gui/`, and Backstage runs no build.
3. **Push a branch and open a PR against `release/next`.** CI runs `npm run check` and `trick:verify` and `trick:test` for every trick.
4. **Backstage installs by branch**:
   - any other branch → **Preview**, as `<id>.beta`
   - `release/next` → **Development**
   - `main` → **Production**, through a release PR from `release/next`

   With autoupdate on, a merge reaches your Pana within about 30 minutes. A branch install only runs `install.sh`: there is no health check and no rollback for your trick ([testing §8](testing.md#8-test-builds-with-backstage)). So after it lands, call `overview` yourself, or open the trick.
5. **Try it from chat.** Ask Pana to do what `SKILL.md` promises ("add buy milk to my todo list"), then open the trick and see the item appear. This is the only test of `SKILL.md`.

## 11. When something goes wrong

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `trick:check`: "no @trick.handler for X" | The manifest has X, `app.py` doesn't | `trick:add` it, or remove it from the manifest |
| `trick:check`: "X is not in manifest.json" | A leftover from the notes sample, or a typo | Delete it, or fix the name |
| The GUI shows old UI on Pana | `gui/` was not rebuilt or committed | `trick:verify`, then commit `gui/` |
| 500 "invalid JSON" | Something printed to stdout | Use `trick.log()` (stderr) |
| 400 on every query call | A query param declared `integer` | Declare `string`, use `trick.param(key, int)` |
| A handler fails only on Pana | `TRICK_APP_SUPPORT` path, or a missing pip package | Use the standard library only; read the server log |
| Pana doesn't use the trick from chat | `SKILL.md` is vague | Say *when* to use each handler, in the person's words |
| The install failed in Backstage | Manifest `id`, `name` or `version` missing, `id` ≠ folder name, or `install.sh` failed | `trick:check`, then run `install.sh` with `trick:preview` |

More: [testing §15](testing.md#15-common-mistakes) and the [pre-install checklist](testing.md#16-pre-install-checklist).

## Commands

| Command | What it does |
| --- | --- |
| `npm run new-trick -- <id> "<Name>" [--description "..."] [--dir .] [--claude-launch]` | Scaffold from the template, then build. |
| `npm run trick:add -- <f> event\|query <name> [--field k:type]… [--returns object\|array] [--no-gui]` | Add a handler to all six files. |
| `npm run trick:add -- <f> component <id>…` | Add design components to `ui/vite.config.ts`. |
| `npm run trick:remove -- <f> event\|query <name>` | Remove a handler from all six files, the inverse of `trick:add`; lists the uses to remove by hand. |
| `npm run trick:check -- <f> [--strict] [--base <ref>]` | Manifest validation, handler names in sync, leftovers; warns when the branch changed `version`. |
| `npm run trick:dev -- <f>` | The GUI on the mock SDK, with hot reload. |
| `npm run trick:test -- <f>` | vitest, then `tests/run.sh`. |
| `npm run trick:build -- <f>` | `svelte-check`, then `ui/` → `gui/`. |
| `npm run trick:preview -- <f>` | The built `gui/` and the real handlers, served under `/tricks/<id>/`. |
| `npm run trick:bump -- <f> [patch\|minor\|major]` | Bump `version` in `manifest.json`. Merges bump patch for you. |
| `npm run trick:bump -- --changed-since <ref>` | Bump every trick that changed since `<ref>`, as `bump.yml` does. |
| `npm run trick:verify -- <f>` | `check --strict`, lint, rebuild, and fail if `gui/` was stale; warns while `gui/` is uncommitted. |

`<f>` is the trick folder: a path, or an id at the repo root.
