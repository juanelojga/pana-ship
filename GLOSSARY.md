# Pana tricks

The words used to build **Tricks** for **Pana** in this repo. Seeded from the repo's docs; `domain-modeling` adds terms as grilling sessions resolve them.

## Language

### The platform

**Pana**:
The personal AI agent a **Trick** runs inside. It talks with the person in chat and shows a **Trick**'s **GUI** next to it.
_Avoid_: the bot, the assistant

**Trick**:
An app inside **Pana**: a folder holding a **Manifest**, a **Trick SKILL.md**, **Handlers** and a **GUI**.
_Avoid_: plugin, extension, app (on its own)

**Backstage**:
The service that installs **Tricks** from this repo onto a **Pana**, one **Channel** per branch.

**Channel**:
Which build of a **Trick** a **Pana** runs: Production (from `main`), Development (from `release/next`) or Preview (any other branch, installed as `<id>.beta`).

### Inside a trick

**Manifest**:
The `manifest.json` of a **Trick**, and the source of truth for its **Handlers**.

**Handler**:
A named entry point of a **Trick** that the agent and the **GUI** both call. Every **Handler** is an **Event** or a **Query**.

**Event**:
A **Handler** that changes data, with typed fields. After every **Event**, **Pana** tells the **GUI** that data changed.
_Avoid_: action, command, mutation

**Query**:
A **Handler** that reads data, with params that arrive as strings.
_Avoid_: getter, fetch

**Overview**:
The cheap row-count **Query** every **Trick** keeps, used as a smoke test.

**Trick SKILL.md**:
The instructions that tell **Pana** what each **Handler** does and when to use it, in the words a person would say.

**GUI**:
The screen **Pana** shows for a **Trick**, built from the Svelte source in `ui/` into `gui/`.
_Avoid_: frontend, UI (for the built screen)

**Mock SDK**:
The fake **Pana** the **GUI** runs on in development. It gives the same replies and errors as the real **Handlers**.

**Pana Design System**:
The components, tokens and templates every **GUI** is built from.

### The flow

**Spec**:
The GitHub issue that describes one **Trick**, or one change to it, after a grilling session.

**Ticket**:
One vertical slice of a **Spec**: a GitHub sub-issue that usually delivers one **Handler** end to end.

### Ship

**Board ticket**:
The work item in Board that describes what a pull request should deliver. Its acceptance criteria guide the **Review**.

**Review**:
Ship's assessment of the code, Markdown and text changes in one selected pull request revision against code conventions and its **Board ticket**. A new commit needs a fresh assessment. Each request covers one pull request, even when an **Automatic fix** triggers another review of that same pull request.

**Automatic fix**:
A change with a regression test that Ship prepares for findings in reviewed code. Confirming a **Review** authorizes Ship to push one validated change to the selected pull request’s eligible source branch and review the new revision. A configured verifier must pass before the push.

**Verified fix**:
An **Automatic fix** whose regression test failed before the change and passed afterward along with the project’s required tests. Without a verifier, the fix is untested at push time.

**Squash and merge**:
The owner's decision to combine one pull request’s changes into a single commit on the target branch and close the pull request. A **Review** never makes this decision.

**Partial review**:
A **Review** with an incomplete GitHub file list or at least one unassessed change in code, Markdown or text. Findings in reviewed code can trigger an **Automatic fix**, but the pull request still needs manual inspection and cannot be marked ready on that assessment.
