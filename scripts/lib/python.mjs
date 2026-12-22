// Python trick backends: where they are, the shared pana_trick library, and mypy.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './paths.mjs';

export const TEMPLATE = join(ROOT, 'templates', 'svelte-trick');
/** Files every Python trick gets a copy of; the template's copy is the source. */
export const SHARED = ['backend/pana_trick.py', 'tests/backend/test_pana_trick.py'];

/** Trick folders with a Python backend: the template, root tricks and examples. */
export function pythonTricks() {
  const parents = [ROOT, join(ROOT, 'examples'), join(ROOT, 'templates')];
  return parents
    .flatMap((p) => readdirSync(p, { withFileTypes: true }).map((d) => join(p, d.name)))
    .filter((dir) => !/[/\\](node_modules|vendor)$/.test(dir))
    .filter(
      (dir) =>
        existsSync(join(dir, 'backend')) &&
        readdirSync(join(dir, 'backend')).some((f) => f.endsWith('.py')),
    );
}

export const hasUvx = () => spawnSync('uvx', ['--version'], { stdio: 'ignore' }).status === 0;

/** mypy --strict on one trick's backend/ and tests/backend/, with backend/ importable. */
export function mypy(dir) {
  const targets = ['backend', join('tests', 'backend')].filter((d) => existsSync(join(dir, d)));
  return spawnSync(
    'uvx',
    ['mypy', '--config-file', join(ROOT, 'pyproject.toml'), '--no-error-summary', ...targets],
    { cwd: dir, stdio: 'inherit', env: { ...process.env, MYPYPATH: join(dir, 'backend') } },
  ).status;
}
