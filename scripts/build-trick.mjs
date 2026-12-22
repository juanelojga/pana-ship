// Builds the showcase trick: copies the pinned design system into
// com.juanelojga.design-showcase/gui/design/ (Backstage does not follow
// submodules) and writes gui/catalog.json, the data the GUI renders.
// Needs data/catalog.json (`npm run shots`).
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { marked } from 'marked';
import { DATA, DESIGN, INDEX, RELEASE, TAG, TEMPLATES, TRICK, sourceUrl } from './lib/paths.mjs';

const catalog = JSON.parse(readFileSync(join(DATA, 'catalog.json'), 'utf8'));
const GUI = join(TRICK, 'gui');

// 1. Vendor the design system.
rmSync(join(GUI, 'design'), { recursive: true, force: true });
cpSync(DESIGN, join(GUI, 'design'), { recursive: true });

// 2. Per gallery page: the <head> (styles and scripts, relative to gallery/) and
// the external scripts at the end of <body>, so each example renders alone.
function pageAssets(page) {
  const html = readFileSync(join(DESIGN, 'gallery', `${page}.html`), 'utf8');
  const head = (html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '')
    .replace(/<meta[^>]*>|<title>[\s\S]*?<\/title>/g, '')
    .trim();
  const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/)?.[1] ?? '';
  const scripts = [...body.matchAll(/<script\s+src="[^"]+"><\/script>/g)].map((m) => m[0]);
  return { head, scripts: scripts.join('\n') };
}

// 3. README → HTML, with links between components turned into in-trick routes.
function readmeHtml(id) {
  let md = readFileSync(join(DESIGN, 'components', id, 'README.md'), 'utf8')
    .replace(/^# .*\n+/, '')
    .replace(/^Gallery: .*\n+/m, '');
  md = md.replace(/\]\(([^)\s]+)\)/g, (all, href) => {
    if (/^(https?:|#)/.test(href)) return all;
    const m = href.match(/^\.\.\/([a-z0-9-]+)\/README\.md/);
    if (m) return `](#component/${m[1]})`;
    const path = new URL(href.split('#')[0], `https://x/design/components/${id}/`).pathname.slice(
      1,
    );
    return `](${sourceUrl(path)})`;
  });
  return marked.parse(md);
}

const pages = {};
const assetsFor = (page) => (pages[page] ||= pageAssets(page));

const components = Object.values(catalog.components).map((c) => ({
  id: c.id,
  title: c.title,
  summary: c.summary,
  category: c.category,
  files: [...c.css, ...c.js],
  requires: c.requires,
  usedBy: Object.values(catalog.components)
    .filter((o) => o.requires.includes(c.id))
    .map((o) => o.id),
  readme: readmeHtml(c.id),
  sections: c.sections.map((s) => {
    const page = s.page || c.id;
    assetsFor(page);
    return { title: s.title, intro: s.intro, notes: s.notes, page, examples: s.examples };
  }),
}));
for (const key of ['base', 'tokens']) assetsFor(key);

const out = {
  version: RELEASE.version,
  tag: TAG,
  designVersion: RELEASE.design_version,
  categories: INDEX.categories,
  components,
  foundations: [
    {
      id: 'tokens',
      title: 'Tokens',
      summary: `${catalog.tokens.length} --pana-* custom properties, light and dark`,
    },
    {
      id: 'base',
      title: 'Base',
      summary: 'Native elements, links and layout utilities from css/base.css',
    },
  ],
  templates: TEMPLATES.map((t) => ({
    ...t,
    summary: `Full-screen ${t.id.replace('-', ' ')} reference`,
    path: `design/templates/${t.id}/index.html`,
    html: readFileSync(join(DESIGN, 'templates', t.id, 'index.html'), 'utf8'),
  })),
  tokens: catalog.tokens,
  pages,
};
writeFileSync(join(GUI, 'catalog.json'), JSON.stringify(out));
console.log(
  `Trick built: ${components.length} components, ${Object.keys(pages).length} gallery pages, catalog ${(JSON.stringify(out).length / 1024).toFixed(0)} KB.`,
);
