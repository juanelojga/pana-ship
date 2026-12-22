// Tricks with a Svelte + Vite + TypeScript GUI (docs/svelte.md).
//
//   npm run new-trick -- com.you.mytrick "My trick" [--dir .] [--description "..."] [--claude-launch]
//   npm run trick:add -- <trick folder> event|query <name> [--field key:type ...] [--returns object|array] [--no-gui]
//   npm run trick:add -- <trick folder> component <id> [<id> ...]
//   npm run trick:remove -- <trick folder> event|query <name>   the inverse of trick:add
//   npm run trick:check -- <trick folder> [--strict] [--base origin/release/next]
//   npm run trick:bump -- <trick folder> [patch|minor|major]
//   npm run trick:bump -- --changed-since <ref> [patch|minor|major]   every trick changed since <ref>
//   npm run trick:dev -- <trick folder> [--port 5173]     ui/ with the mock SDK
//   npm run trick:build -- <trick folder>                 svelte-check, then ui/ → gui/
//   npm run trick:test -- <trick folder>                  vitest + backend tests
//   npm run trick:preview -- <trick folder> [--port 8766] built gui/ served like Pana, real handlers
//   npm run trick:verify -- <trick folder>                check --strict, lint, rebuild, fails if gui/ was stale
//
// <trick folder> is a path (examples/com.example.svelte-notes) or an id at the repo root.
import { spawn, spawnSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, relative, resolve } from 'node:path';
import { ROOT } from './lib/paths.mjs';
import { changedSince, check, ID } from './lib/check.mjs';
import {
  camel,
  FILES,
  insertAbove,
  NAME,
  namesIn,
  parseFields,
  pascal,
  pythonClash,
  snippets,
} from './lib/handlers.mjs';
import { INDEX } from './lib/paths.mjs';
import { mypy } from './lib/python.mjs';

const TEMPLATE = join(ROOT, 'templates', 'svelte-trick');
const BIN = join(ROOT, 'node_modules', '.bin');
const [cmd, ...rest] = process.argv.slice(2);
// --field may repeat. These flags take no value.
const BOOLEAN = new Set(['strict', 'no-gui', 'claude-launch']);
const flags = { field: [] };
const args = [];
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith('--')) args.push(rest[i]);
  else if (BOOLEAN.has(rest[i].slice(2))) flags[rest[i].slice(2)] = true;
  else if (rest[i] === '--field') {
    const spec = rest[++i];
    if (spec === undefined || spec.startsWith('--')) {
      console.error('--field needs a value, like --field text:string');
      process.exit(1);
    }
    flags.field.push(spec);
  } else flags[rest[i].slice(2)] = rest[++i];
}

function die(msg) {
  console.error(msg);
  process.exit(1);
}

function trickDir(arg) {
  if (!arg) die(`Usage: npm run trick:${cmd} -- <trick folder>`);
  for (const dir of [resolve(process.cwd(), arg), resolve(ROOT, arg)]) {
    if (existsSync(join(dir, 'manifest.json')) && existsSync(join(dir, 'ui', 'vite.config.ts')))
      return dir;
  }
  die(`${arg}: not a Svelte trick folder (needs manifest.json and ui/vite.config.ts)`);
}

// Every trick folder: <id>/ at the repo root and examples/<id>/, Svelte or plain JS.
function allTricks() {
  return [ROOT, join(ROOT, 'examples')].flatMap((parent) =>
    readdirSync(parent)
      .filter((f) => ID.test(f) && existsSync(join(parent, f, 'manifest.json')))
      .map((f) => join(parent, f)),
  );
}

// Bumps every trick in dirs, or none: each version is checked before any manifest is written.
function bumpVersions(dirs, part) {
  const at = ['major', 'minor', 'patch'].indexOf(part);
  const bumps = dirs.map((dir) => {
    const file = join(dir, FILES.manifest);
    const text = readFileSync(file, 'utf8');
    const manifest = JSON.parse(text);
    const m = /^(\d+)\.(\d+)\.(\d+)(-.+)?$/.exec(manifest.version ?? '');
    if (!m) die(`${relative(ROOT, file)}: version "${manifest.version}" is not x.y.z`);
    const v = m.slice(1, 4).map(Number);
    // A prerelease comes before its release: 1.2.0-rc.1 bumps to 1.2.0 when every part below
    // the one bumped is already 0 (semver, as npm version does it).
    if (!(m[4] && v.slice(at + 1).every((x) => x === 0))) v[at]++;
    v.fill(0, at + 1);
    return { file, text, manifest, next: v.join('.') };
  });
  for (const { file, text, manifest, next } of bumps) {
    writeFileSync(file, text.replace(/("version"\s*:\s*")[^"]*"/, `$1${next}"`));
    console.log(`${manifest.id}: ${manifest.version} → ${next}`);
  }
}

function run(bin, argv, opts = {}) {
  const r = spawnSync(bin, argv, { stdio: 'inherit', ...opts });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const viteOpts = (dir) => ({
  root: join(dir, 'ui'),
  configFile: join(dir, 'ui', 'vite.config.ts'),
});

async function build(dir) {
  console.log(`Type-checking ${relative(ROOT, dir)}/ui`);
  run(join(BIN, 'svelte-check'), [
    '--workspace',
    join(dir, 'ui'),
    '--tsconfig',
    join(dir, 'ui', 'tsconfig.json'),
    '--fail-on-warnings',
  ]);
  const { build: viteBuild } = await import('vite');
  await viteBuild({ ...viteOpts(dir), logLevel: 'info' });
  console.log(`Built ${relative(ROOT, join(dir, 'gui'))}/. Commit it: Pana serves gui/ as is.`);
}

// ESLint and Prettier on ui/ (root configs), Ruff and mypy on the Python backend and tests.
function lint(dir) {
  const rel = relative(ROOT, dir);
  console.log(`Linting ${rel}`);
  run(join(BIN, 'eslint'), [join(rel, 'ui')], { cwd: ROOT });
  run(join(BIN, 'prettier'), ['--check', join(rel, 'ui')], { cwd: ROOT });
  const py = ['backend', 'tests'].map((d) => join(rel, d)).filter((d) => existsSync(join(ROOT, d)));
  if (!py.length) return;
  if (spawnSync('uvx', ['--version'], { stdio: 'ignore' }).status !== 0) {
    console.warn('uvx not found: skipping Ruff (install uv: https://docs.astral.sh/uv/).');
    return;
  }
  run('uvx', ['ruff', 'check', ...py], { cwd: ROOT });
  run('uvx', ['ruff', 'format', '--check', ...py], { cwd: ROOT });
  if (mypy(dir) !== 0) process.exit(1);
}

function runCheck(dir, opts) {
  const { errors, warnings } = check(dir, opts);
  for (const w of warnings) console.warn(`warning: ${w}`);
  for (const e of errors) console.error(`error: ${e}`);
  if (errors.length)
    die(`${relative(ROOT, dir)}: ${errors.length} problem(s). See docs/build-a-trick.md.`);
  console.log(`${relative(ROOT, dir)}: manifest, handlers and SKILL.md agree.`);
}

// Prettier and Ruff format on the files trick:add touched, so the diff is the real change.
function format(dir, files) {
  const js = files.filter((f) => /\.(ts|json|md)$/.test(f)).map((f) => join(dir, f));
  if (js.length)
    spawnSync(join(BIN, 'prettier'), ['--write', '--log-level', 'warn', ...js], {
      stdio: 'inherit',
    });
  const py = files.filter((f) => f.endsWith('.py')).map((f) => join(dir, f));
  if (py.length && spawnSync('uvx', ['--version'], { stdio: 'ignore' }).status === 0)
    spawnSync('uvx', ['ruff', 'format', '--quiet', ...py], { stdio: 'inherit', cwd: ROOT });
}

// Adds `<id>-dev` and `<id>-preview` to .claude/launch.json, at free ports.
function addLaunchEntries(dest, id) {
  const file = join(ROOT, '.claude', 'launch.json');
  const launch = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8'))
    : { version: '0.0.1', configurations: [] };
  const used = new Set(launch.configurations.map((c) => c.port));
  const free = (from) => {
    let p = from;
    while (used.has(p)) p += 2;
    used.add(p);
    return p;
  };
  const folder = relative(ROOT, dest);
  for (const [kind, from] of [
    ['dev', 5173],
    ['preview', 8766],
  ]) {
    const name = `${id}-${kind}`;
    if (launch.configurations.some((c) => c.name === name)) continue;
    const port = free(from);
    launch.configurations.push({
      name,
      runtimeExecutable: 'npm',
      runtimeArgs: ['run', `trick:${kind}`, '--', folder, '--port', String(port)],
      port,
    });
  }
  mkdirSync(join(ROOT, '.claude'), { recursive: true });
  writeFileSync(file, JSON.stringify(launch, null, 2) + '\n');
  console.log(`Added ${id}-dev and ${id}-preview to .claude/launch.json.`);
}

const commands = {
  async new() {
    const [id, name = id?.split('.').pop()] = args;
    if (!id || !/^[a-z0-9]+(\.[a-z0-9-]+)+$/.test(id))
      die(
        'Usage: npm run new-trick -- com.you.mytrick "My trick" [--dir .] [--description "..."] [--claude-launch]',
      );
    const dest = resolve(ROOT, flags.dir || '.', id);
    if (existsSync(dest)) die(`${relative(ROOT, dest)} already exists`);
    cpSync(TEMPLATE, dest, {
      recursive: true,
      filter: (src) =>
        !/[/\\](gui|node_modules|__pycache__|\.mypy_cache|\.ruff_cache)([/\\]|$)/.test(
          relative(TEMPLATE, src).replace(/^/, '/'),
        ),
    });
    const walk = (d) =>
      readdirSync(d).flatMap((f) =>
        statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)],
      );
    for (const file of walk(dest)) {
      const text = readFileSync(file, 'utf8');
      if (text.includes('__ID__') || text.includes('__NAME__')) {
        // The id is safe everywhere (checked above); the name is escaped for where it lands.
        const ext = extname(file);
        const safeName =
          ext === '.json'
            ? JSON.stringify(name).slice(1, -1)
            : ext === '.html'
              ? name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
              : name;
        writeFileSync(
          file,
          text.replaceAll('__ID__', id).replaceAll('__NAME__', () => safeName),
        );
      }
      if (file.endsWith('.sh')) chmodSync(file, 0o755);
    }
    if (flags.description) {
      const skill = join(dest, 'SKILL.md');
      // Always a quoted YAML string, so a colon, a # or "null" stays text.
      const oneLine = JSON.stringify(flags.description.replace(/\s+/g, ' ').trim());
      writeFileSync(
        skill,
        readFileSync(skill, 'utf8').replace(/^description:.*$/m, () => `description: ${oneLine}`),
      );
    }
    // A long id or name can push a line past Prettier's width.
    spawnSync(
      join(BIN, 'prettier'),
      ['--write', '--log-level', 'warn', join(dest, 'ui'), join(dest, 'manifest.json')],
      {
        stdio: 'inherit',
        cwd: ROOT,
      },
    );
    console.log(`Created ${relative(ROOT, dest)}/`);
    await build(dest);
    if (flags['claude-launch']) addLaunchEntries(dest, id);
    const f = relative(ROOT, dest);
    console.log(`
It starts as the sample notes trick. Next (docs/build-a-trick.md):
  npm run trick:add -- ${f} event item_added --field text:string   one per event and query
  npm run trick:add -- ${f} component checkbox                      design components the GUI uses
  npm run trick:remove -- ${f} event note_added                     remove the sample (§3), then what it lists
  npm run trick:dev -- ${f}                                         the GUI with the mock SDK
  npm run trick:preview -- ${f}                                     the built GUI with real handlers
  npm run trick:test -- ${f}
  npm run trick:check -- ${f}
Backstage installs trick folders at the root of the repo it watches (docs/build-a-trick.md §10).`);
  },

  async dev() {
    const dir = trickDir(args[0]);
    const { createServer: viteServer } = await import('vite');
    const server = await viteServer({
      ...viteOpts(dir),
      server: { port: Number(flags.port) || 5173, host: '127.0.0.1' },
    });
    await server.listen();
    server.printUrls();
    console.log(
      'Mock SDK: localStorage.mockMode = empty | error | slow, mock.add("text") in the console.',
    );
  },

  async build() {
    await build(trickDir(args[0]));
  },

  async test() {
    const dir = trickDir(args[0]);
    run(join(BIN, 'vitest'), ['run', '--root', join(dir, 'ui')]);
    if (existsSync(join(dir, 'tests', 'run.sh'))) run('bash', [join(dir, 'tests', 'run.sh')]);
  },

  async add() {
    const dir = trickDir(args[0]);
    const [, kind, ...names] = args;
    if (kind === 'component') return addComponents(dir, names);
    const name = names[0];
    if (!['event', 'query'].includes(kind) || !name)
      die(
        'Usage: npm run trick:add -- <trick folder> event|query <name> [--field key:type ...] [--returns object|array] [--no-gui]\n' +
          '       npm run trick:add -- <trick folder> component <id> [<id> ...]',
      );
    if (!NAME.test(name)) die(`"${name}": use lower_snake_case, like item_added or list_items`);
    let fields;
    try {
      fields = parseFields(flags.field);
    } catch (e) {
      die(e.message);
    }
    const returns = flags.returns ?? 'object';
    if (!['object', 'array'].includes(returns)) die('--returns is object or array');
    const n = namesIn(dir);
    if ([...n.events, ...n.queries, ...(n.backend ?? [])].includes(name))
      die(`"${name}" already exists in this trick`);
    const appPy = join(dir, 'backend', 'app.py');
    const clash = pythonClash(name, existsSync(appPy) ? readFileSync(appPy, 'utf8') : null);
    if (clash) die(`${clash}: pick another name`);
    const apiTs = join(dir, FILES.api);
    // Only the members of the object createApi returns: from its `return {` to the pana:api marker.
    const apiBody = existsSync(apiTs)
      ? (/createApi[\s\S]*?return\s*\{([\s\S]*?)pana:api\b/.exec(
          readFileSync(apiTs, 'utf8'),
        )?.[1] ?? '')
      : '';
    if (!flags['no-gui'] && new RegExp(`^\\s*${camel(name)}\\s*:`, 'm').test(apiBody))
      die(`${FILES.api} already has a member ${camel(name)}: pick another name`);

    const code = snippets(kind, name, fields, returns);
    const touched = [];
    const manual = [];
    const edit = (file, marker, text) => {
      if (!text) return;
      const path = join(dir, file);
      const before = existsSync(path) ? readFileSync(path, 'utf8') : null;
      const after = before === null ? null : insertAbove(before, marker, text);
      if (after === null) {
        manual.push(`--- ${file} (no "pana:${marker}" marker: paste it yourself)\n${text}`);
        return;
      }
      writeFileSync(path, after);
      if (!touched.includes(file)) touched.push(file);
    };

    const manifestPath = join(dir, FILES.manifest);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    manifest[code.manifest.section] = {
      ...manifest[code.manifest.section],
      [name]: code.manifest.entry,
    };
    writeFileSync(manifestPath, manifestJson(manifest));
    touched.push(FILES.manifest);

    edit('backend/app.py', 'handlers', code.backend);
    if (!flags['no-gui']) {
      edit(FILES.api, 'types', code.types);
      edit(FILES.api, 'api', code.api);
    }
    edit(FILES.mock, kind === 'event' ? 'mock-event' : 'mock-query', code.mock);
    edit(FILES.skill, 'handlers', code.skill);
    edit(FILES.tests, 'tests', code.tests);
    format(dir, touched);

    console.log(`Added ${kind} ${name} to:\n  ${touched.join('\n  ')}`);
    if (!flags['no-gui'])
      console.log(
        `The GUI calls it as api.${camel(name)}(${code.sampleTs ? `{ ${code.sampleTs} }` : ''}).`,
      );
    if (manual.length) console.log(`\n${manual.join('\n')}`);
    console.log(
      `\nNow fill in each TODO(trick:add): the handler in backend/app.py, the mock, the SKILL.md line and the test.\n` +
        `npm run trick:check -- ${relative(ROOT, dir)} lists what is left.`,
    );
  },

  // The inverse of `trick:add <kind> <name>`. Works on trick:add stubs and on hand-written
  // handlers such as the template's notes sample. What it cannot remove safely (uses in the
  // GUI, the store, other tests), it lists for you to remove by hand.
  async remove() {
    const dir = trickDir(args[0]);
    const [, kind, name] = args;
    if (!['event', 'query'].includes(kind) || !name || args.length > 3)
      die('Usage: npm run trick:remove -- <trick folder> event|query <name>');
    if (!NAME.test(name)) die(`"${name}": a handler name is lower_snake_case`);
    const section = kind === 'event' ? 'events' : 'queries';
    const otherKind = kind === 'event' ? 'query' : 'event';
    const manifestPath = join(dir, FILES.manifest);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    if (manifest[kind === 'event' ? 'queries' : 'events']?.[name])
      die(
        `"${name}" is a ${otherKind} in manifest.json: npm run trick:remove -- ${args[0]} ${otherKind} ${name}`,
      );
    const n = namesIn(dir);
    const testsPath = join(dir, FILES.tests);
    const quoted = new RegExp(`["']${name}["']`);
    if (
      ![n.events, n.queries, n.backend, n.api, n.mock, n.skill].some((l) => l?.includes(name)) &&
      !(existsSync(testsPath) && quoted.test(readFileSync(testsPath, 'utf8')))
    )
      die(`"${name}" is not in this trick`);

    const touched = [];
    const update = (file, fn) => {
      const path = join(dir, file);
      if (!existsSync(path)) return;
      const before = readFileSync(path, 'utf8');
      const after = fn(before);
      if (after === before) return;
      writeFileSync(path, after);
      if (!touched.includes(file)) touched.push(file);
    };

    if (manifest[section]?.[name]) {
      delete manifest[section][name];
      writeFileSync(manifestPath, manifestJson(manifest));
      touched.push(FILES.manifest);
    }
    // After this removal: a test that runs only these (or unknown) handlers can go.
    const remaining = new Set([
      ...Object.keys(manifest.events ?? {}),
      ...Object.keys(manifest.queries ?? {}),
    ]);

    const gone = [name]; // identifiers that should no longer appear anywhere
    const backendDir = join(dir, FILES.backend);
    if (existsSync(backendDir))
      for (const f of readdirSync(backendDir).filter(
        (f) => f.endsWith('.py') && f !== 'pana_trick.py',
      ))
        update(`${FILES.backend}/${f}`, (t) =>
          removePyHandler(t, name, (fn) => gone.includes(fn) || gone.push(fn)),
        );

    // api.ts: the member of createApi's object that calls the handler, whatever its key.
    const members = []; // the removed api.ts members
    update(FILES.api, (t) => {
      const call = new RegExp(`trick\\.(?:query|sendEvent)\\b[^(]*\\(\\s*['"]${name}['"]`);
      const { text, removed } = removeMembers(
        t,
        (lines) => {
          const ret = lines.findIndex(
            (l, i) => /\breturn\s*\{/.test(l) && /createApi/.test(lines.slice(0, i).join('\n')),
          );
          return [ret < 0 ? -1 : ret + 1, lines.findIndex((l) => /pana:api\b/.test(l))];
        },
        (key, block) => call.test(block),
      );
      members.push(...removed.map((r) => r.key));
      const reply = `${pascal(name)}Reply`;
      if (!removed.some((r) => r.block.includes(reply))) return text;
      gone.push(reply);
      // Keep the type while anything else in ui/src still uses it.
      if (new RegExp(`\\b${reply}\\b`).test(text.replace(declaration(reply), ''))) return text;
      if (uiUses(dir, reply)) return text;
      return text.replace(declaration(reply), '');
    });

    // The mock: a key of the `query` or `event` map inside `handlers`, never a key nested
    // deeper (a property some other handler returns).
    update(FILES.mock, (t) => {
      for (const map of ['query', 'event'])
        t = removeMembers(
          t,
          (lines) => mapBody(lines, map),
          (key) => key === name,
        ).text;
      return t;
    });

    update(FILES.skill, (t) => {
      const lines = t.split('\n');
      const at = lines.findIndex((l) =>
        new RegExp(`^\\s*[-*]\\s+(?:Event|Query) \`${name}\``).test(l),
      );
      if (at < 0) return t;
      let end = at + 1;
      while (end < lines.length && /^\s+\S/.test(lines[end])) end++; // a wrapped line
      lines.splice(at, end - at);
      return lines.join('\n');
    });

    update(FILES.tests, (t) => removeTests(t, name, remaining));
    format(dir, touched);

    console.log(
      touched.length
        ? `Removed ${kind} ${name} from:\n  ${touched.join('\n  ')}`
        : `Nothing to remove for ${kind} ${name}.`,
    );
    const left = mentions(dir, gone, members);
    const lint = ruffCheck(
      dir,
      touched.filter((f) => f.endsWith('.py')),
    );
    if (left.length || lint) {
      const used = [...new Set([...gone, ...members])].filter((w) =>
        left.some((l) => new RegExp(`\\b${w}\\b`).test(l)),
      );
      console.log(`\nRemove by hand${used.length ? ` (${used.join(', ')} still used)` : ''}:`);
      if (left.length) console.log(`  ${left.join('\n  ')}`);
      if (lint) console.log(lint.replace(/^/gm, '  '));
    }
    console.log(`\nnpm run trick:check -- ${relative(ROOT, dir)} checks the six files agree.`);
  },

  async check() {
    const dir = trickDir(args[0]);
    runCheck(dir, { strict: !!flags.strict, base: flags.base });
  },

  // Versions are bumped on merge by .github/workflows/bump.yml, which runs --changed-since.
  async bump() {
    const bySince = 'changed-since' in flags;
    const since = flags['changed-since'];
    const part = (bySince ? args[0] : args[1]) ?? 'patch';
    if (!['major', 'minor', 'patch'].includes(part))
      die(
        'Usage: npm run trick:bump -- <trick folder> [patch|minor|major]\n' +
          '       npm run trick:bump -- --changed-since <ref> [patch|minor|major]',
      );
    if (!bySince) return bumpVersions([trickDir(args[0])], part);
    // An unknown ref (empty, or the all-zero SHA of a new branch) would bump nothing quietly.
    const ref = spawnSync('git', ['rev-parse', '--verify', '--quiet', `${since}^{commit}`], {
      cwd: ROOT,
    });
    if (!since || ref.status !== 0) die(`--changed-since: "${since ?? ''}" is not a commit`);
    // A trick that is new since the ref keeps the version it was created with.
    const changed = allTricks().filter((dir) => changedSince(dir, since)?.changed);
    bumpVersions(changed, part);
    if (!changed.length) console.log(`No trick changed since ${since}.`);
  },

  // Fails when the gui/ on disk was stale, so it works before the first commit too.
  // In CI the checkout is clean, so the gui/ on disk is the committed one.
  async verify() {
    const dir = trickDir(args[0]);
    runCheck(dir, { strict: true, base: flags.base });
    lint(dir);
    const gui = relative(ROOT, join(dir, 'gui'));
    const before = snapshot(join(dir, 'gui'));
    await build(dir);
    const stale = diffSnapshots(before, snapshot(join(dir, 'gui')));
    if (stale.length)
      die(
        `${gui}/ was out of date with ui/ and has been rebuilt. Commit it with ui/:\n  ` +
          stale.join('\n  '),
      );
    const r = spawnSync('git', ['status', '--porcelain', '--', gui], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    if (r.stdout.trim()) console.warn(`${gui}/ matches ui/ but is not committed yet: commit both.`);
    else console.log(`${gui}/ matches ui/.`);
  },

  async preview() {
    const dir = trickDir(args[0]);
    const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
    const id = manifest.id;
    const gui = join(dir, 'gui');
    if (!existsSync(join(gui, 'index.html'))) die('No gui/index.html: run trick:build first');
    const data = join(tmpdir(), `pana-preview-${id}`);
    mkdirSync(data, { recursive: true });
    const env = {
      ...process.env,
      TRICK_ID: id,
      TRICK_APP_SUPPORT: data,
      TRICK_CALLER_ROLE: 'owner',
    };
    if (existsSync(join(dir, 'install.sh')))
      run('bash', [join(dir, 'install.sh')], { cwd: dir, env });
    const port = Number(flags.port) || 8766;
    const origin = `http://127.0.0.1:${port}`;

    const handlerRun = (handler, extra) =>
      new Promise((ok) => {
        const child = spawn('bash', [join(dir, handler)], {
          cwd: dir,
          env: { ...env, ...extra },
          timeout: 30_000,
        });
        let out = '';
        let err = '';
        child.stdout.on('data', (d) => (out += d));
        child.stderr.on('data', (d) => (err += d));
        child.on('close', (code) => {
          if (err) process.stderr.write(err);
          try {
            ok(code === 0 ? [200, JSON.parse(out)] : [500, { error: `handler exited ${code}` }]);
          } catch {
            ok([500, { error: 'handler printed invalid JSON' }]);
          }
        });
      });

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
    const json = (res, status, body) =>
      res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    const prefix = `/tricks/${id}/`;
    // Param and payload keys become TRICK_PARAM_<KEY> / TRICK_PAYLOAD_<KEY> env names.
    const ENV_KEY = /^\w+$/;

    createServer(async (req, res) => {
      try {
        await respond(req, res);
      } catch (error) {
        console.error(error);
        if (!res.headersSent) json(res, 500, { error: 'preview server error' });
        else res.end();
      }
    }).listen(port, '127.0.0.1', () => {
      console.log(`Preview of the built gui/: ${origin}${prefix}?theme=light`);
      console.log(`Handlers run for real, with data in ${data}`);
      const [event, def] = Object.entries(manifest.events ?? {})[0] ?? [];
      if (event) {
        const SAMPLE = { string: 'hi', integer: 1, number: 1.5, boolean: true };
        const body = Object.fromEntries(
          Object.entries(def.schema ?? {}).map(([k, t]) => [k, SAMPLE[t] ?? '']),
        );
        console.log(
          `Send an event like the agent would: curl -X POST -d '${JSON.stringify(body)}' ${origin}${prefix}_api/events/${event}`,
        );
      }
    });

    async function respond(req, res) {
      const url = new URL(req.url, origin);
      if (url.pathname === '/') return res.writeHead(302, { location: prefix }).end();
      if (url.pathname === '/sdk/trick.v3.js')
        return res.writeHead(200, { 'content-type': 'text/javascript' }).end(PREVIEW_SDK);
      if (!url.pathname.startsWith(prefix)) return res.writeHead(404).end('not found');
      const sub = url.pathname.slice(prefix.length);

      const api = sub.match(/^_api\/(queries|events)\/([\w-]+)$/);
      if (api) {
        const [, kind, name] = api;
        const def = manifest[kind]?.[name];
        if (!def)
          return json(res, 404, {
            error: `unknown ${kind === 'queries' ? 'query' : 'event'} ${name}`,
          });
        const extra = {};
        if (kind === 'queries') {
          extra.TRICK_QUERY = name;
          for (const [k, v] of url.searchParams) {
            if (!ENV_KEY.test(k) || v.includes('\0'))
              return json(res, 400, { error: `bad param ${JSON.stringify(k)}` });
            extra[`TRICK_PARAM_${k.toUpperCase()}`] = v;
          }
        } else {
          if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
          let body = '';
          for await (const chunk of req) body += chunk;
          let payload;
          try {
            payload = JSON.parse(body || '{}');
          } catch {
            return json(res, 400, { error: 'bad JSON' });
          }
          if (!payload || typeof payload !== 'object' || Array.isArray(payload))
            return json(res, 400, { error: 'the payload must be a JSON object' });
          const badKey = Object.keys(payload).find((k) => !ENV_KEY.test(k));
          if (badKey !== undefined)
            return json(res, 400, { error: `bad payload key ${JSON.stringify(badKey)}` });
          const missing = Object.keys(def.schema || {}).filter((k) => !(k in payload));
          if (missing.length) return json(res, 400, { error: `missing ${missing.join(', ')}` });
          extra.TRICK_EVENT = name;
          for (const [k, v] of Object.entries(payload))
            extra[`TRICK_PAYLOAD_${k.toUpperCase()}`] = JSON.stringify(v);
        }
        const [status, out] = await handlerRun(def.handler, extra);
        console.log(`${kind === 'queries' ? 'query' : 'event'} ${name} → ${status}`);
        return json(res, status, out);
      }

      let file = normalize(join(gui, sub || 'index.html'));
      if (!file.startsWith(gui)) return res.writeHead(403).end();
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file)) return res.writeHead(404).end('not found');
      let body = readFileSync(file);
      // Like Pana: {{CP_BASE_URL}} is substituted in .html files only.
      if (extname(file) === '.html')
        body = body.toString('utf8').replaceAll('{{CP_BASE_URL}}', `http://${req.headers.host}`);
      res
        .writeHead(200, {
          'content-type': TYPES[extname(file)] || 'application/octet-stream',
          'cache-control': 'no-cache',
        })
        .end(body);
    }
  },
};

// Every file under dir, relative path → contents. Missing dir → empty map. Skips dotfiles
// (.DS_Store and the like): the build empties gui/ and never writes one.
function snapshot(dir) {
  const files = new Map();
  if (!existsSync(dir)) return files;
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      if (f.startsWith('.')) continue;
      const full = join(d, f);
      if (statSync(full).isDirectory()) walk(full);
      else files.set(relative(dir, full), readFileSync(full));
    }
  };
  walk(dir);
  return files;
}

// The paths added, removed or changed between two snapshots.
function diffSnapshots(a, b) {
  const paths = new Set([...a.keys(), ...b.keys()]);
  return [...paths].filter((p) => !a.has(p) || !b.has(p) || !a.get(p).equals(b.get(p))).sort();
}

// A JSON value on one line, with spaces inside objects: { "a": 1, "b": {} }.
function oneLine(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const pairs = Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${oneLine(v)}`);
    return pairs.length ? `{ ${pairs.join(', ')} }` : '{}';
  }
  return JSON.stringify(value);
}

// manifest.json in the template's style: one line per event and query.
function manifestJson(manifest) {
  const lines = Object.entries(manifest).map(([key, value]) => {
    if ((key === 'events' || key === 'queries') && value && typeof value === 'object') {
      const entries = Object.entries(value).map(
        ([name, def]) => `    ${JSON.stringify(name)}: ${oneLine(def)}`,
      );
      if (!entries.length) return `  ${JSON.stringify(key)}: {}`;
      return `  ${JSON.stringify(key)}: {\n${entries.join(',\n')}\n  }`;
    }
    return `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`;
  });
  return `{\n${lines.join(',\n')}\n}\n`;
}

// --- trick:remove ------------------------------------------------------------------------

const indentOf = (line) => line.length - line.trimStart().length;

// Removes the function registered with @trick.handler("name"), with the comment right above
// it. When one function serves several handlers, only that decorator goes. onRemove gets the
// name of a function it removes, so its callers can be listed.
function removePyHandler(text, name, onRemove = () => {}) {
  const lines = text.split('\n');
  const at = lines.findIndex((l) =>
    new RegExp(`^@trick\\.handler\\(\\s*["']${name}["']\\s*\\)\\s*$`).test(l),
  );
  if (at < 0) return text;
  let def = at;
  while (def < lines.length && !/^(?:async\s+)?def\s/.test(lines[def])) def++;
  let start = at;
  while (start > 0 && lines[start - 1].startsWith('@')) start--;
  if (lines.slice(start, def).filter((l) => l.startsWith('@trick.handler(')).length > 1) {
    lines.splice(at, 1);
    return lines.join('\n');
  }
  while (start > 0 && lines[start - 1].startsWith('#') && !/pana:/.test(lines[start - 1])) start--;
  let end = def;
  while (end < lines.length && !/:\s*(?:#.*)?$/.test(lines[end])) end++; // a signature over several lines
  end++;
  while (end < lines.length && (!lines[end].trim() || /^\s/.test(lines[end]))) end++;
  const fn = /^(?:async\s+)?def\s+(\w+)/.exec(lines[def] ?? '');
  if (fn) onRemove(fn[1]);
  lines.splice(start, end - start);
  return lines.join('\n');
}

// The lines inside `<map>: {` of the mock's `const handlers = {...}`: the first one and the
// one holding its closing brace. [-1, -1] when the mock has no such map.
function mapBody(lines, map) {
  const top = lines.findIndex((l) => /const handlers\b/.test(l));
  if (top < 0) return [-1, -1];
  const open = lines.findIndex((l, i) => i > top && new RegExp(`^\\s+${map}\\s*:\\s*\\{`).test(l));
  if (open < 0) return [-1, -1];
  const indent = indentOf(lines[open]);
  const close = lines.findIndex((l, i) => i > open && indentOf(l) === indent && /^\s*\}/.test(l));
  return [open + 1, close];
}

// Removes the members `match(key, block)` picks from an object literal. region(lines) gives
// the first line and the line after the last one to look at. A member runs to the next line
// at its indent that is not a closing bracket; the comment lines right above it go too.
// Returns the new text and the removed members.
function removeMembers(text, region, match) {
  const lines = text.split('\n');
  let [lo, hi] = region(lines);
  const removed = [];
  if (lo < 0 || hi < 0) return { text, removed };
  for (let i = lo; i < hi; i++) {
    const m = /^(\s+)(\w+)\s*:/.exec(lines[i]);
    if (!m) continue;
    const indent = m[1].length;
    let end = i + 1;
    while (end < hi) {
      const l = lines[end];
      if (
        l.trim() &&
        (indentOf(l) < indent || (indentOf(l) === indent && !/^[}\])]/.test(l.trim())))
      )
        break;
      end++;
    }
    const block = lines.slice(i, end).join('\n');
    if (!match(m[2], block)) {
      i = end - 1; // never inside it: its own keys are not members of this object
      continue;
    }
    let start = i;
    while (
      start > lo &&
      indentOf(lines[start - 1]) === indent &&
      /^\s*\/\//.test(lines[start - 1]) &&
      !/pana:/.test(lines[start - 1])
    )
      start--;
    removed.push({ key: m[2], block });
    lines.splice(start, end - start);
    hi -= end - start;
    i = start - 1;
  }
  return { text: lines.join('\n'), removed };
}

// `export type Name = ...;` or `export interface Name {...}`, with the comment lines above it.
const declaration = (type) =>
  new RegExp(
    `(?:^//(?!.*pana:).*\\n)*^export (?:type ${type}\\b(?:[^\\n]*;[ \\t]*\\n|[\\s\\S]*?\\n\\S[^\\n]*;[ \\t]*\\n)|interface ${type}\\b[\\s\\S]*?\\n\\}[ \\t]*\\n)(?:[ \\t]*\\n)?`,
    'm',
  );

const SOURCE = /\.(py|ts|svelte|js|md|json|sh|html)$/;
const SKIP_DIRS = new Set(['gui', 'node_modules', '__pycache__', '.mypy_cache', '.ruff_cache']);
const sourceFiles = (d) =>
  readdirSync(d).flatMap((f) => {
    const full = join(d, f);
    if (SKIP_DIRS.has(f)) return [];
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return SOURCE.test(f) && f !== 'pana_trick.py' ? [full] : [];
  });

// Whether a file in ui/src other than api.ts uses `word`.
function uiUses(dir, word) {
  const src = join(dir, 'ui', 'src');
  const re = new RegExp(`\\b${word}\\b`);
  return (
    existsSync(src) &&
    sourceFiles(src).some((f) => f !== join(dir, FILES.api) && re.test(readFileSync(f, 'utf8')))
  );
}

// Removes the test methods that name the handler and run no other handler still in the
// manifest. A test that also checks something else (install.sh, uninstall.sh, the data
// folder) stays: it is listed to remove by hand.
function removeTests(text, name, remaining) {
  const lines = text.split('\n');
  const quoted = new RegExp(`["']${name}["']`);
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s+)(?:async\s+)?def test_\w*\(/.exec(lines[i]);
    if (!m) continue;
    const indent = m[1].length;
    let end = i + 1;
    while (end < lines.length && (!lines[end].trim() || indentOf(lines[end]) > indent)) end++;
    const body = lines.slice(i, end).join('\n');
    if (!quoted.test(body)) continue;
    const runs = [
      ...body.matchAll(/run_handler\(\s*["'](?:EVENT|QUERY)["']\s*,\s*["'](\w+)["']/g),
    ].map((x) => x[1]);
    if (runs.some((r) => r !== name && remaining.has(r))) continue;
    if (/\b(?:subprocess|ROOT)\b|self\.data\b/.test(body)) continue;
    let start = i;
    while (
      start > 0 &&
      indentOf(lines[start - 1]) === indent &&
      /^\s*[@#]/.test(lines[start - 1]) &&
      !/pana:/.test(lines[start - 1])
    )
      start--;
    lines.splice(start, end - start);
    i = start - 1;
  }
  return lines.join('\n');
}

// Every line of the trick's sources (not gui/) that still uses one of `words`. The api.ts
// members in `members` count only in files that use the Api, so localStorage.getItem is not
// taken for a removed getItem.
function mentions(dir, words, members) {
  const re = (ws) => (ws.length ? new RegExp(`\\b(?:${ws.join('|')})\\b`) : null);
  const plain = re(words);
  const api = re(members);
  return sourceFiles(dir).flatMap((f) => {
    const text = readFileSync(f, 'utf8');
    const usesApi = api && /\bApi\b|createApi/.test(text);
    return text
      .split('\n')
      .flatMap((line, i) =>
        plain?.test(line) || (usesApi && api.test(line))
          ? [`${relative(dir, f)}:${i + 1}: ${line.trim().slice(0, 100)}`]
          : [],
      );
  });
}

// Ruff's unused imports on the Python files trick:remove edited.
function ruffCheck(dir, files) {
  if (!files.length || spawnSync('uvx', ['--version'], { stdio: 'ignore' }).status !== 0) return '';
  const r = spawnSync(
    'uvx',
    [
      'ruff',
      'check',
      '--quiet',
      '--select',
      'F401',
      '--output-format',
      'concise',
      ...files.map((f) => join(dir, f)),
    ],
    { cwd: ROOT, encoding: 'utf8' },
  );
  return r.status === 0 ? '' : r.stdout.trim().replaceAll(`${relative(ROOT, dir)}/`, '');
}

// Adds design component ids to panaTrick({ components: [...] }) in ui/vite.config.ts.
function addComponents(dir, ids) {
  if (!ids.length) die('Usage: npm run trick:add -- <trick folder> component <id> [<id> ...]');
  const unknown = ids.filter((id) => !INDEX.components[id]);
  if (unknown.length)
    die(
      `Unknown design component(s): ${unknown.join(', ')}. The ids are the pages in docs/components/.`,
    );
  const file = join(dir, 'ui', 'vite.config.ts');
  const text = readFileSync(file, 'utf8');
  const m = /components:\s*\[([\s\S]*?)\]/.exec(text);
  if (!m) die('ui/vite.config.ts: no panaTrick({ components: [...] }) to add to');
  const have = [...m[1].matchAll(/['"]([\w-]+)['"]/g)].map((x) => x[1]);
  const add = ids.filter((id) => !have.includes(id));
  if (!add.length) return console.log('Already there.');
  // Put the new ids first and keep the existing entries as written (spreads, comments).
  const added = add.map((id) => `'${id}'`).join(', ');
  const list = m[1].trim() ? `${added}, ${m[1].trimStart()}` : added;
  writeFileSync(
    file,
    text.slice(0, m.index) + `components: [${list}]` + text.slice(m.index + m[0].length),
  );
  format(dir, ['ui/vite.config.ts']);
  console.log(`Added ${add.join(', ')}. Copy their markup from docs/components/<id>.md.`);
  const bound = add.filter((id) => INDEX.components[id].js?.length);
  if (bound.length)
    console.log(
      `${bound.join(', ')} ship JS: if it binds to an element, attach it with use:pana (docs/svelte.md §4) and declare its global in ui/src/pana.d.ts.`,
    );
}

// A stand-in for trick.v3.js: same four members and failure modes, no token,
// history bridge or media tickets (check those on a real Pana).
const PREVIEW_SDK = `export function Trick({ id } = {}) {
  if (!id) throw new Error('Trick: id is required');
  const base = '/tricks/' + id + '/_api';
  async function request(url, init) {
    const r = await fetch(url, init);
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body.error || 'Request failed: ' + r.status);
    return body;
  }
  return {
    id,
    query: (name, params = {}) => request(base + '/queries/' + name + '?' + new URLSearchParams(params)),
    sendEvent: (name, payload = {}) => request(base + '/events/' + name, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
    }),
    notify: async (msg) => console.info('[preview notify]', msg),
  };
}
`;

if (!commands[cmd]) die(`Unknown command "${cmd}". Use: ${Object.keys(commands).join(', ')}`);
await commands[cmd]();
