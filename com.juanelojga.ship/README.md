# Ship

Sync Board, pick a project and save its GitHub repository if Board leaves it blank. Ship keeps this mapping locally. Choose **List open PRs** to see PRs targeting `release/next` without spending Claude credits. Click **Review** on a single row or ask Pana to “Review APP PR #12”. Ship reviews only that PR and stops. Choose another PR after the review finishes. Branch or title must identify one Board key for that project, such as `feature/app-42-search`. Drafts and forks can be reviewed.

Ship uses the shared Board command, Pana's GitHub connector, and Claude Connector with background calls. Test the key in Claude Connector to refresh its newest-first model catalog. Ship sends the diff, a bounded repository path index, selected source excerpts, inferred dependencies, repository guidance and matching ticket data to Claude on that account. Each uncached complete review uses two independent calls. Fix proposals and re-reviews use more credits. No scheduled work starts.

Results live in the trick's private SQLite database. Dashboard reads are local. Saved reviews include PRs that may since have closed. Ship checks the selected PR’s GitHub metadata and Board requirements. It can reuse completed reports for unchanged head, base, title, branch, draft, ticket and push settings. Use **Review again** on one row to retry failed verification or use a newer model. Changing repositories turns off verified pushes. Large, binary and incomplete diffs may require manual review. An interrupted worker can be retried after 30 minutes of inactivity.

## What Ship reviewed

Both review passes see a repository map at the selected revision. Ship reads the head and base trees and prioritizes changed files, direct imports, likely callers, tests and manifests. It infers local imports for Python and JavaScript/TypeScript. Dynamic calls, aliases and unexamined callers can be missed. The review shows selected sources, inferred edges and any limits. The context budget is 120,000 serialized characters with up to six changed files and twelve related candidates. Ship never runs repository code on Pana.

If a patch is missing or incomplete, Ship tries to compare full text at the merge base and head, including additions, deletions and renames. It attempts up to twelve recoveries. Binary, oversized, likely sensitive or inaccessible files stay listed with reasons. Other readable changes still get reviewed. A **Partial review** cannot become Ready or push fixes. With no readable changes Ship skips Claude entirely. Raw source context is transient. Saved reports include file names and may quote evidence.

## Findings and GitHub checks

The first Claude call reviews code and repository standards, defensive coding practices, performance, test coverage and visual design or UX. The second checks Board requirements independently. Each finding includes severity (critical, high, medium or low), a changed path, evidence and a regression check. These are source assessments. Ship does not run tests, measure performance or inspect browser screenshots on the host.

**Ready for review** requires all changes to be readable, no findings and at least one successful GitHub check run or commit status for the exact head. All reported checks must pass. Missing, pending, failed, cancelled, skipped, neutral or unreadable results withhold Ready. The GitHub connection needs read access to Checks and Commit statuses. Ship reads up to 1,000 results per source and treats incomplete responses as unknown. It cannot infer which required jobs should have been created. GitHub still enforces its own merge rules.

Open a completed review and choose **Recheck CI** to refresh that snapshot without spending Claude credits or proposing fixes. Changed review inputs require a new review. Earlier reviews without CI evidence need a fresh review before they can show Ready.

The [optional browser, visual and coverage workflow](verification/README.md) runs in the target repository. Adapt its tests, thresholds and approved screenshots there. Ship displays the reported check results. An absent optional category says **Not reported** and does not by itself block Ready. A reported failure does.

## Squash and merge one PR

Choose **List open PRs**, then **Squash and merge** on a non-draft PR. The dialog shows the repository, PR, revision, destination and Ship review status. Confirm to combine the changes into one commit on `release/next` and close the PR. Cancel leaves it open. Only the owner can confirm a merge in the dialog. Pana directs chat requests to this button so the owner sees the exact revision before merging. This manual action works independently of reviews and verified fixes. A missing or blocked Ship review does not prevent a manual merge.

Ship checks that the PR and base still match the list and sends the selected head SHA to [GitHub’s merge endpoint](https://docs.github.com/en/rest/pulls/pulls#merge-a-pull-request). The connection needs Contents write permission and the repository must allow squash merging. Ship never requests a bypass or queues a merge. If the result is uncertain, check GitHub before trying again. Saved reviews remain available. The development server simulates merges locally.

## Enable verified pushes in a target repository

**Push verified fixes** is off by default, including after upgrading from the branch list. To enable writes, a repository maintainer must install a trusted verifier as `.github/workflows/ship-verify.yml` on the default branch and `release/next`. Protect those branches. The GitHub connection needs PR and content reads, Actions dispatch and run access, and content writes. Ship never installs workflows or changes repository permissions.

[Example verifier](verification/ship-verify.yml) runs Python 3.12 unittest discovery under `tests/` without third-party packages. Adapt the test image, commands and assertions for your repository **before** enabling verified pushes. The workflow receives a pinned head SHA and a JSON list of complete files with path and base64 contents. The existing suite must pass before the proposed files are applied. The first file is a new regression test. The remainder are source changes. The verifier must fail closed on skipped checks, missing coverage, unrelated errors or a failed suite. Keep proposed code isolated from secrets and the runner. Never interpolate inputs into commands.

In **Repository settings**, check **Push verified fixes** and save. Enable this only if you trust all contributors who can push branches to this repository to run CI. When pushes are enabled, confirm the repository and PR number before each review. Ship may commit one verified fix to the selected PR’s GitHub source branch. Drafts, forks, protected branches, the default branch, `main`, `master`, `release` and `release/*` stay read-only. Ship checks the original failure, fixed test and project suite through the workflow outcome, then [requires the expected branch head](https://docs.github.com/en/graphql/reference/commits#createcommitonbranchinput) when committing. A new review examines the pushed revision. Reviews never merge automatically.

The verifier accepts small edits to at most four existing source files plus a new test. The encoded files must fit 60,000 characters. [GitHub workflow dispatch](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event) must return the run ID. Ship requires a successful run on the original base commit. An absent workflow, changed PR, or unavailable connector leaves a visible blocker.
