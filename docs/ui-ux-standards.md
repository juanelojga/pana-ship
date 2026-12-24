# UI and UX standards for Pana tricks

Use this handbook when designing, building or reviewing a new or changed interface in any Pana trick. Apply it to the user journey affected by the change, including exits, retries and the return to the previous screen. Unrelated existing screens can stay as they are.

**One modal at a time.** If someone editing a form needs to confirm an action, keep the form on the page or close it before asking. Preserve the draft so Cancel returns them to their work. [Choose a surface](#overlays) · [Run the review checklist](#review-checklist)

## How to use the rules

| Level | Decision during review |
| --- | --- |
| **MUST** | Fix a violation before approval. Cite the rule and the failing interaction. |
| **SHOULD** | Follow the default or record why an alternative fits this task and how it protects the user. Resolve missing justifications before approval. |
| **CONSIDER** | Use when it helps this audience. Optional suggestions never block approval. |

The labels and rule IDs below apply to human and agent reviews. Examples illustrate the rules. Use the [frontend guide](frontend.md) for Pana contracts, the [component catalog](README.md) for markup and behavior, and [tokens](tokens.md) for visual values. The handbook adds rules for combining those parts. A component example alone cannot waive a Pana requirement.

| When working on… | Start here |
| --- | --- |
| A new screen | [Task design](#task-design) · [Layout](#layout) · [Pana integration](#pana-integration) |
| A change of context | [Navigation](#navigation) · [Overlays](#overlays) · [Forms](#forms) |
| A decision or response | [Actions](#actions) · [Feedback](#feedback) · [Writing](#writing) |
| A collection or a slow view | [Data presentation](#data-presentation) · [Performance](#performance) |
| Any interaction | [Accessibility](#accessibility) · [Responsive design](#responsive-design) · [Review checklist](#review-checklist) |

## Task design

People should be able to see what they are acting on and predict the result before committing.

- **TASK-1 · MUST** Identify the object, current state and next action. Keep the target and consequences visible at the point of decision, including when the person arrives from chat.
- **TASK-2 · SHOULD** Give each decision one primary action. Put infrequent options behind a clearly named control. Keep information that changes consent or cost visible.

**Example.** A row of equally prominent **Run**, **Configure**, **Retry** and **Delete** buttons makes people reconstruct the workflow. For a failed run, show its name and failure, lead with **Retry review**, and group management actions separately.

**Check.** Start halfway through the flow. Can a reviewer name the affected item and predict the next click without reading earlier screens?

## Layout

Visual hierarchy should survive a theme change and fit beside chat.

- **LAYOUT-1 · MUST** Use the [Pana components](frontend.md#10-using-the-design-system) and tokens for type, color, spacing, radius, shadows and motion. Preserve documented semantics, modifiers and interaction hooks. Use layout CSS and supported custom properties. Leave generated assets alone.
- **LAYOUT-2 · SHOULD** Align labels and controls on a common grid. Group related fields with tighter spacing inside groups than between sections. Use the [standard column](frontend.md#9-theme-layout-and-screen-sizes) for lists, settings and detail views. Boards and editors can use the available width.

**Example.** Replace a card inside a card for every setting with one **Notifications** heading and aligned rows. Use a text style for secondary details that still meets contrast requirements.

**Check.** Switch themes while the screen is open. Headings, groups, selection, focus and errors should remain distinguishable without a reload.

## Pana integration

People can move between the conversation and the screen during the same task.

- **PANA-1 · MUST** Let Pana own its title, Back, close, share, refresh and chat composer. Keep local controls specific to the task. A dialog's Cancel button still belongs in the dialog.
- **PANA-2 · MUST** Route durable changes through the same events the agent uses. Keep those operations available in chat. Refresh visible data after a change from chat and on return to the trick. Preserve local view state and unfinished edits.
- **PANA-3 · MUST** Keep secrets out of summaries, URLs, history state, screenshots and error messages. Use a password field for entry and show only connection status after saving. Follow [Pana privacy rules](frontend.md#13-security-and-privacy).

**Example.** For an empty notes list, show “Ask Pana to save your first note” with a sample request. A second composer inside the trick duplicates chat and can hide the last row.

**Check.** Change an item from chat and return. The screen reflects the change without a manual reload or lost draft. Use a Pana preview for host behavior the [local mock](frontend.md#16-local-development-with-a-mock-sdk) cannot exercise.

## Navigation

A person returning from an item should recognize where they left off.

- **NAV-1 · MUST** Give distinct destinations their own [history entries](frontend.md#6-navigation-and-back). Save view state before navigation. Restore filters, sort, page, scroll and focus on Back. Keep transient menus, sheets and dialogs out of history. Let the SDK handle host Back.
- **NAV-2 · MUST** Focus a meaningful heading on arrival. Return focus to the actual opener or, if it disappeared, the next logical item or list heading. Handle missing [deep link](frontend.md#7-deep-links) targets with a brief explanation and a usable fallback.

**Example.** From page three of filtered pull requests, open a PR, then use Back. Return to its row on page three. Jumping to the top of an unfiltered list forces the person to repeat the search.

**Check.** Try two different entry points to the same settings view. Go back from each, then repeat after removing the originating row in a test fixture.

## Overlays

**OVERLAY-1 · MUST** A trick may have **at most one active modal**. This keeps the current task and the effect of Cancel clear. A blocking sheet, drawer, command palette or custom overlay counts even if it uses a different component. Never open a second modal above it. A menu or picker inside a dialog is fine only when it belongs to the current task and creates no second modal or independent focus trap.

**OVERLAY-2 · MUST** Use [AlertDialog](components/alertdialog.md) for one consequential decision. Keep configuration fields, selectors and secondary tasks out of it. For a short form use [Dialog](components/dialog.md) with `data-purpose="form"`. Give longer tasks a page when they need navigation or multiple decisions.

**OVERLAY-3 · MUST** Name the dialog, move focus inside it and keep the background inert. Cycle Tab and Shift+Tab inside it. Start a destructive confirmation on the safe action. Escape cancels the current dialog after any open picker closes. Return focus to the opener or the next logical control. A backdrop click must never confirm or discard a draft. See [dialog keyboard behavior](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

**OVERLAY-4 · SHOULD** Choose the simplest surface that lets the person finish without losing context.

| What the person needs | Preferred surface | Avoid |
| --- | --- | --- |
| Correct one value while comparing nearby data | Inline edit | Opening a modal for each field |
| Inspect a short explanation or choose an action | [Popover](components/popover.md) or [Dropdown](components/dropdown.md) | Blocking the whole page for details |
| Adjust a few filters on a phone | [BottomSheet](components/bottomsheet.md) | Opening another sheet to choose a value |
| Edit a short, self-contained form | Dialog with visible Cancel and Save | A confirmation filled with form controls |
| Configure, compare, then review | Page with grouped steps | A chain of dialogs |
| Authorize a specific outward action | One AlertDialog with the target and consequence | Generic “Continue?” over an editor |

### Configuring a connection in Ship

Ship’s [connection editor](../com.juanelojga.ship/ui/src/lib/Connections.svelte) illustrates the page plus confirmation pattern. The fields stay in the page while a single prompt explains what will be sent. Use this interaction as a model when designing similar flows.

| Step | Avoid | Preferred behavior |
| --- | --- | --- |
| Edit | Open a settings modal, then a connection modal. | Edit connection details on the settings page. |
| Verify | Stack a third prompt over both forms. | Open one confirmation naming the endpoint and data sent. |
| Cancel | Reset the fields or return to the list. | Send nothing. Return focus to **Verify and save** with the draft intact. |
| Confirm | Leave the prompt active behind a progress dialog. | Close the prompt. Show progress in the initiating control, then a result beside the form. |

If a short editor already occupies a dialog, keep the draft in its parent view. Close the editor fully before opening the confirmation. On cancellation, close the confirmation before restoring the editor, draft and focus. For frequent transitions, move editing onto the page.

**Check.** Exercise every button that opens another surface at phone and desktop widths. Watch the transition, count active modals and check the focus order. Cancel with Escape and the safe button separately. Neither path may trigger the pending action or strand focus.

## Forms

Failed validation or a detour to another screen should cost only the correction.

- **FORM-1 · MUST** Give every field a persistent, associated label. Explain required formats before entry. Identify invalid fields in text, associate each error with its control and direct focus to the first error or a linked error summary on failed submit.
- **FORM-2 · MUST** Retain valid entries through validation, network errors, refreshes and cancelled confirmations. On section changes, close, Escape and host Back, preserve recoverable drafts or obtain an explicit discard decision before losing work. Use in-memory state for sensitive input and clear it on discard or completion. Never store credentials to recover a draft.
- **FORM-3 · SHOULD** Group fields in the order people answer them. Preselect safe, reversible defaults. Explain why an unavailable action is disabled near the action.

**Example.** Replace a disappearing “Invalid input” toast with “Enter a port from 1 to 65535” below **Port**. Leave the endpoint and model unchanged.

**Check.** Enter two values, invalidate one, fix it and simulate a failed save. Try switching sections and returning with Back. Check that intentional discard actually clears the draft.

## Actions

Button labels and placement help people avoid accidental changes.

- **ACTION-1 · MUST** Before any outward, destructive or automated action, obtain explicit approval for that exact action. Name the item, destination, scope and material consequence, including data sent or costs where relevant. Use a single confirmation for the screen action. If the target or payload changes, request fresh approval. Cancel and dismissal send nothing.
- **ACTION-2 · MUST** Guard against double activation while work is pending. Use separate controls for opening an item and acting on it. Keep interactive controls out of other buttons and links.
- **ACTION-3 · SHOULD** Put the primary action near its inputs. Keep destructive actions visually distinct and separate from frequent actions.
- **ACTION-4 · CONSIDER** Offer Undo for local, reversible changes such as reordering a list. Retain all required approvals.

**Example.** Replace “Are you sure?” and **OK** with “Delete ‘Weekly review’? Scheduled runs will stop.” Offer **Cancel** and **Delete routine**.

**Check.** Use a mock event recorder. Cancel once, reopen the prompt, then confirm twice quickly. Expect zero requests on cancel and one on confirmation. Change the selected item before confirming and check that stale approval cannot apply.

## Feedback

**STATE-1 · MUST** Distinguish the following states whenever the flow can enter them. Keep recovery available until the problem is resolved.

| State | Show | Avoid |
| --- | --- | --- |
| First load | A labeled busy region and [Skeleton](components/skeleton.md) shaped like the content | A flash of “No items” |
| Empty collection | [EmptyState](components/emptystate.md) and an example request for Pana | A blank panel |
| No matches | The active filters and **Clear filters** | Telling people to create another item |
| Initial load failed | Plain explanation and **Try again** | An endless spinner |
| Refresh failed | Last good results and a [Banner](components/banner.md) with retry | Clearing useful results |
| Saving or running | Progress on the initiating control, with determinate progress only when known | A blocking progress dialog |
| Success | The changed result or a brief [Toast](components/toast.md) if the result is offscreen | A confirmation of a confirmation |
| Action failed | The draft, a local explanation and a safe next step | A vanishing toast as the only recovery path |

**STATE-2 · MUST** If completion is uncertain, check the result before offering to repeat an outward action. Roll back failed optimistic changes and explain what changed.

**Example.** If yesterday’s reviews are still visible and refresh fails, keep the list and show “Couldn’t refresh reviews. Showing yesterday’s results.” Offer **Try again** beside the message.

**Check.** Simulate slow, empty, filtered, failed and successful responses. Fail an initial load and a later refresh separately. Verify a retry recovers without duplicating work.

## Data presentation

Readers need to identify the right record and understand which items a bulk action affects.

- **DATA-1 · SHOULD** Choose a [List](components/list.md) for scanning items and a [Table](components/table.md) for comparing fields across records. Keep identifying details visible on small screens. Use [Pagination](components/pagination.md) or incremental loading for large collections.
- **DATA-2 · MUST** Make active sorting, filters and selection scope visible and accessible. Label table headers and expose the sorted column and direction. When the query changes, reset invalid page positions and clear or explicitly reconcile selections.

**Example.** “Delete 8 selected on this page” and “Select all 240 matching results” describe different scopes. A lone “Select all” leaves the consequence unclear.

**Check.** Filter from the last page, change sort, select rows and change the query again. Ensure the count, preview and eventual action refer to the same records.

## Accessibility

A person should be able to finish without a mouse, color perception or motion cues.

- **A11Y-1 · MUST** Use native controls, logical reading and focus order, and a visible, unobscured focus indicator. Give icon buttons accessible names and meaningful images text alternatives. Hide decorative icons from assistive technology. Provide a keyboard alternative to dragging.
- **A11Y-2 · MUST** Communicate state with text or symbols as well as color. Label busy regions and set `aria-busy` during updates. Announce routine results politely and urgent errors with `role="alert"`. Avoid repeating announcements on each poll.
- **A11Y-3 · MUST** Check [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) in both themes. Meet 4.5:1 for normal text and 3:1 for large text. Required [control and graphic cues](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) need 3:1 against adjacent colors. Follow the linked criteria for definitions and exceptions.
- **A11Y-4 · MUST** Respect reduced motion. Keep essential information available when motion is disabled.

**Example.** A red dot alone leaves the status ambiguous. Pair it with **Review failed** and give the row's retry button a specific name such as “Retry review for PR 42”.

**Check.** Use Tab, Shift+Tab, Enter, Space and Escape. Inspect names and states in the accessibility tree, listen to error and completion announcements with a screen reader, measure contrast and repeat with reduced motion.

## Responsive design

Pana can change the trick's width while someone is working. Keep the current task usable throughout.

- **SIZE-1 · MUST** Reflow ordinary content down to [320 CSS pixels](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) without losing actions or forcing horizontal page scrolling. Confine necessary two-dimensional scrolling to the table, canvas or similar region. Keep the last control clear of the composer and reachable with the keyboard open.
- **SIZE-2 · MUST** Meet the [pointer target minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) of 24 × 24 CSS pixels or a documented exception such as sufficient spacing. Provide a visible or discoverable tap alternative to hover and swipe.
- **SIZE-3 · SHOULD** Use generous touch areas for repeated actions. Let action groups wrap or stack before labels collide.

**Example.** Let a long repository name wrap and move secondary actions into a labeled menu. Shrinking the text to squeeze six icons into one row makes mistakes more likely.

**Check.** Resize an open form across 320 and 375 CSS pixels and narrow, medium and wide desktop panels. Try long labels, zoom and a phone keyboard. Confirm that the draft survives and Save remains reachable.

## Writing

Write for the decision the person must make. Use familiar words consistently across the screen and chat.

- **COPY-1 · MUST** Label actions with their outcome. State what failed and how to recover when recovery is possible. Keep internal errors and credentials out of user messages.
- **COPY-2 · SHOULD** Use short sentences, consistent names and locale-aware dates and numbers. Include time zones when scheduling could be ambiguous. Follow [Pana language conventions](frontend.md#14-accessibility-copy-and-languages).

**Example.** Replace “Handler failed (500)” with “Couldn’t load reviews. Try again.” When a save is uncertain, say “Checking whether your changes were saved” only while that check is running.

**Check.** Read the title, action and error together. Make sure the same item has the same name throughout and the suggested next step is available.

## Performance

A background refresh should never interrupt the foreground task.

- **PERF-1 · MUST** Avoid overlapping refreshes and stale results overwriting newer ones. Skip unchanged renders. Pause polling and nonessential animation when hidden. Resume with fresh data when visible. Preserve focus, scroll and drafts across updates.
- **PERF-2 · SHOULD** Reserve space for media and loading placeholders. Request only the records needed for the current view. Follow the [data refresh pattern](frontend.md#4-data-flow-and-freshness) for work that outlasts a request.
- **PERF-3 · CONSIDER** Defer expensive detail panels until opened if the primary view can work independently.

**Example.** Updating one run's status in place lets someone keep typing in a filter. Rebuilding the entire list on every poll can drop focus and move the selected row.

**Check.** Throttle a response, change filters twice and switch away. Return and verify the latest results win, the draft survives and polling resumes only once.

## Review checklist

Use this list for the affected journey. Check the relevant rules above even when an example differs from your trick. Use [test fixtures](testing.md) and mock outgoing requests when an action would send data or destroy work.

- [ ] **Task and layout.** Identify the target, next action and consequence. Check the component markup, tokens, hierarchy and both themes.
- [ ] **Pana and navigation.** Exercise the available entry points, Back and return from chat. Confirm that focus, filters, scroll and drafts survive. Check for duplicate host controls and exposed secrets.
- [ ] **Overlays.** Walk each transition, including Cancel and Escape. Verify one modal at most, correct focus and no fields in an AlertDialog.
- [ ] **Forms and actions.** Trigger validation and failed saves. Exercise exits with unsaved changes. Check exact approval, cancel, changed targets and double activation.
- [ ] **Feedback and data.** Exercise applicable loading, empty, filtered, failure, retry and success states. Verify selection scope, sorting and pagination.
- [ ] **Accessibility and writing.** Complete the flow with the keyboard. Check names, announcements, contrast, motion, labels and recovery text.
- [ ] **Responsive design.** Check phone and desktop widths, long strings, touch access, zoom and the last action above the composer.
- [ ] **Performance.** Test slow and out-of-order responses, background updates and return to the trick.

### Recording a review

Record the journey and evidence once in the implementation notes or review. For each finding, include the rule ID, source location, steps, observed impact and expected behavior. Record the reason for any SHOULD exception. Distinguish checks that passed, checks that do not apply and checks that could not run. An unverified requirement stays open until a reviewer can establish it from code, tests or a preview.

> **Hypothetical finding · OVERLAY-1 · MUST · Blocked**
>
> In the connection editor, choosing Remove opens a second modal above the form. Keyboard users must dismiss two layers to resume editing. Move the editor onto the page and keep one removal confirmation. Retest Cancel and Escape.

Approve the UI only after applicable MUST rules are satisfied and SHOULD exceptions are justified. Keep optional ideas separate. Reviewers enforce this policy through the [review workflow](../.agents/skills/trick-review/SKILL.md). Repository checks alone cannot establish interaction quality.
