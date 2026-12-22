---
name: implement
description: "Implement a trick ticket, a trick spec, or the trick just designed in this conversation: test-first at the agreed seams, checked with trick:check/test/verify, committed, then reviewed with trick-review."
disable-model-invocation: true
---

<!-- Adapted for Pana tricks from mattpocock/skills `skills/engineering/implement` @ 1fffdf0 (MIT). See ../CREDITS.md. -->

Implement the work described by the ticket, the spec, or this conversation.

**Gate.** If the user passes a ticket or spec reference, fetch it and its parent spec with `gh issue view` (see `docs/agents/issue-tracker.md`) and state its title before starting. Ask if the reference is ambiguous. Without a reference, resolve the open design questions with [grill-with-docs](../grill-with-docs/SKILL.md) before implementing.

1. **Branch.** Work on a feature branch from `release/next` (`trick/<thing>` or `trick/<thing>-<handler>`). Never commit to `release/next` or `main`.
2. **Procedure.** Follow the matching sections of [build-trick/REFERENCE.md](../build-trick/REFERENCE.md): scaffold, handlers and components, backend, GUI, mock and `SKILL.md`. Its rules are not optional.
3. **Test first.** Follow [tdd](../tdd/SKILL.md) and work one red-green slice at a time at the seams agreed in the spec.
4. **Check as you go.** Run `npm run trick:check -- <id>` after every `trick:add`, and single test files often. At the end run, and fix until they pass:
   ```bash
   npm run format
   npm run trick:test -- <id>
   npm run trick:check -- <id> --strict
   npm run trick:verify -- <id>
   ```
   For a ticket that changes the screen, also preview it as REFERENCE.md §Verify says, with a screenshot.
5. **Commit** to the feature branch, `ui/` and `gui/` together. Leave `version` in `manifest.json` alone. Reference the ticket (`Refs #<n>`) in the message.
6. **Review.** Follow [trick-review](../trick-review/SKILL.md) with `release/next` as the fixed point. Fix what it finds and commit the fixes on top.
7. **Hand back.** Say what is done against each acceptance criterion and what is not. When the ticket (or the last ticket) is done, the next step is a PR: the `pr` skill shapes its body.
