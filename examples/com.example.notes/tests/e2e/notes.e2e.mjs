// End-to-end: drive the real page with agent-browser.
//   On the Pana host, against the .beta install:
//     BASE=http://localhost:8443/tricks/com.example.notes.beta/ node --test tests/e2e/*.e2e.mjs
//   Locally, against the mock SDK:
//     BASE=http://localhost:8765/ node --test tests/e2e/*.e2e.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE || 'http://localhost:8765/';
const onPana = BASE.includes('/tricks/');
const ab = (...args) => execFileSync('agent-browser', args, { encoding: 'utf8' }).trim();
// agent-browser prints eval results as JSON.
const evalJs = (js) => JSON.parse(ab('eval', js));

async function until(js, ms = 5000) {
  for (
    const end = Date.now() + ms;
    Date.now() < end;
    await new Promise((r) => setTimeout(r, 100))
  ) {
    if (evalJs(js)) return;
  }
  assert.fail(`timed out waiting for ${js}`);
}

const texts = () =>
  evalJs(`[...document.querySelectorAll('#notes li')].map((li) => li.textContent)`);

before(() => {
  ab('open', `${BASE}?theme=light`);
  if (!onPana) ab('eval', 'localStorage.clear(); location.reload()');
});
after(() => ab('close'));

test('loads into a settled state', async () => {
  await until(`document.body.dataset.state !== 'loading'`);
  assert.match(evalJs('document.body.dataset.state'), /^(ready|empty)$/);
});

test('adding a note shows it', async () => {
  const text = `e2e ${Date.now()}`;
  ab('fill', 'input[name=text]', text);
  ab('click', '#add button');
  await until(
    `[...document.querySelectorAll('#notes li')].some((li) => li.textContent === ${JSON.stringify(text)})`,
  );
  assert.equal(evalJs(`document.querySelector('input[name=text]').value`), '');
});

test('a blank note shows a message and sends nothing', async () => {
  const before = texts().length;
  ab('fill', 'input[name=text]', '   ');
  ab('click', '#add button');
  await until(`document.querySelector('#status').textContent === 'Write something first.'`);
  assert.equal(texts().length, before);
});

test(
  'refreshes when data changes outside the page',
  { skip: !onPana && 'needs Pana' },
  async () => {
    const text = `from chat ${Date.now()}`;
    // Same event Pana would send from chat. Loopback calls need no token.
    const res = await fetch(`${BASE}_api/events/note_added`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    assert.equal(res.status, 200);
    // Outside the app there is no parent to forward the SSE nudge, so post it ourselves.
    ab('eval', `window.postMessage({ type: 'mano-trick-data-changed' }, '*')`);
    await until(
      `[...document.querySelectorAll('#notes li')].some((li) => li.textContent === ${JSON.stringify(text)})`,
    );
  },
);

test('screenshots at phone and desktop widths, both themes', () => {
  const dir = fileURLToPath(new URL('shots/', import.meta.url)); // the browser daemon has its own cwd
  mkdirSync(dir, { recursive: true });
  for (const theme of ['light', 'dark']) {
    ab('open', `${BASE}?theme=${theme}`);
    for (const [w, h] of [
      [375, 812],
      [1280, 800],
    ]) {
      ab('set', 'viewport', String(w), String(h));
      ab('screenshot', `${dir}${theme}-${w}.png`);
    }
  }
});
