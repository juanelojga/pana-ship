// `npm run trick:check`: what validate_trick and the installer check (docs/testing.md §2),
// plus whether manifest.json, the backend, the GUI, the mock and SKILL.md name the same
// handlers. Returns { errors, warnings }; trick.mjs prints them.
import { spawnSync } from 'node:child_process';
import { accessSync, constants, existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { FIELD_TYPES, FILES, namesIn, TODO } from './handlers.mjs';
import { ROOT } from './paths.mjs';

export const ID = /^[a-z0-9]+(\.[a-z0-9-]+)+$/;
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SKIP = /(^|\/)(gui|node_modules|__pycache__|\.mypy_cache|\.ruff_cache)(\/|$)/;

const executable = (file) => {
  try {
    accessSync(file, constants.X_OK);
    return true;
  } catch {
    return false;
  }
};

// Symbolic links are skipped, so a link back up the tree cannot loop.
const walk = (dir, base = dir) =>
  readdirSync(dir).flatMap((f) => {
    const full = join(dir, f);
    if (SKIP.test(relative(base, full))) return [];
    const st = lstatSync(full);
    if (st.isSymbolicLink()) return [];
    return st.isDirectory() ? walk(full, base) : [full];
  });

const git = (...argv) => spawnSync('git', argv, { cwd: ROOT, encoding: 'utf8' });

/**
 * @param {string} dir the trick folder
 * @param {{ strict?: boolean, base?: string }} opts
 *   strict: leftover TODO(trick:add) placeholders are errors, not warnings.
 *   base: the git ref to compare the version with (default origin/release/next).
 */
export function check(dir, { strict = false, base = 'origin/release/next' } = {}) {
  const errors = [];
  const warnings = [];
  const rel = (p) => relative(dir, p);

  // 1. The manifest -----------------------------------------------------------
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(join(dir, FILES.manifest), 'utf8'));
  } catch (e) {
    return { errors: [`manifest.json: ${e.message}`], warnings };
  }
  for (const key of ['id', 'name', 'version'])
    if (!manifest[key]) errors.push(`manifest.json: "${key}" is required`);
  if (manifest.id && !ID.test(manifest.id))
    errors.push(`manifest.json: id "${manifest.id}" must look like com.you.mytrick`);
  if (manifest.id && manifest.id !== basename(dir).replace(/\.beta$/, ''))
    errors.push(`manifest.json: id "${manifest.id}" must equal the folder name "${basename(dir)}"`);
  if (manifest.version && !SEMVER.test(manifest.version))
    errors.push(`manifest.json: version "${manifest.version}" is not x.y.z`);
  const entry = manifest.entrypoint ?? 'gui/index.html';
  if (!existsSync(join(dir, entry)))
    errors.push(`manifest.json: entrypoint ${entry} does not exist (run npm run trick:build)`);

  const scripts = new Set(['install.sh', 'uninstall.sh']);
  for (const section of ['events', 'queries']) {
    for (const [name, def] of Object.entries(manifest[section] ?? {})) {
      const where = `manifest.json: ${section}.${name}`;
      if (!/^[a-z][a-z0-9_]*$/.test(name)) errors.push(`${where}: use lower_snake_case`);
      if (!def.handler) errors.push(`${where}: "handler" is required`);
      else scripts.add(def.handler);
      const fields = section === 'events' ? def.schema : def.params;
      for (const [field, type] of Object.entries(fields ?? {})) {
        if (section === 'events' && !FIELD_TYPES[type])
          errors.push(
            `${where}.schema.${field}: "${type}" is not ${Object.keys(FIELD_TYPES).join(', ')} (unknown types turn validation off)`,
          );
        if (section === 'queries' && type !== 'string')
          errors.push(
            `${where}.params.${field}: query params arrive as strings; declare "string" and convert in the handler`,
          );
      }
      if (section === 'queries' && def.returns && !['object', 'array'].includes(def.returns))
        errors.push(`${where}.returns: "object" or "array"`);
    }
  }
  for (const script of scripts) {
    const file = join(dir, script);
    if (!existsSync(file)) errors.push(`${script} is missing`);
    else if (!executable(file)) errors.push(`${script} is not executable (chmod +x ${script})`);
  }
  if (!existsSync(join(dir, 'SKILL.md'))) errors.push('SKILL.md is missing');

  // 2. Every file names the same handlers -------------------------------------
  const n = namesIn(dir);
  const declared = new Set([...n.events, ...n.queries]);
  const diff = (a, b) => [...a].filter((x) => !b.has(x));
  const both = (label, names, file, hint) => {
    if (names === null) return;
    const has = new Set(names);
    for (const name of diff(declared, has))
      errors.push(`${file}: no ${label} for "${name}" (declared in manifest.json). ${hint}`);
    for (const name of diff(has, declared))
      errors.push(`${file}: "${name}" is not in manifest.json`);
  };
  both(
    '@trick.handler',
    n.backend,
    'backend/',
    'Add it with npm run trick:add, or write the handler.',
  );
  both('line', n.skill, FILES.skill, 'Pana learns what the trick can do from SKILL.md.');
  for (const name of diff(new Set(n.api), declared))
    errors.push(`${FILES.api}: calls "${name}", which is not in manifest.json`);
  if (n.mock !== null) {
    const mock = new Set(n.mock);
    for (const name of diff(mock, declared))
      errors.push(`${FILES.mock}: "${name}" is not in manifest.json`);
    for (const name of n.api.filter((x) => !mock.has(x)))
      errors.push(`${FILES.mock}: the GUI calls "${name}" but the mock does not answer it`);
  }
  if (new Set(n.backend ?? []).size !== (n.backend ?? []).length)
    errors.push('backend/: a handler name is registered twice');

  // 3. Leftovers ---------------------------------------------------------------
  const skill = existsSync(join(dir, 'SKILL.md'))
    ? readFileSync(join(dir, 'SKILL.md'), 'utf8')
    : '';
  const skillName = skill
    .match(/^---[\s\S]*?^name:\s*(\S+)/m)?.[1]
    ?.replace(/^(['"])(.*)\1$/, '$2');
  if (skill && skillName !== manifest.id)
    errors.push(`SKILL.md: frontmatter name "${skillName}" must be the id "${manifest.id}"`);
  const todos = [];
  for (const file of walk(dir)) {
    if (!/\.(json|md|py|sh|ts|svelte|html|css|js)$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    if (/__ID__|__NAME__/.test(text)) errors.push(`${rel(file)}: still has __ID__ or __NAME__`);
    text.split('\n').forEach((line, i) => {
      if (line.includes(TODO)) todos.push(`${rel(file)}:${i + 1}`);
    });
  }
  if (todos.length)
    (strict ? errors : warnings).push(
      `${todos.length} ${TODO} placeholder(s) left to fill in:\n    ${todos.join('\n    ')}`,
    );

  // 4. Version ----------------------------------------------------------------
  // Versions are bumped automatically when a change merges into release/next or main
  // (.github/workflows/bump.yml), so a branch should leave `version` alone.
  // Compare with where this branch left `base`, not its tip, which may have been bumped since.
  const fork = git('merge-base', base, 'HEAD');
  const since = fork.status === 0 ? changedSince(dir, fork.stdout.trim()) : null;
  if (since && since.version !== manifest.version)
    warnings.push(
      `version changed from ${since.version} to ${manifest.version} on this branch: leave it, ` +
        `the bump workflow bumps it when this merges into release/next or main`,
    );

  return { errors, warnings };
}

// Key order does not matter: sort object keys before comparing.
const sorted = (v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(
        Object.keys(v)
          .sort()
          .map((k) => [k, sorted(v[k])]),
      )
    : Array.isArray(v)
      ? v.map(sorted)
      : v;

/**
 * How a trick compares with a git ref. Returns null when the ref or the trick's manifest
 * at that ref does not exist (a new trick), otherwise { version, changed }: the version
 * at the ref, and whether anything that ships to the host changed since, the manifest
 * apart from `version` included.
 * @param {string} dir the trick folder
 * @param {string} base a git ref or commit
 */
export function changedSince(dir, base) {
  const path = relative(ROOT, dir);
  if (git('rev-parse', '--verify', '--quiet', `${base}^{commit}`).status !== 0) return null;
  const old = git('show', `${base}:${path}/manifest.json`);
  if (old.status !== 0) return null;
  let oldManifest;
  try {
    oldManifest = JSON.parse(old.stdout);
  } catch {
    oldManifest = {};
  }
  const manifest = JSON.parse(readFileSync(join(dir, FILES.manifest), 'utf8'));
  // What ships to the host: the files Pana serves or runs, and the manifest itself.
  // `references` holds the skill files SKILL.md sends the agent to.
  const shipped = [
    'gui',
    'backend',
    'SKILL.md',
    'references',
    'scripts',
    'install.sh',
    'uninstall.sh',
  ].map((f) => `${path}/${f}`);
  // Tracked changes, plus new files not yet added to git.
  const filesChanged =
    git('diff', '--quiet', base, '--', ...shipped).status !== 0 ||
    git('ls-files', '--others', '--exclude-standard', '--', ...shipped)
      .stdout.split('\n')
      // Dotfiles (.DS_Store, editor swap files) never ship.
      .some((f) => f && !basename(f).startsWith('.'));
  const withoutVersion = (m) => JSON.stringify(sorted({ ...m, version: undefined }));
  return {
    version: oldManifest.version,
    changed: filesChanged || withoutVersion(oldManifest) !== withoutVersion(manifest),
  };
}
