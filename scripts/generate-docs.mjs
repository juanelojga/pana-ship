// Writes docs/README.md, docs/components/<id>.md, docs/templates/<id>.md and
// docs/tokens.md from the pinned design system and data/catalog.json
// (run `npm run shots` first). docs/build-a-trick.md, docs/getting-started.md, docs/frontend.md, docs/backend.md,
// docs/testing.md and docs/svelte.md are hand-written.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, DESIGN, DOCS, INDEX, RELEASE, TAG, TEMPLATES, sourceUrl } from './lib/paths.mjs';

const catalog = JSON.parse(readFileSync(join(DATA, 'catalog.json'), 'utf8'));
const components = Object.values(catalog.components);
const byCategory = (cat) =>
  components.filter((c) => c.category === cat).sort((a, b) => a.title.localeCompare(b.title));
const CATEGORIES = INDEX.categories.filter((c) => byCategory(c).length);

mkdirSync(join(DOCS, 'components'), { recursive: true });
mkdirSync(join(DOCS, 'templates'), { recursive: true });

const fence = (code, lang = 'html') => {
  const ticks = code.includes('```') ? '````' : '```';
  return `${ticks}${lang}\n${code}\n${ticks}`;
};
const link = (id) => `[${INDEX.components[id]?.title || id}](${id}.md)`;
const shots = (file, prefix = '../screenshots') => {
  const light = `${prefix}/${file}-light.png`;
  const dark = `${prefix}/${file}-dark.png`;
  return `| Light | Dark |\n| --- | --- |\n| ![${file} light](${light}) | ![${file} dark](${dark}) |`;
};
const banner = `> Generated from [pana-design-system ${TAG}](https://github.com/ultr4nerd/pana-design-system/tree/${TAG}) by \`npm run docs\`. Do not edit by hand.`;

/** Rewrite links inside a component README so they work from docs/components/. */
function rewriteLinks(md, id) {
  return md.replace(/\]\(([^)\s]+)\)/g, (all, href) => {
    if (/^(https?:|#|mailto:)/.test(href)) return all;
    const [path, hash = ''] = href.split('#');
    const anchor = hash ? `#${hash}` : '';
    let m;
    if ((m = path.match(/^\.\.\/([a-z0-9-]+)\/README\.md$/))) return `](${m[1]}.md${anchor})`;
    if (path === 'README.md' || path === '') return `](${id}.md${anchor})`;
    if ((m = path.match(/^\.\.\/\.\.\/templates\/([a-z0-9-]+)\//)))
      return `](../templates/${m[1]}.md)`;
    // Anything else (gallery pages, css, js): link to the source at the pinned tag.
    const resolved = new URL(path, `https://x/design/components/${id}/`).pathname.slice(1);
    return `](${sourceUrl(resolved)}${anchor})`;
  });
}

function componentPage(c) {
  const readmePath = join(DESIGN, 'components', c.id, 'README.md');
  let readme = readFileSync(readmePath, 'utf8');
  readme = readme.replace(/^# .*\n+/, '').replace(/^Gallery: .*\n+/m, '');
  readme = rewriteLinks(readme, c.id)
    .replace(/^(#+) /gm, '#$1 ')
    .trim();

  const usedBy = components.filter((o) => o.requires.includes(c.id)).map((o) => link(o.id));
  const files = [...c.css, ...c.js].map((f) => `[\`${f}\`](${sourceUrl(`design/${f}`)})`);

  const gallery = c.sections
    .map((s) => {
      const parts = [`### ${s.title}${s.page ? ` (\`${s.page}\`)` : ''}`];
      if (s.intro) parts.push(s.intro);
      for (const ex of s.examples) {
        if (s.examples.length > 1 || ex.label !== s.title) parts.push(`#### ${ex.label}`);
        if (ex.note) parts.push(`_${ex.note}_`);
        parts.push(fence(ex.html));
      }
      for (const n of s.notes) parts.push(`> ${n}`);
      return parts.join('\n\n');
    })
    .join('\n\n');

  return `# ${c.title}

${c.summary}.

${banner}

${shots(c.id)}

| | |
| --- | --- |
| Category | ${c.category} |
| Files | ${files.join(', ') || 'none'} |
| Requires | ${c.requires.map(link).join(', ') || 'nothing'} |
| Used by | ${usedBy.join(', ') || 'nothing'} |
| Add to a trick | copy the files above into \`gui/design/\` (see [Getting started](../getting-started.md)) |
| Gallery source | [\`gallery/${c.id}.html\`](${sourceUrl(`design/gallery/${c.id}.html`)}) |

## Spec

${readme}

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

${gallery}
`;
}

for (const c of components) writeFileSync(join(DOCS, 'components', `${c.id}.md`), componentPage(c));

// Templates
for (const t of TEMPLATES) {
  const dir = join(DESIGN, 'templates', t.id);
  const readme = existsSync(join(dir, 'README.md'))
    ? readFileSync(join(dir, 'README.md'), 'utf8')
        .replace(/^# .*\n+/, '')
        .replace(/^(#+) /gm, '#$1 ')
        .trim()
    : '';
  const html = readFileSync(join(dir, 'index.html'), 'utf8');
  const uses = [...new Set([...html.matchAll(/components\/([a-z0-9-]+)\//g)].map((m) => m[1]))];
  const body = `# ${t.title} template (\`${t.id}\`)

A whole screen built only from design system components. Use it as a reference for layout and composition.

${banner}

${shots(`template-${t.id}`)}

| | |
| --- | --- |
| Source | [\`templates/${t.id}/\`](https://github.com/ultr4nerd/pana-design-system/tree/${TAG}/design/templates/${t.id}) |
| Components | ${uses.map((id) => `[${INDEX.components[id]?.title || id}](../components/${id}.md)`).join(', ')} |

${readme ? `## Notes\n\n${readme}\n\n` : ''}## Page markup

${fence(html)}
`;
  writeFileSync(join(DOCS, 'templates', `${t.id}.md`), body);
}

// Tokens
const groups = {};
for (const t of catalog.tokens) (groups[t.group] ||= []).push(t);
const cell = (v) => (v ? `\`${v.replace(/\|/g, '\\|')}\`` : '');
const tokensMd = `# Tokens

Every color, space, radius, font size, shadow and motion value in a trick comes from a \`--pana-*\` custom property defined in [\`css/tokens.css\`](${sourceUrl('design/css/tokens.css')}). Never use a raw hex, px radius or ad-hoc shadow. Theme is set with \`<html data-theme="light|dark">\`; without it the page follows the system.

${banner}

${catalog.tokens.length} tokens in ${Object.keys(groups).length} groups. Values are computed in a browser, so aliases show their final value.

${shots('tokens', 'screenshots')}

${Object.entries(groups)
  .map(
    ([g, list]) => `## ${g}

| Token | Light | Dark |
| --- | --- | --- |
${list.map((t) => `| \`${t.name}\`${t.comment ? `<br><sub>${t.comment.replace(/\|/g, '\\|')}</sub>` : ''} | ${cell(t.light)} | ${t.dark === t.light ? 'same' : cell(t.dark)} |`).join('\n')}
`,
  )
  .join('\n')}
## Base styles

[\`css/base.css\`](${sourceUrl('design/css/base.css')}) styles native elements (headings, paragraphs, links, \`pana-link\`) and layout utilities. See its gallery:

${shots('base', 'screenshots')}
`;
writeFileSync(join(DOCS, 'tokens.md'), tokensMd);

// Index
const index = `# Pana Design System docs

Documentation of every component in the [Pana Design System](https://github.com/ultr4nerd/pana-design-system) **${TAG}** (design version ${RELEASE.design_version}), the UI kit for building Pana tricks.

${banner}

- **[Build a trick, start to finish](build-a-trick.md)**: the one path from an empty folder to a trick on your Pana, UI and backend, with \`npm run new-trick\`, \`trick:add\` and \`trick:check\`
- **[Getting started: build a trick with the design system](getting-started.md)**: the plain HTML/JS path, no build step
- **[Building a trick GUI](frontend.md)**: the SDK, refresh, navigation, deep links, the iframe, security, local mocks
- **[Building a trick backend](backend.md)**: handlers, manifest fields, languages (Python, Rust, …)
- **[Testing a trick](testing.md)**: validation, handlers, logs, the dev loop, Backstage test builds, unit, integration and end-to-end tests, CI, common mistakes
- **[Svelte, Vite and TypeScript tricks](svelte.md)**: a template and \`npm run new-trick\`, compiled to plain JS in \`gui/\`
- [Tokens](tokens.md): ${catalog.tokens.length} \`--pana-*\` custom properties in ${Object.keys(groups).length} groups
- ${components.length} components in ${CATEGORIES.length} categories, below
- ${TEMPLATES.length} full-screen templates: ${TEMPLATES.map((t) => `[${t.title}](templates/${t.id}.md)`).join(', ')}
- A live showcase trick: [\`com.juanelojga.design-showcase/\`](../com.juanelojga.design-showcase/)

Each component page has light and dark screenshots, its files and dependencies, the full spec (when to use it, example, variants, accessibility) and the literal markup of every gallery example.

${CATEGORIES.map(
  (cat) => `## ${cat}

| Component | What it is | Preview |
| --- | --- | --- |
${byCategory(cat)
  .map(
    (c) =>
      `| [${c.title}](components/${c.id}.md) | ${c.summary} | <img src="screenshots/${c.id}-light.png" width="160" alt=""> |`,
  )
  .join('\n')}
`,
).join('\n')}
## Templates

| Template | Preview |
| --- | --- |
${TEMPLATES.map((t) => `| [${t.title}](templates/${t.id}.md) | <img src="screenshots/template-${t.id}-light.png" width="240" alt=""> |`).join('\n')}

## Regenerate

\`\`\`bash
npm install
npx playwright install chromium
npm run all   # screenshots + data/catalog.json, then docs, then the trick
\`\`\`
`;
writeFileSync(join(DOCS, 'README.md'), index);

console.log(
  `Wrote ${components.length} component pages, ${TEMPLATES.length} template pages, tokens.md and README.md.`,
);
