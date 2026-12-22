// Vite plugin for Pana tricks written with a build step (Svelte, TypeScript...).
//
// A trick's source lives in <trick>/ui/; `vite build` writes plain HTML, JS and CSS
// to <trick>/gui/, which is what Pana serves and what Backstage installs (it runs
// no build and does not follow submodules, so gui/ is committed).
//
// What it does, and why (see docs/frontend.md and docs/svelte.md):
//  - Builds ui/src/main.ts as an ES module, gui/app.js, that exports start(trick),
//    plus gui/app.css. All paths relative: the trick is served under /tricks/<id>/.
//  - Writes gui/index.html from ui/index.html with the SDK bootstrap inline:
//      import { Trick } from '{{CP_BASE_URL}}/sdk/trick.v3.js';
//    Pana substitutes {{CP_BASE_URL}} only in .html files, so it must stay there.
//  - Copies the design system (css/, fonts/, js/ and only the components you list,
//    plus what they require) into gui/design/ and links them in the documented
//    order: component CSS, app.css, then pana-base.js and component JS.
//  - In dev, serves /design/ straight from the vendored submodule.
import { cpSync, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { DESIGN, INDEX } from '../lib/paths.mjs';

const BASE_JS = ['js/pana-base.js', 'js/pana-icons.js'];
const MARKER = '<!-- pana:design -->';
const DEV_ENTRY = /\s*<script type="module" src="\/src\/main\.ts"><\/script>/;
const TYPES = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.html': 'text/html; charset=utf-8',
};

/** Component ids plus everything they require, in dependency order. */
export function resolveComponents(ids) {
  const out = [];
  const visit = (id, from) => {
    const c = INDEX.components[id];
    if (!c)
      throw new Error(
        `[pana-trick] unknown design component "${id}"${from ? ` (required by ${from})` : ''}. See docs/README.md.`,
      );
    if (out.includes(id)) return;
    c.requires.forEach((r) => visit(r, id));
    out.push(id);
  };
  ids.forEach((id) => visit(id));
  return out;
}

/** The <link> and <script> tags for the design system, relative to gui/. */
export function designTags(ids) {
  const comps = resolveComponents(ids).map((id) => INDEX.components[id]);
  const css = comps.flatMap((c) => c.css);
  const js = [...BASE_JS, ...comps.flatMap((c) => c.js)];
  return {
    css: css.map((f) => `<link rel="stylesheet" href="design/${f}">`),
    js: js.map((f) => `<script src="design/${f}"></script>`),
  };
}

export const SDK_BOOTSTRAP = `<script type="module">
    // Pana substitutes the control-plane placeholder only in .html files, so the SDK import lives here.
    import { Trick } from '{{CP_BASE_URL}}/sdk/trick.v3.js';
    import { start } from './app.js';
    start(Trick({ id: location.pathname.split('/')[2] }));
  </script>`;

/**
 * @param {{ components?: string[] }} options  design system component ids used by the GUI
 * @returns {import('vite').Plugin}
 */
export function panaTrick({ components = [] } = {}) {
  const tags = designTags(components);
  const used = resolveComponents(components);
  let root, outDir;

  return {
    name: 'pana-trick',

    config(_, { command }) {
      const shared = { base: './', publicDir: false };
      if (command !== 'build') return shared;
      return {
        ...shared,
        build: {
          outDir: '../gui',
          emptyOutDir: true,
          target: 'es2022',
          modulePreload: false,
          sourcemap: false,
          rolldownOptions: {
            input: 'src/main.ts',
            preserveEntrySignatures: 'strict',
            output: {
              entryFileNames: 'app.js',
              chunkFileNames: 'chunks/[name]-[hash].js',
              assetFileNames: (info) =>
                (info.names || []).some((n) => n.endsWith('.css'))
                  ? 'app.css'
                  : 'assets/[name]-[hash][extname]',
            },
          },
        },
      };
    },

    configResolved(config) {
      root = config.root;
      outDir = resolve(root, config.build.outDir);
      if (config.command === 'build' && resolve(root, '..', 'gui') !== outDir) {
        throw new Error(`[pana-trick] build.outDir must be ../gui, got ${outDir}`);
      }
    },

    // Dev: serve design/ from the pinned design system.
    configureServer(server) {
      server.middlewares.use('/design', (req, res, next) => {
        const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        const file = join(DESIGN, path);
        if (!file.startsWith(DESIGN) || !existsSync(file) || !statSync(file).isFile())
          return next();
        res.setHeader('content-type', TYPES[extname(file)] || 'application/octet-stream');
        res.end(readFileSync(file));
      });
    },

    // Dev: the design tags go where the marker is; main.ts mounts with the mock SDK.
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes(MARKER))
          throw new Error(`[pana-trick] ui/index.html needs a ${MARKER} line in <head>`);
        return html.replace(MARKER, [...tags.css, ...tags.js].join('\n  '));
      },
    },

    // Build: write gui/index.html with app.css and the inline SDK bootstrap.
    generateBundle(_, bundle) {
      let html = readFileSync(join(root, 'index.html'), 'utf8');
      if (!html.includes(MARKER))
        throw new Error(`[pana-trick] ui/index.html needs a ${MARKER} line in <head>`);
      if (!DEV_ENTRY.test(html))
        throw new Error(
          '[pana-trick] ui/index.html must load <script type="module" src="/src/main.ts"></script>',
        );
      const hasCss = Object.keys(bundle).includes('app.css');
      html = html
        .replace(
          MARKER,
          [
            ...tags.css,
            ...(hasCss ? ['<link rel="stylesheet" href="app.css">'] : []),
            ...tags.js,
          ].join('\n  '),
        )
        .replace(DEV_ENTRY, '')
        .replace('</body>', `  ${SDK_BOOTSTRAP}\n</body>`)
        .replace(
          /^(<!doctype html>)/i,
          '$1\n<!-- Built from ../ui/ by `npm run trick:build`. Do not edit: change ui/ and rebuild. -->',
        );
      this.emitFile({ type: 'asset', fileName: 'index.html', source: html });
    },

    // Build: vendor the design system and check the output Pana will serve.
    closeBundle() {
      if (!outDir || !existsSync(join(outDir, 'index.html'))) return;
      const dest = join(outDir, 'design');
      for (const dir of ['css', 'fonts', 'js'])
        cpSync(join(DESIGN, dir), join(dest, dir), { recursive: true });
      for (const f of ['VERSION', 'README.md'])
        if (existsSync(join(DESIGN, f))) cpSync(join(DESIGN, f), join(dest, f));
      for (const id of used)
        cpSync(join(DESIGN, 'components', id), join(dest, 'components', id), { recursive: true });

      const html = readFileSync(join(outDir, 'index.html'), 'utf8');
      if (!html.includes("from '{{CP_BASE_URL}}/sdk/trick.v3.js'"))
        throw new Error('[pana-trick] gui/index.html lost the SDK import');
      const app = readFileSync(join(outDir, 'app.js'), 'utf8');
      if (app.includes('{{'))
        throw new Error(
          '[pana-trick] gui/app.js contains "{{": placeholders are only substituted in .html',
        );
      if (!/export\s*\{[^}]*\bstart\b/.test(app))
        throw new Error('[pana-trick] gui/app.js must export start(trick)');
    },
  };
}
