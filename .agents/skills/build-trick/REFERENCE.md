# Building a trick: the technical reference

The steps of building a trick, by part. The flow in [SKILL.md](SKILL.md) decides **when** each runs; `implement` follows the section a ticket needs. The human guide is [docs/build-a-trick.md](../../../docs/build-a-trick.md).

## Scaffold

```bash
npm run new-trick -- <id> "<Name>" --description "<one line: what it does for the person>"
```

- The folder goes at the repo root. Never pass `--dir` outside the repo: module resolution needs this repo's `node_modules`.

## Handlers and components

1. Run once per event and per query:
   ```bash
   npm run trick:add -- <id> event <name> --field key:type [--field ...]
   npm run trick:add -- <id> query <name> [--field key:type] [--returns object|array] [--no-gui]
   ```
   Use `--no-gui` for handlers that only the agent calls.
2. Add the design components the screen uses:
   ```bash
   npm run trick:add -- <id> component <id> [<id> ...]
   ```
3. Remove the notes sample from the six files:
   ```bash
   npm run trick:remove -- <id> event note_added
   npm run trick:remove -- <id> event note_removed
   npm run trick:remove -- <id> query list_notes
   ```
   Then remove by hand everything each run lists under **Remove by hand**: `ui/src/lib/notes.svelte.ts` and its test, the notes markup in `App.svelte`, `api.test.ts`, `tests/backend/test_app.py`, and any import Ruff reports as unused.
4. Point `overview` at the new table.
5. Run `npm run trick:check -- <id>` until the only messages left are `TODO(trick:add)` warnings.

## Backend

Edit `backend/app.py` only. Never edit `pana_trick.py`.

- **Migrations**: append to `MIGRATIONS`. Never edit a step that shipped.
- **Reading fields**: `trick.payload(key, type)` for events, `trick.param(key, type)` for queries.
- **Storage and errors**: write with `with trick.db() as conn:` using `?` placeholders. Raise `Fail("<words the person understands>")` for bad input.
- **Reply**: return a dict, or `None`.

Tests:

- **Unit tests** go in `tests/backend/test_app.py` and use `trick.call()`.
- **Integration stubs** in `tests/backend/test_handlers.py`: replace each `TODO(trick:add)` with real values and exact assertions.
- **Coverage**: the happy path, every `Fail`, and the reply's shape.

## GUI

Work in `ui/src/`. Never touch `gui/`.

- **API types**: in `api.ts`, replace each `XxxReply` stub type with the real fields, and unwrap the reply the way `listNotes` does.
- **State**: a `$state` class modelled on the sample store. It refreshes on `mano-trick-data-changed`, on visibility, and every 10 s while visible.
- **States**: design loading (Skeleton), empty (an EmptyState that says what to ask Pana), error (a Banner with Try again) and ready.
- **Markup**: copy it from `docs/components/<id>.md`.
- **Component JS**: for components whose JS binds to an element, use `use:pana={['PanaX', ...]}` and declare the global in `ui/src/pana.d.ts`.
- **Data**: render it as text, never with `{@html}`.
- **Tests**: update `App.test.ts` and the store test for the new screen. vitest runs them.

## Mock and SKILL.md

- **Mock** (`ui/src/dev/mock-sdk.ts`): give each handler the same behaviour and the same error strings as `app.py`. Replace the seed data with realistic data. Update `mock.add` to call the main "add" event.
- **`SKILL.md`**: one line per event and query, giving the fields, the reply and **when to use it**, in the words the person would say. Add one line on what the screen shows. Make the frontmatter `description` specific.

## Verify

Run these, and fix anything that fails before moving on:

```bash
npm run format
npm run trick:test -- <id>
npm run trick:check -- <id> --strict
npm run trick:verify -- <id>
```

Then preview the built trick with the real handlers:

1. Run `npm run trick:preview -- <id>` and open the URL it prints in a browser.
2. Add data the way the agent would:
   ```bash
   curl -X POST -d '{...}' http://127.0.0.1:<port>/tricks/<id>/_api/events/<event>
   ```
3. Reload, then check the page at `?theme=light` and `?theme=dark`, at a width of 375 px and on desktop.
4. Take a screenshot as proof.

## Ship

1. Create a branch from `release/next` (never commit to `main` or `release/next` directly).
2. Commit `ui/` and `gui/` together on that branch (`implement` does this). Push and open the PR only when Juan asks. Leave `version` in `manifest.json` alone: `.github/workflows/bump.yml` bumps it when the PR merges into `release/next`, and again on release to `main`.
3. Open the PR against `release/next`, with the body the `pr` skill shapes.
4. Tell Juan:
   - Backstage installs the branch on the Preview channel as `<id>.beta`.
   - After he merges, Development picks it up.
   - Once it is installed, he can ask Pana to use the trick from chat. With his OK, the `ask-pana` skill can do this. This is the only test of `SKILL.md`.

## Rules

- Never hand-edit handler names across files: use `trick:add`, then `trick:check`.
- Never skip `--strict`: a leftover `TODO(trick:add)` means something unfinished would ship.
- When a platform fact is missing (the SDK, Backstage, validator limits), use the `ask-pana` skill. Never invent one.
