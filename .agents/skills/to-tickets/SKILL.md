---
name: to-tickets
description: Break a trick spec, or the current grilling conversation, into tracer-bullet tickets, each declaring its blocking edges, published as GitHub sub-issues of the spec with native blocking links.
disable-model-invocation: true
---

<!-- Adapted for Pana tricks from mattpocock/skills `skills/engineering/to-tickets` @ 1fffdf0 (MIT). See ../CREDITS.md. -->

# To Tickets

Break a spec into **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it.

**Gate.** Use the referenced spec issue or resolve the open design questions with [grill-with-docs](../grill-with-docs/SKILL.md) before drafting tickets.

The issue tracker is GitHub Issues: follow `docs/agents/issue-tracker.md`.

## Process

### 1. Gather context

Work from the conversation. If the user passes a spec reference (an issue number or URL), fetch its full body and comments.

### 2. Explore the codebase (optional)

If you haven't yet, read the trick (or the template, for a new one). Use the `GLOSSARY.md` vocabulary in titles and bodies, and respect ADRs. Look for prefactoring that makes the work easier: "make the change easy, then make the easy change".

### 3. Draft vertical slices

In a trick a vertical slice is **one handler, end to end**. The slicing is fixed:

1. **Scaffold** (always first, no blockers): the trick exists, the notes sample is gone, `overview` counts rows of the real table, and `trick:check` is clean apart from `TODO(trick:add)` warnings. For a change to an existing trick, skip it.
2. **One ticket per event or query**, blocked by the scaffold and by any handler whose data it reads. Each one goes through every layer: `trick:add`, the migration and code in `backend/app.py`, its backend tests, the mock, `api.ts`, the screen state that shows it (if it has a GUI), and its line in `SKILL.md`. A finished ticket passes `trick:test` and `trick:check --strict` on its own.
3. **Preview** (last, blocked by every handler ticket): check the built trick with `npm run trick:preview -- <id>` at `?theme=light` and `?theme=dark`, at 375 px and on desktop. Check the empty and error states and capture a screenshot.

Each ticket must fit in one fresh context window. Any open platform question from the spec becomes a blocker on the ticket that needs it: resolve it with `ask-pana` first.

### 4. Quiz the user

Show the breakdown as a numbered list. For each ticket:

- **Title**: short, in glossary words (`list_todos query`, not "add list feature")
- **Blocked by**: the tickets that gate it
- **What it delivers**: what a person can now say to Pana or see on the screen

Ask whether the granularity feels right, whether the blocking edges are right, and whether any tickets should merge or split. Iterate until the user approves.

### 5. Publish

Publish one GitHub issue per ticket, blockers first, so each blocking edge can name a real issue:

- Make each a sub-issue of the spec (`gh issue create --parent <spec>`).
- Add blocking edges natively (`--blocked-by <n>,<n>`).
- Label each `ready-for-agent`.
- Do NOT close or edit the spec issue.

List the issue URLs in order of readiness. Start each ticket in a fresh session using [implement](../implement/SKILL.md) and the issue number.

<issue-template>

## Parent

<spec title> #<spec number>

## What to build

The end-to-end behaviour this ticket makes work, from the person's side: what they say to Pana, what the agent gets back, what the screen shows.

## Acceptance criteria

- [ ] Criterion 1 (exact reply shape or `Fail` message where it matters)
- [ ] `npm run trick:test -- <id>` and `npm run trick:check -- <id> --strict` pass

</issue-template>

Avoid file paths and code snippets in tickets: they go stale fast. Handler names, field names and types, and `Fail` messages from the spec are decisions, not code: keep them.
