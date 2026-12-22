import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const VENDOR = join(ROOT, 'vendor', 'pana-design-system');
export const DESIGN = join(VENDOR, 'design');
export const DATA = join(ROOT, 'data');
export const DOCS = join(ROOT, 'docs');
export const SHOTS = join(DOCS, 'screenshots');
export const TRICK_ID = 'com.juanelojga.design-showcase';
export const TRICK = join(ROOT, TRICK_ID);

export const RELEASE = JSON.parse(readFileSync(join(VENDOR, 'RELEASE.json'), 'utf8'));
export const INDEX = JSON.parse(readFileSync(join(DESIGN, 'index.json'), 'utf8'));
export const REPO_URL = 'https://github.com/ultr4nerd/pana-design-system';
export const TAG = `v${RELEASE.version}`;
export const sourceUrl = (path) => `${REPO_URL}/blob/${TAG}/${path}`;

export const TEMPLATES = Object.entries(INDEX.galleryReferences)
  .filter(([key]) => key.startsWith('template-'))
  .map(([key, ref]) => ({ id: key.replace('template-', ''), title: ref.title }));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/** Serve a folder on 127.0.0.1 at a free port. Returns { url, close }. */
export function serve(dir) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = normalize(join(dir, path));
    if (!file.startsWith(dir)) {
      res.writeHead(403).end();
      return;
    }
    if (path.endsWith('/')) file = join(file, 'index.html');
    try {
      const body = readFileSync(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((ok) =>
    server.listen(0, '127.0.0.1', () =>
      ok({
        url: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((done) => server.close(done)),
      }),
    ),
  );
}
