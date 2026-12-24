# pana-ship

Docs and tooling for building **Pana tricks**: apps that run inside Pana, the personal AI agent. Each trick is a folder holding:

- `manifest.json`
- `SKILL.md`, the agent's instructions
- handlers (`scripts/run.sh` → `backend/app.py`)
- a GUI in `gui/`, which Pana serves

This repo also documents the **Pana Design System**, vendored as the `vendor/pana-design-system` submodule.

## Building a trick

For a new trick or a change to an existing trick, follow the [build-trick skill](.agents/skills/build-trick/SKILL.md). It starts by agreeing on the design and routes through implementation, verification and review. [The contributor guide](docs/build-a-trick.md) documents the same flow and its terminal commands.

```bash
npm run new-trick -- com.you.todo "Todo" --description "..."        # scaffold at the repo root
npm run trick:add -- com.you.todo event todo_added --field text:string
npm run trick:add -- com.you.todo query list_todos
npm run trick:add -- com.you.todo component checkbox list
npm run trick:remove -- com.you.todo event note_added   # the inverse; lists what to remove by hand
npm run trick:check -- com.you.todo     # lists every TODO(trick:add) and any drift
npm run trick:test -- com.you.todo
npm run trick:verify -- com.you.todo    # before every commit
```

## Rules

- **Apply the [UI and UX standards](docs/ui-ux-standards.md) to every new or changed trick interface.** Use them during design, implementation and review. Run the [review checklist](docs/ui-ux-standards.md#review-checklist) on affected flows. Block approval for MUST violations, require a reason for SHOULD exceptions and keep CONSIDER suggestions optional.
- **`manifest.json` is the source of truth for handlers.** Add events and queries with `npm run trick:add` and remove them with `npm run trick:remove`, never by hand. Each handler appears in six files: manifest, `backend/app.py`, `ui/src/lib/api.ts`, `ui/src/dev/mock-sdk.ts`, `SKILL.md` and `tests/backend/test_handlers.py`.
- **Keep the `pana:<marker>` comments.** `trick:add` inserts code above them.
- **Never edit `gui/`, including `gui/design/`.** It is build output: edit `ui/`, run `npm run trick:build`, and commit `ui/` and `gui/` together. Backstage runs no build.
- **Never edit `backend/pana_trick.py` inside a trick.** Edit the template's copy, then run `npm run trick:sync-py`.
- **Backends use only the Python 3.12 standard library.** Nothing installs pip packages on the Pana host.
- **Use SQL placeholders (`?`), never f-strings.** Raise `Fail("...")` for business errors. Nothing but the one JSON reply goes to stdout.
- **Render data as text in Svelte, never with `{@html}`.** Copy design-system markup from `docs/components/<id>.md` and keep every `role`, `aria-*` and `data-*` attribute.
- **Query params arrive as strings.** Declare them `string` in the manifest and convert them with `trick.param(key, int)`.
- **Some docs are generated: never edit them by hand.** `docs/README.md`, `docs/components/`, `docs/templates/` and `docs/tokens.md` come from `scripts/generate-docs.mjs` (run `npm run docs`). All the other `docs/*.md` files are written by hand.
- **Branches.** Open every PR against `release/next`. `main` changes only through a release PR from `release/next`. Backstage installs `main` on Production, `release/next` on Development and any other branch on Preview.
- **PRs never touch a trick's `version`.** `.github/workflows/bump.yml` bumps the patch version of every trick a merge into `release/next` or `main` changed, then merges `main` back into `release/next`.
- **Missing platform facts.** When the docs don't cover the SDK, Backstage, the host or the validator, follow [ask-pana](.agents/skills/ask-pana/SKILL.md) to verify the facts.

## Agent skills

### Issue tracker

Specs and tickets are GitHub issues on this repo, labelled `trick-spec` and `ready-for-agent`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the root and ADRs in `docs/adr/`. See `docs/agents/domain.md`.

## Checks

```bash
npm run format    # Prettier, plus Ruff format and fix
npm run check     # what CI runs for style: Prettier, ESLint, pana_trick sync, Ruff, mypy --strict
```

CI (`.github/workflows/check.yml`) runs these checks:

- `npm run check`
- a scaffold of the template, run through `trick:add`, `check`, `test` and `build`
- `trick:verify` and `trick:test` on every Svelte trick
- `tests/run.sh` on every plain-JS trick
