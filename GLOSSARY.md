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

**Review skill**:
Shared instructions for assessing changes or validating findings. A skill specifies whether the model sees the Board ticket content.

**Review workflow**:
An ordered sequence of steps that use **Review skills**. Each step runs on each chunk or once on the entire review. The owner can choose a workflow for one review, assign one to a project or use the global default.

**Review provider**:
The service Ship asks to run a step. This can be Pana AI or a direct connection to an OpenAI-compatible or Anthropic-compatible service.

**Review**:
Ship's assessment of the code, Markdown and text changes in one selected pull request revision against code conventions and its **Board ticket**. Its **Review workflow** determines whether Ship posts the findings and **Verdict**, asks the owner to approve a draft or keeps the report private. Repeat requests with unchanged inputs reuse the review unless the owner explicitly retries it.

**Verdict**:
Ship’s conclusion for a reviewed revision. A complete **Review** earns **PASS** if no active finding meets the saved blocking threshold and the saved CI policy is satisfied. By default, Medium and higher findings and reported CI failures block PASS. All other outcomes are **NOT PASS**.

**Run**:
One attempt to produce a **Review**, from start to finish. It ends with its own review, a reused one or none, so a failed run never stands for an earlier **Review**.

**Partial review**:
A **Review** with an incomplete GitHub file list or at least one unassessed change in code, Markdown or text. It cannot receive a PASS. The owner can retry the review or inspect the remaining changes manually.

**Paco fix request**:
A Slack message asking Paco to address active findings at or above the blocking threshold of a **Review** on the same pull request branch. For Area-CDMX with an ARE ticket, the owner can authorize the fixed message to @Paco in #internal-squad-are with a standing rule and an **Ask Paco** click. Chat requests and other destinations require confirmation in **Pana**.

**Paco conflict request**:
A separate Slack message asking Paco to resolve merge conflicts with `release/next` on the same pull request branch. It requires the owner's confirmation in **Pana**, even when a standing rule allows a **Paco fix request**. It needs no **Review**.

**Squash merge**:
An owner-confirmed action that combines an open pull request’s changes into a single commit on `release/next` and closes the pull request. A **Review** never starts a squash merge.
