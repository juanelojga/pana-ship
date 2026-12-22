---
name: to-spec
description: "Turn the current grilling conversation about a trick into a spec and publish it as a GitHub issue: no interview, just synthesis of what you've already discussed."
disable-model-invocation: true
---

<!-- Adapted for Pana tricks from mattpocock/skills `skills/engineering/to-spec` @ 1fffdf0 (MIT). See ../CREDITS.md. -->

This skill takes the current conversation and the codebase and produces a spec. Do NOT interview the user; just synthesize what you already know.

**Gate.** Resolve the open design questions with [grill-with-docs](../grill-with-docs/SKILL.md) before writing the spec.

The issue tracker is GitHub Issues: follow `docs/agents/issue-tracker.md`. Read `docs/agents/domain.md` for the glossary and ADR rules.

## Process

1. Explore the repo if you haven't already: for a change to an existing trick, its `manifest.json`, `SKILL.md`, `backend/app.py` and `ui/src/`. Use the `GLOSSARY.md` vocabulary throughout the spec, and respect ADRs in the area you're touching.

2. Confirm the testing seams in [tdd](../tdd/SKILL.md). Say which seams this work tests and what each catches, and check with the user. Propose a new seam only when none of the existing ones fits.

3. Write the spec using the template below. Publish it as one GitHub issue titled `Trick: <Name>` (or `<Name>: <change>` for an existing trick), with the labels `trick-spec` and `ready-for-agent`. Print the issue URL.

<spec-template>

## Problem Statement

The problem the person using Pana has, from their perspective.

## Solution

What the trick does for them, from their perspective: what they say to Pana and what they see on the screen.

## User Stories

A LONG, numbered list. Each one in the form:

1. As a Pana user, when I say "<words to Pana>" (or do <action> on the screen), I want <outcome>, so that <benefit>

Cover every event, every query, every screen state (loading, empty, error, ready) and the errors a person can cause.

## Trick Design

- **Id and name**: `com.juanelojga.<thing>`, "<Name>", the one-line description.
- **Data**: each table, its columns and types, and the migration steps (append only).
- **Events**: each name, its fields with types (`string`, `integer`, `number`, `boolean`), what it changes, its reply, and every `Fail` message word for word.
- **Queries**: each name, its params (declared `string`, converted with `trick.param`), its reply shape (`object` or `array`), and whether the GUI calls it (`--no-gui` if only the agent does). `overview` stays as the row-count smoke test.
- **Chat**: for each event and query, when the agent should use it, in the words the person would say. This becomes `SKILL.md`.
- **Screen**: what each state shows, which handlers it calls, and the design components it uses (by id from `docs/components/`).

Do NOT include file paths beyond these names, or code snippets: they go stale.

## Testing Decisions

- What a good test is here: only external behaviour through the seams above, never internals.
- Which seams this spec tests, and what each must prove.
- Prior art: `examples/com.example.svelte-notes` and the template's sample tests.

## Out of Scope

What this spec does not cover.

## Open Platform Questions

Facts about Pana the docs don't cover (the SDK, Backstage, the host, the validator). Each one is resolved with the `ask-pana` skill before the ticket that needs it, never guessed. Write "None" if there are none.

</spec-template>
