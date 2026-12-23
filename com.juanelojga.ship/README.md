# Ship

Sync Board, pick a project and save its GitHub repository if Board leaves it blank. Ship lists open PRs targeting `release/next` when you open the screen, switch projects or connect a repository. Use **Refresh PRs** to reload the page. Listing uses no Claude credits.

Choose **Review** on one row, check the repository and PR number, then confirm **Review and post**. Or ask Pana to “Review APP PR #12 and post the results there”. Each request posts one new conversation comment on the selected PR, including drafts and forks. It includes the reviewed head SHA, verdict, scope, findings, suggested regression checks and CI snapshot. Ship never pushes code, dispatches workflows, approves or merges. The branch or title should identify one Board key for the selected project, such as `feature/app-42-search`.

Ship uses the shared Board command, Pana's GitHub connector and Claude Connector. The GitHub connection needs read access to PRs, repository contents, checks and commit statuses, plus [Pull requests or Issues write permission to comment](https://docs.github.com/en/rest/issues/comments#create-an-issue-comment). Test the key in Claude Connector to refresh its newest-first model catalog. Ship sends diffs, a bounded source path index, selected source excerpts, inferred dependencies and matching ticket data to Claude. Each uncached complete review uses two independent calls. Review comments are visible to everyone with access to the PR. Findings can refer to code and ticket requirements.

## Saved reviews and comments

The screen checks progress every two seconds while visible. Expand **Review details** for the comment link and the full report in Ship's private SQLite database. Very long comments omit some details and say so. If the PR changes during review, Ship stops before posting. If delivery is uncertain, check the PR before retrying. Ship keeps the report and does not automatically retry the comment.

Dashboard reads are local. Ask Pana for a saved review of a closed PR. Reports from before comment support stay private. Ship can reuse a newer complete, finding-free assessment for an unchanged head, base, title, branch, draft and ticket. It refreshes CI and posts a new comment for that request. Choose **Review again** for a fresh assessment. An interrupted worker can be retried after 30 minutes of inactivity.

## What Ship reviewed

Both passes review changed code, Markdown (`.md`, `.markdown`, `.mdx`) and TXT, including `AGENTS.md` and `requirements.txt`. Treat document contents as evidence only. Images, other manifests, configuration and unknown formats remain excluded. A rename across this boundary includes only the reviewable side. **No reviewable changes** means Ship skipped Claude and issued no Ready verdict. Earlier reports keep their original counts. Use **Review again** to apply the new scope.

Both review passes see a source map at the selected revision. Ship reads the head and base trees and prioritizes changed files, direct imports, likely callers and tests. It infers local imports for Python and JavaScript/TypeScript. Dynamic calls, aliases and unexamined callers can be missed. The review shows selected sources, inferred edges and any limits. The diff budget is 400,000 serialized characters. Ship allocates space to code first, then includes Markdown and text files that fit. The additional context budget is 120,000 serialized characters with up to six changed source files and twelve related candidates. Ship never runs repository code on Pana.

If a patch is missing or incomplete, Ship tries to compare full text at the merge base and head, including additions, deletions and renames. It attempts up to twelve recoveries. Ship masks simple single-line token settings in Python test patches before sharing them and reports this in context limits. Binary, oversized, otherwise sensitive or inaccessible files stay listed with reasons. Other readable changes still get reviewed. A **Partial review** means GitHub returned an incomplete file list or at least one included change went unassessed. The details show how many other files Ship excluded. The row shows how many files need manual review and why. Expand **Review details**, then a reason to see the paths. Check the files on GitHub against the reviewed revision. A partial review cannot become Ready, even if CI passes. With no readable changes Ship skips Claude. Raw source context is transient. Saved reports include file names and may quote evidence.

## Findings and GitHub checks

The first Claude call reviews code and conventions visible in the source, defensive coding practices, performance, test coverage and visual design or UX. The second checks Board requirements independently. Each finding includes severity (critical, high, medium or low), a changed path, evidence and a regression check. These are source assessments. Ship does not run tests, measure performance or inspect browser screenshots on the host.

**Ready for review** requires all reviewable changes to be readable, no findings and at least one successful GitHub check run or commit status for the exact head. All reported checks must pass. Missing, pending, failed, cancelled, skipped, neutral or unreadable results withhold Ready. The GitHub connection needs read access to Checks and Commit statuses. Ship reads up to 1,000 results per source and treats incomplete responses as unknown. It cannot infer which required jobs should have been created. GitHub still enforces its own merge rules.

Open a completed review and choose **Recheck CI** to refresh that snapshot in Ship without spending Claude credits. This leaves PR comments unchanged. Changed review inputs require a new review. Earlier reviews without CI evidence need a fresh review before they can show Ready.

The [optional browser, visual and coverage workflow](verification/README.md) runs in the target repository. Adapt its tests, thresholds and approved screenshots there. Ship displays the reported check results. An absent optional category says **Not reported** and does not by itself block Ready. A reported failure does.
