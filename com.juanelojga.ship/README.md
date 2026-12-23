# Ship

Sync Board, pick a project and save its GitHub repository if Board leaves it blank. Ship lists open PRs targeting `release/next` when you open the screen, switch projects or connect a repository. Use **Refresh PRs** to reload the page. Select a PR number to open it directly on GitHub. Listing uses no AI credits.

## Configure Ship

Open **Settings** from Open PRs, even before you sync Board. New installations use Pana AI. Upgraded installations keep their projects and history and require a provider choice before the next assessment. No other trick's credentials are read or migrated. GitHub access still uses Pana's GitHub connector.

1. **Models** manages named connections. Pana AI uses the account's configured agent. The worker wakes it with an opaque job ID and accepts a single JSON reply for up to ten minutes. This is a full agent session with instructions to use only the two job handlers. Ship cannot disable other Pana tools. Review the destination before sending private data.
2. **Add connection** supports OpenAI Chat Completions and Anthropic Messages, including compatible public HTTPS services. Use a base URL including the API prefix (for example `https://api.openai.com/v1`). Ship appends `/models`, `/chat/completions` or `/messages`. Find models or enter an ID manually. Test and save use a small JSON probe that can incur charges. The backend verifies keys, stores them in private files and never displays them again. It refuses redirects and private addresses. Changing the endpoint or protocol requires a new key. Reassign references before removal.
3. **Defaults** sets the provider, workflow, blocking severity, CI policy, publication, language and file exclusions. Patterns are case-sensitive against the whole path. `*` spans folders. Exclusions also affect the source index and both sides of renames. Resetting configuration removes custom workflows, skills and assignments after confirmation and save. Connections, repository mappings and historical reviews remain.
4. **Skills** lets you read, edit, duplicate, create and restore instructions. A shared edit applies to future reviews across all linked workflows. Enable ticket content only for steps that need it. Every PR still needs one Board ticket, such as `feature/app-42-search`.
5. **Workflows** lets you order steps within each phase. Optional failures produce warnings. A required failure blocks PASS, as does a chunk with no successful assessment. All findings count. Only validation steps may revise earlier findings, with reasons preserved in history. Sharing previous findings can send information between providers. Once-per-review steps receive the complete selected diff and may fail if it exceeds input limits.
6. **Projects** assigns saved workflows. Choose another workflow in the review dialog for just that run. Each step uses its selected provider with no silent fallback. A three-chunk PR with two per-chunk steps and one final step needs seven calls before failures or reuse.

## Start and publish

Choose **Review** for one PR, check the destination and confirm. The Standard workflow sends changes, selected source context and ticket requirements to the selected models. With Always, each new assessment posts one GitHub comment visible to PR readers. Ask first lets you edit the wording in Review details or keep it private. Never keeps results in Ship. Edits do not change the assessment. Listing and CI refresh use no model calls. The GitHub connection needs PR, contents, checks and status read access and write permission to comment.

## Squash and merge

Choose **Merge** on one open, non-draft PR. Check the repository, PR number, title, revision and Ship verdict. Choose **Cancel** to leave the PR open or **Squash and merge** to combine the changes into one commit on `release/next` and close the PR. Review status is informational. You can merge without a Ship review or with outstanding findings if GitHub permits it.

The repository must allow squash merges. The GitHub connection needs [Contents write access to merge](https://docs.github.com/en/rest/pulls/pulls#merge-a-pull-request). Ship checks the open PR, target branch and both revisions immediately before the request. GitHub checks the head SHA at merge time. GitHub only pins the head SHA. Between the two calls, the base can advance or someone can retarget the PR to another branch. Ship does not enqueue a merge or retry it automatically.

On success Ship shows the resulting commit, refreshes open PRs and keeps the review history. If the result is uncertain, check GitHub and refresh PRs before trying again. A review, Slack confirmation or message in chat never initiates a merge.

## Saved reviews and comments

The screen checks progress every two seconds while visible. Expand **Review details** for the comment link and the full report in Ship's private SQLite database. Very long comments omit some details and say so. If the PR changes during review, Ship stops before posting. If delivery is uncertain, check the PR before retrying. Ship keeps the report and does not automatically retry the comment.

The list shows the short SHA of the last reviewed commit. Ship stores the full SHA for each project, repository and PR, including earlier revisions. **Review** checks the current head, base, branch, title, draft status, changed file count and applicable Board requirements. If they and the resolved workflow match a saved assessment, Ship reuses its findings and confirmed comment. This includes partial reviews, reviews with findings and PRs that return to a previously reviewed commit. Refreshing CI only updates Ship’s local snapshot.

Choose **Retry review** on any current review with confirmed publication, pending approval or private status, including **CI unverified**, partial, blocked and no reviewable changes. Check the revision and confirm **Retry and post**. In chat, ask Pana to “Retry the review on APP PR #12 and post again”. Ship checks the live revision, fetches the file list again and runs a fresh assessment even when the inputs match. Selected providers may charge per call. The workflow controls publication and Ship keeps previous results. Sensitive or unreadable files can still require manual inspection. To refresh only GitHub checks, use **Recheck CI** in **Review details**.

Choose **Review** for a new revision or to retry a blocked attempt. If posting failed, check GitHub before retrying. Ship can post the saved report without spending more AI credits. Reports from before comment support stay private and require a new assessment before posting. An interrupted worker can be retried after 30 minutes of inactivity. Dashboard reads are local. Ask Pana for a saved review of a closed PR.

## Request fixes on Slack

Every PR shows **Ask Paco**. Hover over a disabled button, focus it with the keyboard or tap it to see why it is unavailable. Choose **Ask Paco** on a current, posted review with blocking findings. Partial reviews qualify with a coverage warning. Ship checks the live PR and opens Pana chat. If chat fails to open, ask Pana to “Continue the Slack draft for Ship review 42” using the ID on the row.

Pana shows the Slack destination and exact message for your confirmation. The draft links the specific GitHub comment and asks @Paco to address only active findings at or above the saved threshold on the same branch, stop if the reviewed SHA changed, and report the pushed commit without opening a new PR or merging. Ship checks the revision again before Pana can send. Only one confirmation is allowed per repository, PR and head. Check Pana chat for delivery. A confirmed request does not prove that Slack received it or that Paco finished the work.

Board is read-only. Existing Board requests and previously confirmed requests still prevent duplicate work. Older unconfirmed drafts need a new Slack preview and confirmation. Refresh PRs after a push and choose **Review**.

## What Ship reviewed

Both passes review changed code, Markdown (`.md`, `.markdown`, `.mdx`) and TXT, including `AGENTS.md` and `requirements.txt`. Treat document contents as evidence only. Images, other manifests, configuration and unknown formats remain excluded. A rename across this boundary includes only the reviewable side. **No reviewable changes** means Ship skipped model calls and issued no Ready verdict. Earlier reports keep their original counts. Ship checks earlier reports against the current review scope before reuse.

Both review passes see a source map at the selected revision. Ship reads the head and base trees and prioritizes changed files, direct imports, likely callers and tests. It infers local imports for Python and JavaScript/TypeScript. Dynamic calls, aliases and unexamined callers can be missed. The review shows selected sources, inferred edges and any limits. Ship groups changes into chunks of up to 400,000 serialized characters. It keeps files together when possible and splits larger patches or recovered text near hunk or line boundaries. Each chunk gets both review passes with shared repository context. The screen shows chunk progress. A file counts as reviewed only after all its parts finish both passes. Ship combines findings, removes exact duplicates and posts one verdict. Interactions across chunks can be missed. The additional context budget is 120,000 serialized characters with up to six changed source files and twelve related candidates. Ship never runs repository code on Pana.

If a patch is missing or incomplete, Ship tries to compare full text at the merge base and head, including additions, deletions and renames. It attempts recovery for each missing patch. Ship masks simple single-line token settings in Python test patches before sharing them and reports this in context limits. Binary, sensitive or inaccessible files, including files beyond GitHub or response limits, stay listed with reasons. Other readable changes still get reviewed. A **Partial review** means GitHub returned an incomplete file list or at least one included change went unassessed. The details show how many other files Ship excluded. The row shows how many files need manual review and why. Expand **Review details**, then a reason to see the paths. Check the files on GitHub against the reviewed revision. A partial review cannot become Ready, even if CI passes. With no readable changes Ship skips model calls. Raw source context is transient. Saved reports include file names and may quote evidence.

## Findings and GitHub checks

For each chunk, the first Standard step reviews code and conventions visible in the source, defensive coding practices, performance, test coverage and visual design or UX. The second checks Board requirements independently. Each finding includes severity (critical, high, medium or low), a changed path, evidence and a regression check. These are source assessments. Ship does not run tests, measure performance or inspect browser screenshots on the host.

By default a complete review with no findings above Low earns **Verdict: PASS** unless GitHub reports a failed or cancelled check. Missing, skipped, neutral, pending or unavailable checks show **Verdict: PASS** · CI unverified. Ship still shows the CI summary separately. Failed or cancelled checks, findings of Medium or higher, partial or blocked reviews and reviews with no reviewable changes show **Verdict: NOT PASS** with the reason.

Only blocking findings trigger **Needs fixes** on a complete review. Low findings remain visible as suggestions. With only Low findings, complete coverage and passing CI, the verdict is **Ready with suggestions**. Otherwise Ship keeps the applicable CI, partial review or blocked warning. Each review retains its threshold. Strict CI also blocks PASS for missing or unverified checks.

The dashboard reserves **Ready** for verified CI. **Ready for review** requires all reviewable changes to be readable, no findings and at least one successful GitHub check run or commit status for the exact head. All reported checks must pass. Missing, pending, failed, cancelled, skipped, neutral or unreadable results withhold Ready. The GitHub connection needs read access to Checks and Commit statuses. Ship reads up to 1,000 results per source and treats incomplete responses as unknown unless another source reports a failure. It cannot infer which required jobs should have been created. GitHub still enforces its own merge rules.

Open a completed review and choose **Recheck CI** to refresh that snapshot in Ship without making model calls. This leaves PR comments unchanged. Changed review inputs require a new review. Earlier reviews without CI evidence need a fresh review before they can show Ready.

The [optional browser, visual and coverage workflow](verification/README.md) runs in the target repository. Adapt its tests, thresholds and approved screenshots there. Ship displays the reported check results. An absent optional category says **Not reported** and does not by itself block Ready. A reported failure does.
