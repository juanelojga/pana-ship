# Browser and coverage checks for a reviewed repository

Install [ship-browser.yml](ship-browser.yml) in the **target repository** to run its own tests on PRs to `release/next`. Ship reads GitHub check results. Test code runs on GitHub-hosted Ubuntu runners against the PR head. This example is independent of [verified fixes](ship-verify.yml) and requires no push permission.

| Check name | What a pass means |
| --- | --- |
| `Ship / Coverage` | The project test suite passed without skips, exercised source lines and met its configured coverage thresholds. |
| `Ship / Browser` | Chromium completed the selected interactions and assertions. The example checks keyboard focus and adding a note. |
| `Ship / Visual` | Chromium matched reviewed screenshots. The example checks the empty state at 1280 and 375 pixels wide. |

A pass covers only the scenarios and thresholds you configure. Review the test code, workflow and baseline changes alongside the PR. A contributor can edit all three. Use synthetic data and keep credentials, production services and self-hosted runners out of this workflow. Screenshots and traces can expose page contents and network traffic.

## Set up a Node 22 project using npm

1. From this directory, copy `ship.playwright.config.mjs` and `ship-tests/` to the target project root. Copy `ship-browser.yml` to its `.github/workflows/` directory. Keep the three check names intact.
2. Run `npm install -D playwright`. Commit the updated `package.json` and `package-lock.json`. Adapt [notes.spec.mjs](ship-tests/notes.spec.mjs) to real product flows and stable data. For existing Playwright suites, point the config at your test directory, adjust the workflow's tracked PNG path, and tag relevant tests `@browser` and `@visual`. Use `toHaveScreenshot` for every visual comparison.
3. Add a `start:e2e` script that serves the app with a fresh test state on `http://127.0.0.1:4173`. Configure `test:coverage` to run the project suite, fail on insufficient coverage and emit both reports expected by the workflow. Here is an example for Vite and Vitest with a matching `@vitest/coverage-v8` dev dependency. Adjust the source glob and example 80% line threshold to your project. For another runner, adapt the report checks as well.

   ```json
   {
     "scripts": {
       "start:e2e": "vite --host 127.0.0.1 --port 4173 --strictPort",
       "test:coverage": "vitest run --exclude='ship-tests/**' --coverage.enabled=true --coverage.include='src/**' --coverage.reporter=json-summary --coverage.thresholds.lines=80 --reporter=default --reporter=json --outputFile.json=ship-unit.json"
     }
   }
   ```

4. On a trusted revision with Ubuntu 24.04 and the same fonts as CI, generate the initial baselines. Inspect both PNGs in `ship-tests/notes.spec.mjs-snapshots/` and commit the approved images with the tests. Keep `coverage/`, `test-results/`, `ship-unit.json` and `ship-browser.json` out of version control.

   ```sh
   npm ci
   npx playwright install --with-deps chromium
   npm run test:coverage
   npx playwright test -c ship.playwright.config.mjs --grep @browser
   npx playwright test -c ship.playwright.config.mjs --grep @visual --update-snapshots=missing
   npx playwright test -c ship.playwright.config.mjs --grep @visual
   ```

5. Open a test PR against `release/next` and check all three results in GitHub before reviewing that head in Ship. Missing tests, skipped scenarios, absent baselines and missing reports should fail. CI never approves new screenshots. For intentional visual changes, review the diff first, regenerate locally with `--update-snapshots=changed`, and include the reviewed PNGs in the PR.

On failure, open the Actions run and download the corresponding `ship-<suite>-<attempt>` artifact within seven days. Depending on where execution stopped, it contains JSON reports, screenshots, expected/actual/diff images or a trace. Inspect a downloaded trace locally with `npx playwright show-trace path/to/trace.zip`. Check the job log for setup failures before any reports existed.
