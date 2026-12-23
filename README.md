# pana-ship

[Ship](com.juanelojga.ship/README.md) is a Pana trick for on-demand reviews of pull requests targeting `release/next`. Choose a Board project and configure review skills, workflows and models in Settings. Ship uses Pana AI or direct API keys for OpenAI, Anthropic and compatible HTTPS services. Each review requires a Board ticket. Ship stores history in SQLite and reuses unchanged reviews. Workflows can publish a GitHub comment automatically, ask for edits and approval, or keep the review private. Reviews never merge code. Owners can separately confirm a squash merge in Ship. Missing CI prevents Ready.

After setup, run `npm run trick:dev -- com.juanelojga.ship` for an interactive demo with sample data. Run `npm run trick:test -- com.juanelojga.ship` for the offline suite.

This repo also contains the Svelte and Python scaffold for building other Pana tricks and the Pana Design System documentation.

## Setup

```bash
git clone --recurse-submodules git@github.com:juanelojga/pana-ship.git
cd pana-ship
npm install
npx playwright install chromium   # only for npm run shots
```

You need Node 22 or later (`.nvmrc`), Python 3.12 and [uv](https://docs.astral.sh/uv/), which runs Ruff and mypy.

## Quick start

```bash
npm run new-trick -- com.you.todo "Todo" --description "Keeps the user's todo list and shows it."
npm run trick:add -- com.you.todo event todo_added --field text:string
npm run trick:add -- com.you.todo query list_todos
npm run trick:add -- com.you.todo component checkbox list
npm run trick:check -- com.you.todo     # what is left to fill in, and any drift
npm run trick:test -- com.you.todo
npm run trick:dev -- com.you.todo       # the GUI on a mock SDK, hot reload
npm run trick:preview -- com.you.todo   # the built gui/ with the real handlers
npm run trick:verify -- com.you.todo    # before every commit
```

Follow [Build a trick, start to finish](docs/build-a-trick.md) for the full workflow and commands.

## Working with coding assistants

Start with [AGENTS.md](AGENTS.md) for repository rules and the [build-trick skill](.agents/skills/build-trick/SKILL.md) for trick changes. The shared skills live in [`.agents/skills/`](.agents/skills/) and are discoverable by Codex. In assistants without skill discovery, point to the relevant `SKILL.md` directly.

Claude Code imports the same instructions through [CLAUDE.md](CLAUDE.md) and discovers the skills through directory symlinks in `.claude/skills/`. When adding a skill, put its files in `.agents/skills/<name>/` and add a symlink at `.claude/skills/<name>` targeting `../../.agents/skills/<name>`.

## What's here

- **[Build a trick, start to finish](docs/build-a-trick.md)**: the one path from an empty folder to a trick on your Pana, UI and backend. `npm run new-trick` scaffolds it, `npm run trick:add` adds each event, query and design component in every file that names it, and `npm run trick:check` fails when they drift.
- **[docs/](docs/README.md)**: one page per component (56), with light and dark screenshots, files and dependencies, the full spec and the markup of every example. Also [tokens](docs/tokens.md), the 3 [templates](docs/README.md#templates), a **[getting-started guide for building a trick](docs/getting-started.md)**, a **[guide to trick GUIs](docs/frontend.md)** (SDK, refresh, navigation, iframe limits, security), a **[guide to trick backends](docs/backend.md)** (handlers, manifest, languages including Rust) and a **[guide to testing a trick](docs/testing.md)** (validation, handlers, logs, dev loop, Backstage test builds, unit, integration and end-to-end tests), with a tested example in [`examples/`](examples/com.example.notes).
- **[A Svelte 5 + Vite + TypeScript trick template](docs/svelte.md)**: `npm run new-trick -- com.you.mytrick "My trick"` scaffolds a complete trick from [`templates/svelte-trick/`](templates/svelte-trick/); `npm run trick:build` compiles its `ui/` into plain JS in `gui/`, the folder Pana serves. Built example: [`examples/com.example.svelte-notes/`](examples/com.example.svelte-notes/).
- **[com.juanelojga.design-showcase/](com.juanelojga.design-showcase/)**: a GUI-only trick that renders every component live next to its markup, with a Copy button, its spec, all tokens and the templates. Light and dark, phone and desktop.

The source is pinned as a git submodule: [`vendor/pana-design-system`](https://github.com/ultr4nerd/pana-design-system) at **v0.1.0**. The component docs, tokens, screenshots and the showcase are generated from it; CI fails when the docs or the showcase are out of date.

## Branches

- `release/next` is the development branch and the default branch: open every pull request against it.
- `main` is production. It changes only through a release pull request from `release/next` to `main`, when a round of development is done.

## Regenerate

```bash
npm run all
```

This runs three steps:

| Script | What it does |
| --- | --- |
| `npm run shots` | Renders every gallery page in light and dark with Playwright. Writes `docs/screenshots/` and `data/catalog.json` (each example's markup, plus every token's computed value). Pass ids to redo only some screenshots: `npm run shots -- button dialog`. |
| `npm run docs` | Writes `docs/components/`, `docs/templates/`, `docs/tokens.md` and `docs/README.md`. Every other `docs/*.md` is written by hand. |
| `npm run trick` | Copies the design system into the trick's `gui/design/`, because Backstage does not follow submodules, and writes `gui/catalog.json`. |

## Update to a new design system version

```bash
git -C vendor/pana-design-system fetch --tags
git -C vendor/pana-design-system checkout vX.Y.Z
npm run all
```

Commit the result in a PR against `release/next`. The merge bumps `version` in `com.juanelojga.design-showcase/manifest.json` for you.

## Preview the trick locally

```bash
python3 -m http.server 8765 --directory com.juanelojga.design-showcase/gui
```

Open http://localhost:8765/?theme=dark.
