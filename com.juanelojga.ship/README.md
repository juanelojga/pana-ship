# Ship

Sync Board, pick a project and save its GitHub repository if Board leaves it blank. Ship keeps this mapping locally. Use **Review changes** to review every open PR targeting `release/next` in the selected repository. Branch or title must identify one Board key for that project, such as `feature/app-42-search`. Drafts and forks can be reviewed.

Ship uses the shared Board command, Pana's GitHub connector, and Claude Connector with background calls. Test the key in Claude Connector to refresh its newest-first model catalog. Ship sends the diff, repository guidance and matching ticket data to Claude on that account. Each uncached complete review uses two independent calls. Fix proposals and re-reviews use more credits. No scheduled work starts.

Results live in the trick's private SQLite database. Dashboard reads are local. A scan checks GitHub metadata and Board requirements. It reuses completed reports for unchanged head, base, title, branch, draft, ticket and trust settings. Use **Re-review all** to retry failed verification or use a newer model. Changing repositories clears branch trust. Large, binary and incomplete diffs may require manual review. An interrupted worker can be retried after 30 minutes of inactivity.

## Enable verified pushes in a target repository

Leave trusted branches empty for read-only operation. To enable writes, a repository maintainer must install a trusted verifier as `.github/workflows/ship-verify.yml` on the default branch and `release/next`. Protect those branches. The GitHub connection needs PR and content reads, Actions dispatch and run access, and content writes. Ship never installs workflows or changes repository permissions.

[Example verifier](verification/ship-verify.yml) runs Python 3.12 unittest discovery under `tests/` without third-party packages. Adapt the test image, commands and assertions for your repository **before** enabling trust. The workflow receives a pinned head SHA and a JSON list of complete files with path and base64 contents. The existing suite must pass before the proposed files are applied. The first file is a new regression test. The remainder are source changes. The verifier must fail closed on skipped checks, missing coverage, unrelated errors or a failed suite. Keep proposed code isolated from secrets and the runner. Never interpolate inputs into commands.

Enter exact same-repository feature branches you control, separated by spaces. Review changes may automatically commit one verified fix per PR per run. Trust only branches whose contributors you trust to run CI. Ship checks the original failure, fixed test and project suite through the workflow outcome, then [requires the expected branch head](https://docs.github.com/en/graphql/reference/commits#createcommitonbranchinput) when committing. A new review examines the pushed revision. No merge is performed.

The verifier accepts small edits to at most four existing source files plus a new test. The encoded files must fit 60,000 characters. [GitHub workflow dispatch](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event) must return the run ID. Ship requires a successful run on the original base commit. An absent workflow, changed PR, or unavailable connector leaves a visible blocker.
