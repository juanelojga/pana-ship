// Python trick backends.
//
//   node scripts/py.mjs sync [--check]   copy pana_trick.py (and its tests) from the template
//                                        into every Python trick; --check only reports drift
//   node scripts/py.mjs typecheck        mypy --strict on every Python trick
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './lib/paths.mjs';
import { SHARED, TEMPLATE, hasUvx, mypy, pythonTricks } from './lib/python.mjs';

const [cmd, flag] = process.argv.slice(2);

if (cmd === 'sync') {
  const stale = [];
  for (const dir of pythonTricks()) {
    if (dir === TEMPLATE || !existsSync(join(dir, SHARED[0]))) continue; // not using the library
    for (const file of SHARED) {
      const src = join(TEMPLATE, file);
      const dest = join(dir, file);
      if (existsSync(dest) && readFileSync(dest).equals(readFileSync(src))) continue;
      stale.push(relative(ROOT, dest));
      if (flag !== '--check') copyFileSync(src, dest);
    }
  }
  if (flag === '--check' && stale.length) {
    console.error(
      `Out of date with ${relative(ROOT, TEMPLATE)}:\n  ${stale.join('\n  ')}\n` +
        'Edit the template copy only, then run: npm run trick:sync-py',
    );
    process.exit(1);
  }
  console.log(
    stale.length ? `Updated:\n  ${stale.join('\n  ')}` : 'Every pana_trick.py copy is up to date.',
  );
} else if (cmd === 'typecheck') {
  if (!hasUvx()) {
    console.error('uvx not found: install uv (https://docs.astral.sh/uv/).');
    process.exit(1);
  }
  let failed = 0;
  for (const dir of pythonTricks()) {
    console.log(`mypy ${relative(ROOT, dir)}`);
    if (mypy(dir) !== 0) failed++;
  }
  if (failed) process.exit(1);
} else {
  console.error('Usage: node scripts/py.mjs sync [--check] | typecheck');
  process.exit(1);
}
