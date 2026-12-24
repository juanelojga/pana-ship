// Browser-only behavior that jsdom cannot measure. Always use Vite's isolated mock SDK.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

let browser;
let server;
before(async () => {
  const root = fileURLToPath(new URL('../../ui/', import.meta.url));
  server = await createServer({ root, server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
  await server.listen();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(t, width = 320, height = 568) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  t.after(() => page.close());
  await page.goto(server.resolvedUrls.local[0]);
  await button(page, 'Review PR #211').waitFor();
  return page;
}

const button = (page, name) => page.getByRole('button', { name, exact: true });

test('Settings stays under the pointer when Sync Board becomes available', async (t) => {
  const page = await open(t, 375, 650);
  await page.evaluate(() => localStorage.setItem('mockMode', 'slow'));
  await page.reload();
  await page.getByLabel('Loading reviews').waitFor();
  const settings = button(page, 'Settings');
  const sync = button(page, 'Sync Board');
  assert.equal(await sync.count(), 0);
  const before = await settings.boundingBox();
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await sync.waitFor();
  await page.mouse.up();
  await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor();
  assert(await page.locator('h1').evaluate((el) => el === document.activeElement));
});

test('project selection keeps a single listbox, its active option and trigger focus', async (t) => {
  const page = await open(t);
  const picker = page.locator('#project');
  for (const key of ['End', 'Home', 'End', 'Home']) {
    await picker.press('Enter');
    await page.keyboard.press(key);
    const option = await picker.getAttribute('aria-activedescendant');
    assert.ok(option);
    assert.equal(await page.locator('.pana-selector-layer').count(), 1);
    assert.equal(await page.locator('#project-options').count(), 1);
    assert(await page.locator('#project-options #' + option).isVisible());
    await page.keyboard.press('Enter');
    assert(await picker.evaluate((node) => node === document.activeElement));
    await button(page, 'Settings').click();
    await button(page, 'Open PRs').waitFor();
    assert.equal(await page.locator('.pana-selector-layer').count(), 0);
    await button(page, 'Open PRs').click();
    await picker.waitFor();
  }
});

test('long names, titles and expanded branches reflow in either theme', async (t) => {
  const page = await open(t);
  await page.evaluate(async () => {
    const { Trick, writeMockDb } = await import('/src/dev/mock-sdk.ts');
    const sdk = Trick({ id: 'com.juanelojga.ship' });
    const { projects } = await sdk.query('dashboard');
    const { pulls } = await sdk.query('open_pulls', { project: 'demo', page: '1' });
    projects[0].repository = 'owner/' + 'a'.repeat(94);
    projects[0].reviews[0].result.branch = 'b'.repeat(240);
    pulls[0].title = 'T'.repeat(120);
    writeMockDb({ projects, pulls });
  });
  for (const theme of ['light', 'dark']) {
    await page.goto(server.resolvedUrls.local[0] + '?theme=' + theme);
    await page.getByText('Review details for #208').click();
    await page.getByText('GitHub checks', { exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    for (const action of ['Refresh PRs', 'Review PR #211', 'Merge PR #211']) {
      const { x, width } = await button(page, action).boundingBox();
      assert(x >= 0 && x + width <= 320, action);
    }
  }
});

test('the review form can be read and cancelled entirely from the keyboard', async (t) => {
  const page = await open(t);
  const opener = button(page, 'Review PR #211');
  await opener.press('Enter');
  const dialog = page.getByRole('dialog');
  await dialog.getByText(/Estimated AI calls.*total/).waitFor();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  const details = dialog.getByRole('region', { name: /estimated cost/ });
  assert(await details.evaluate((el) => el === document.activeElement));
  await page.keyboard.press('End');
  await page.waitForFunction(() => {
    const el = document.activeElement;
    return el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
  });
  const { y, height } = await details.boundingBox();
  for (const line of [
    dialog.getByText('Pana AI', { exact: true }),
    dialog.getByText(/Estimated AI calls/),
  ]) {
    const box = await line.boundingBox();
    assert(box.y >= y && box.y + box.height <= y + height);
  }
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('aria-label') === 'Review PR #211',
  );
});

test('a long provider destination is readable above visible confirmation controls', async (t) => {
  const page = await open(t);
  for (const action of ['Settings', 'Models', 'Add connection']) await button(page, action).click();
  await page.getByLabel('API format').selectOption({ label: 'OpenAI-compatible' });
  const url = 'https://example.org/' + 'a'.repeat(480);
  const model = 'm'.repeat(180);
  await page.getByLabel('Connection name').fill('Fixture');
  await page.getByLabel('HTTPS base URL').fill(url);
  await page.getByLabel('API key', { exact: true }).fill('fake-key-only');
  await page.getByLabel('Model ID', { exact: true }).fill(model);
  const opener = button(page, 'Verify and save');
  await opener.press('Enter');
  const dialog = page.getByRole('alertdialog');
  const details = dialog.getByRole('region');
  const text = await details.innerText();
  assert(text.includes(url) && text.includes(model));
  assert(!text.includes('fake-key-only'));
  for (const name of ['Cancel', 'Verify and save']) {
    const { x, y, width, height } = await button(dialog, name).boundingBox();
    assert(x >= 0 && x + width <= 320 && y >= 0 && y + height <= 568, name);
  }
  await page.keyboard.press('Shift+Tab');
  assert(
    await details.evaluate(
      (el) => el === document.activeElement && el.scrollWidth <= el.clientWidth,
    ),
  );
  await page.keyboard.press('End');
  await page.waitForFunction(() => {
    const el = document.activeElement;
    return el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
  });
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert(await opener.evaluate((el) => el === document.activeElement));
});

test('erasing a typed key removes its duplicate before the next provider confirmation', async (t) => {
  const page = await open(t);
  for (const action of ['Settings', 'Models', 'Add connection']) await button(page, action).click();
  const model = page.getByLabel('Model ID', { exact: true });
  const password = page.getByLabel('API key', { exact: true });
  const key = 'dummy-key-d';
  await model.fill(key);
  await password.pressSequentially(key);
  for (const _ of key) await page.keyboard.press('Backspace');
  await page.keyboard.insertText('replacement');
  assert.equal(await password.inputValue(), 'replacement');
  await button(page, 'Test').click();
  assert.equal(await page.locator('dialog[open]').count(), 0);
  assert.equal(await model.inputValue(), '');
  assert.equal(await model.getAttribute('aria-invalid'), 'true');
  assert(await model.evaluate((el) => el === document.activeElement));
});

test('mobile dialog controls clear the composer even when the viewport shrinks', async (t) => {
  const page = await open(t, 320, 526);
  const check = async (name) => {
    const dialog = page.locator('dialog[open]');
    await dialog.waitFor();
    for (const height of [526, 290]) {
      await page.setViewportSize({ width: 320, height });
      for (const action of ['Cancel', name]) {
        const rect = await button(dialog, action).boundingBox();
        assert(
          rect.y >= 0 && rect.y + rect.height <= height - 90,
          action + ' overlaps the phone composer at ' + height,
        );
      }
      const body = await dialog.getByRole('region').boundingBox();
      assert(body.height >= 40, 'the keyboard must leave room to read the dialog');
    }
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await page.setViewportSize({ width: 320, height: 526 });
  };
  await button(page, 'Review PR #211').click();
  await check('Review and post');
  await button(page, 'Merge PR #211').click();
  await check('Squash and merge');
  for (const action of ['Settings', 'Models', 'Add connection']) await button(page, action).click();
  await page.getByLabel('Model ID', { exact: true }).fill('m'.repeat(180));
  await page.getByLabel('API key', { exact: true }).fill('fixture');
  await button(page, 'Verify and save').click();
  await check('Verify and save');
});

test('phone actions scroll above the composer as the keyboard resizes the view', async (t) => {
  const page = await open(t, 375, 812);
  for (const action of ['Settings', 'Skills', '+ New skill']) await button(page, action).click();
  const name = page.getByLabel('Skill name');
  await name.fill('Check changes');
  for (const height of [812, 390, 650]) {
    await page.setViewportSize({ width: 375, height });
    const save = button(page, 'Save settings');
    await page.evaluate(() => window.scrollTo(0, 0));
    const clearance = () => save.evaluate((el) => innerHeight - el.getBoundingClientRect().bottom);
    const gap = await clearance();
    // The button can be below this viewport. Never pin it under the phone composer.
    assert(gap < 0 || gap >= 112, 'overlap at the top of the page');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    assert((await clearance()) >= 112, 'the final controls must clear the composer');
    assert.equal(await name.inputValue(), 'Check changes');
  }
});

test('focus stays clear of the pending save bar in both Tab directions', async (t) => {
  const page = await open(t, 375, 650);
  for (const action of ['Settings', 'Skills', '+ New skill', 'Workflows'])
    await button(page, action).click();
  await button(page, '+ Add step').last().click();
  for (const step of await page.locator('details.step summary').all()) await step.click();
  const first = page.locator('details.step summary').first();
  for (const viewport of [
    { width: 375, height: 650 },
    { width: 680, height: 860 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport);
    if (viewport.width === 320)
      await page.addStyleTag({
        content: 'html, body, button, input, textarea, select { font-size: 150% !important }',
      });
    await first.focus();
    for (const key of ['Tab', 'Shift+Tab']) {
      let reached = false;
      for (let i = 0; i < 60 && !reached; i++) {
        await page.keyboard.press(key);
        const state = await page.evaluate(async () => {
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          const el = document.activeElement;
          const rect = el.getBoundingClientRect();
          const bar = document.querySelector('.save-row');
          return {
            first: el === document.querySelector('details.step summary'),
            save: bar.contains(el),
            visible:
              rect.top >= -1 &&
              rect.bottom <= Math.min(innerHeight, bar.getBoundingClientRect().top) + 1,
            control: el.id || el.tagName,
          };
        });
        assert(state.save || state.visible, key + ' obscured ' + state.control);
        reached = key === 'Tab' ? state.save : state.first;
      }
      assert(reached, key + ' could not traverse the form');
    }
  }
});
