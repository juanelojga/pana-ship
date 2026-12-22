---
name: tdd
description: Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
---

<!-- Adapted for Pana tricks from mattpocock/skills `skills/engineering/tdd` @ 1fffdf0 (MIT). See ../CREDITS.md. -->

# Test-Driven Development

TDD is the red → green loop. This skill is the reference that makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Every section applies on every cycle: consult them before and during the loop, not after.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for mocking guidelines.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** Before writing any test, write down the seams under test and confirm them with the user. No test is written at an unconfirmed seam. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

Ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

When deciding how deep the module should be, where the seam belongs or what the interface should expose, use the vocabulary in [codebase-design](../codebase-design/SKILL.md).

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behavior hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behavior: you test the _shape_ of things rather than user-facing behavior, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Red before green.** Write the failing test first, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Refactoring is not part of the loop.** It belongs to the review stage (see the `trick-review` skill), not the red → green implementation cycle.

## Seams in a trick

These are the seams a trick already has. Prefer them; a new seam needs Juan's OK.

| Seam | Test file | Runner | Catches |
| --- | --- | --- | --- |
| One handler, called in-process with `trick.call()` | `tests/backend/test_app.py` | `npm run trick:test -- <id>` | Logic, `Fail` messages, the reply's shape, migrations |
| One handler, run as the host runs it (`scripts/run.sh`, env vars, JSON on stdout) | `tests/backend/test_handlers.py` | same | The handler contract and the manifest wiring |
| The `$state` store and `App.svelte` against the mock SDK | `ui/src/**/*.test.ts` | vitest, through `trick:test` | Loading, empty, error and ready states, refresh |
| The built trick with the real handlers | `npm run trick:preview -- <id>` | a browser at the printed URL | What a person sees in both themes, at 375 px and on desktop |

The mock SDK (`ui/src/dev/mock-sdk.ts`) is the one sanctioned fake: it must give the same replies and the same error strings as `backend/app.py`. See `docs/testing.md` §9–§13.
