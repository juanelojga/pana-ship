// Renders every gallery page of the design system in light and dark, saves
// full-page screenshots to docs/screenshots/, and extracts the literal markup of
// every gallery example plus the computed value of every token into
// data/catalog.json. Usage: npm run shots [-- button dialog]  (ids filter)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { DATA, DESIGN, INDEX, SHOTS, TEMPLATES, serve } from './lib/paths.mjs';

const only = process.argv.slice(2);
const THEMES = ['light', 'dark'];
const pick = (id) => !only.length || only.includes(id);

mkdirSync(SHOTS, { recursive: true });
mkdirSync(DATA, { recursive: true });

const server = await serve(DESIGN);
const browser = await chromium.launch();

// Raw markup comes from a context with JavaScript off, so component scripts
// have not rewritten it.
const raw = await browser.newContext({ javaScriptEnabled: false });
const live = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});

async function extractExamples(pageName) {
  const page = await raw.newPage();
  await page.goto(`${server.url}/gallery/${pageName}.html`);
  const sections = await page.$$eval('main .gallery-section', (nodes) => {
    const tidy = (html) => {
      const lines = html.replace(/^\n+|\s+$/g, '').split('\n');
      const indent = Math.min(
        ...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length),
      );
      return lines.map((l) => l.slice(indent)).join('\n');
    };
    return nodes.map((section) => {
      const title = section.querySelector('h2')?.textContent.trim() || section.id;
      const intro = [...section.children]
        .filter((el) => el.tagName === 'P' && !el.classList.contains('gallery-note'))
        .map((el) => el.textContent.trim())
        .join(' ');
      const notes = [...section.querySelectorAll(':scope > .gallery-note')].map((el) =>
        el.textContent.trim(),
      );
      const blocks = section.querySelectorAll(':scope > .gallery-example');
      let examples;
      if (blocks.length) {
        examples = [...blocks].map((block) => {
          const clone = block.cloneNode(true);
          const label = clone.querySelector(':scope > span');
          const note = clone.querySelector(':scope > small');
          label?.remove();
          note?.remove();
          return {
            label: label?.textContent.trim() || title,
            note: note?.textContent.trim() || '',
            html: tidy(clone.innerHTML),
          };
        });
      } else {
        const clone = section.cloneNode(true);
        clone.querySelectorAll(':scope > h2, :scope > p').forEach((el) => el.remove());
        examples = [{ label: title, note: '', html: tidy(clone.innerHTML) }];
      }
      return { id: section.id, title, intro, notes, examples };
    });
  });
  await page.close();
  return sections;
}

async function shoot(path, file, fullPage = true) {
  for (const theme of THEMES) {
    const page = await live.newPage();
    const sep = path.includes('?') ? '&' : '?';
    await page.goto(`${server.url}/${path}${sep}theme=${theme}`, { waitUntil: 'networkidle' });
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
    }, theme);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(SHOTS, `${file}-${theme}.png`), fullPage });
    await page.close();
  }
}

async function readTokens() {
  const css = readFileSync(join(DESIGN, 'css', 'tokens.css'), 'utf8');
  const names = [...new Set([...css.matchAll(/(--pana-[a-z0-9-]+)\s*:/g)].map((m) => m[1]))];
  const values = {};
  for (const theme of THEMES) {
    const page = await live.newPage();
    await page.goto(`${server.url}/gallery/tokens.html?theme=${theme}`);
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
    }, theme);
    values[theme] = await page.evaluate((list) => {
      const style = getComputedStyle(document.documentElement);
      return Object.fromEntries(list.map((n) => [n, style.getPropertyValue(n).trim()]));
    }, names);
    await page.close();
  }
  const comments = {};
  for (const m of css.matchAll(/\/\*\s*([^*]+?)\s*\*\/\s*\n\s*(--pana-[a-z0-9-]+)/g))
    comments[m[2]] = m[1].replace(/\s+/g, ' ');
  return names.map((name) => ({
    name,
    group: name.replace(/^--pana-/, '').split('-')[0],
    light: values.light[name],
    dark: values.dark[name],
    comment: comments[name] || '',
  }));
}

const catalog = { components: {}, foundations: {}, templates: {} };
let count = 0;

for (const [id, meta] of Object.entries(INDEX.components)) {
  if (!pick(id)) continue;
  const related = Object.entries(INDEX.galleryReferences)
    .filter(([, ref]) => ref.component === id)
    .map(([key]) => key);
  const sections = await extractExamples(id);
  for (const key of related)
    sections.push(...(await extractExamples(key)).map((s) => ({ ...s, page: key })));
  catalog.components[id] = { id, ...meta, gallery: `gallery/${id}.html`, related, sections };
  await shoot(`gallery/${id}.html`, id);
  count++;
  process.stdout.write(`\r${count} pages`);
}

for (const key of ['base', 'tokens']) {
  if (!pick(key)) continue;
  catalog.foundations[key] = {
    id: key,
    ...INDEX.galleryReferences[key],
    sections: await extractExamples(key),
  };
  await shoot(`gallery/${key}.html`, key);
}

for (const t of TEMPLATES) {
  if (!pick(t.id)) continue;
  catalog.templates[t.id] = { ...t, path: `templates/${t.id}/index.html` };
  await shoot(`templates/${t.id}/index.html`, `template-${t.id}`, false);
}

if (!only.length) {
  catalog.tokens = await readTokens();
  writeFileSync(join(DATA, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
}

await browser.close();
await server.close();
console.log(
  `\nDone: ${count} components, ${THEMES.length} themes each${only.length ? ' (filtered, catalog not written)' : ', data/catalog.json written'}.`,
);
