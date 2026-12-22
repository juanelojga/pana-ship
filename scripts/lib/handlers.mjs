// What `npm run trick:add` and `npm run trick:check` share: where a trick names its
// handlers, how to read those names back, and the code written for a new one.
//
// manifest.json is the source of truth. A handler name also appears in:
//   backend/*.py                  @trick.handler("name")
//   ui/src/lib/api.ts             trick.query('name') / trick.sendEvent('name')
//   ui/src/dev/mock-sdk.ts        a key in the `handlers` maps
//   SKILL.md                      - Event `name` ... / - Query `name` ...
//   tests/backend/test_handlers.py
// New code goes in above a marker comment: `pana:<marker>`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Field types an event schema accepts (docs/backend.md §1). Query params are always strings. */
export const FIELD_TYPES = {
  string: { py: 'str', ts: 'string', sample: { py: '"x"', ts: "'x'" } },
  integer: { py: 'int', ts: 'number', sample: { py: '1', ts: '1' } },
  number: { py: 'float', ts: 'number', sample: { py: '1.5', ts: '1.5' } },
  boolean: { py: 'bool', ts: 'boolean', sample: { py: 'True', ts: 'true' } },
};

/** Every placeholder trick:add writes carries this tag, so trick:check can find what is left. */
export const TODO = 'TODO(trick:add)';

export const NAME = /^[a-z][a-z0-9_]*$/;

// trick:add writes `def <name>()` at the top level of backend/app.py, so a handler name must
// not be a Python keyword, shadow a builtin, or rebind a name the module defines or imports.
// Hard keywords only: the soft keywords match, case and _ are valid function names.
const PY_KEYWORDS = new Set(
  'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(
    ' ',
  ),
);
const PY_BUILTINS = new Set(
  'abs aiter all anext any ascii bin bool breakpoint bytearray bytes callable chr classmethod compile complex delattr dict dir divmod enumerate eval exec exit filter float format frozenset getattr globals hasattr hash help hex id input int isinstance issubclass iter len list locals map max memoryview min next object oct open ord pow print property quit range repr reversed round set setattr slice sorted staticmethod str sum super tuple type vars zip'.split(
    ' ',
  ),
);

/** Why `name` cannot be a Python function in `appPy`, or null when it can. */
export function pythonClash(name, appPy) {
  if (PY_KEYWORDS.has(name)) return `"${name}" is a Python keyword`;
  if (PY_BUILTINS.has(name)) return `"${name}" would shadow the Python builtin ${name}()`;
  if (appPy === null) return null;
  const defined = new RegExp(
    `^(?:(?:async\\s+)?def\\s+${name}\\b|class\\s+${name}\\b|${name}\\s*[:=])`,
    'm',
  );
  if (defined.test(appPy) || importedNames(appPy).has(name))
    return `backend/app.py already defines or imports "${name}"`;
  return null;
}

/** The names that top-level imports bind: `import a.b` binds a, `from x import a as b` binds b. */
function importedNames(appPy) {
  // `from x import (\n a,\n b,\n)` → `from x import a, b,`; backslash-continued lines are joined.
  // Comments go first, so a `)` inside one cannot end an import list early.
  const flat = appPy
    .replace(/#[^\n]*/g, '')
    .replace(/\\\r?\n/g, ' ')
    .replace(/\bimport\s*\(([^)]*)\)/g, (_, names) => `import ${names.replace(/\s+/g, ' ')}`);
  const bound = new Set();
  for (const [, from, list] of flat.matchAll(/^(from\s+\S+\s+)?import\s+([^#\n]+)/gm)) {
    for (const part of list.split(',')) {
      const [target, alias] = part.trim().split(/\s+as\s+/);
      if (!target) continue;
      bound.add(alias ?? (from ? target : target.split('.')[0]));
    }
  }
  return bound;
}

/** Why a field `key` cannot be a local in the generated handler, or null when it can. */
function fieldClash(key) {
  if (PY_KEYWORDS.has(key)) return `"${key}" is a Python keyword`;
  // The stub reads `key = trick.payload("key", int)`: a local named trick, int, float or
  // bool would be read before it is assigned.
  if (['trick', 'int', 'float', 'bool'].includes(key))
    return `"${key}" is used by the generated handler`;
  return null;
}

export const FILES = {
  manifest: 'manifest.json',
  api: 'ui/src/lib/api.ts',
  mock: 'ui/src/dev/mock-sdk.ts',
  skill: 'SKILL.md',
  tests: 'tests/backend/test_handlers.py',
  backend: 'backend',
};

export const camel = (name) => name.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
export const pascal = (name) => camel(name).replace(/^./, (c) => c.toUpperCase());

const read = (dir, rel) =>
  existsSync(join(dir, rel)) ? readFileSync(join(dir, rel), 'utf8') : null;
const all = (re, text) => [...(text ?? '').matchAll(re)].map((m) => m[1]);

/** The handler names each file mentions. A missing file gives null. */
export function namesIn(dir) {
  const manifest = JSON.parse(read(dir, FILES.manifest));
  const backendDir = join(dir, FILES.backend);
  const py = existsSync(backendDir)
    ? readdirSync(backendDir)
        .filter((f) => f.endsWith('.py') && f !== 'pana_trick.py') // the shared library's docs name examples
        .map((f) => readFileSync(join(backendDir, f), 'utf8'))
        .join('\n')
    : null;
  const mock = read(dir, FILES.mock);
  // The keys of `handlers = { query: {...}, event: {...} }`: lines `  name: (db...) =>`.
  const mockBody = mock?.slice(
    mock.indexOf('const handlers'),
    mock.indexOf('\n};', mock.indexOf('const handlers')),
  );
  return {
    events: Object.keys(manifest.events ?? {}),
    queries: Object.keys(manifest.queries ?? {}),
    backend: py === null ? null : all(/@trick\.handler\(\s*["'](\w+)["']/g, py),
    api: all(/trick\.(?:query|sendEvent)\b[^(]*\(\s*['"](\w+)['"]/g, read(dir, FILES.api)),
    mock: mock === null ? null : all(/^\s+(\w+):\s*(?:async\s*)?\(/gm, mockBody),
    skill: all(/(?:Event|Query) `(\w+)`/g, read(dir, FILES.skill)),
  };
}

/** Parse `--field key:type` values. */
export function parseFields(specs) {
  const seen = new Set();
  return specs.map((spec) => {
    const [key, type = 'string'] = spec.split(':');
    if (!NAME.test(key)) throw new Error(`field "${key}": use lower_snake_case`);
    if (seen.has(key)) throw new Error(`field "${key}" is given twice`);
    seen.add(key);
    const clash = fieldClash(key);
    if (clash) throw new Error(`field ${clash}: pick another name`);
    if (!FIELD_TYPES[type])
      throw new Error(`field "${key}": type must be ${Object.keys(FIELD_TYPES).join(', ')}`);
    return { key, type };
  });
}

/** The code for one new handler, file by file. kind: 'event' | 'query'. */
export function snippets(kind, name, fields, returns = 'object') {
  const isEvent = kind === 'event';
  const Kind = isEvent ? 'Event' : 'Query';
  const shape = fields.length
    ? `{ ${fields.map((f) => `${f.key}: ${isEvent ? f.type : 'string'}`).join(', ')} }`
    : '';
  const tsArgs = fields.length
    ? `(input: { ${fields.map((f) => `${f.key}: ${FIELD_TYPES[f.type].ts}`).join('; ')} })`
    : '()';
  const reply = `${pascal(name)}Reply`;

  const reads = fields.map((f) => {
    const t = FIELD_TYPES[f.type].py;
    const call = isEvent ? 'payload' : 'param';
    return `    ${f.key} = trick.${call}("${f.key}"${t === 'str' ? '' : `, ${t}`})`;
  });
  const used = fields.length ? ` (${fields.map((f) => `{${f.key}=}`).join(', ')})` : '';
  const python = [
    `@trick.handler("${name}")`,
    `def ${name}() -> Result:`,
    ...reads,
    `    # ${TODO}: implement. Write with \`with trick.db() as conn:\`, raise Fail("...") for`,
    `    # bad input, and return a dict (sent as {"ok": true, ...}) or None.`,
    `    raise Fail(f"${name} is not implemented yet${used}")`,
    '',
    '',
    '',
  ].join('\n');

  const sample = (lang) =>
    fields.map((f) => `${f.key}: ${FIELD_TYPES[f.type].sample[lang]}`).join(', ');
  const pySample = fields.map((f) => `${f.key}=${FIELD_TYPES[f.type].sample.py}`).join(', ');

  return {
    manifest: isEvent
      ? {
          section: 'events',
          entry: {
            schema: Object.fromEntries(fields.map((f) => [f.key, f.type])),
            handler: 'scripts/run.sh',
          },
        }
      : {
          section: 'queries',
          entry: {
            params: Object.fromEntries(fields.map((f) => [f.key, 'string'])),
            handler: 'scripts/run.sh',
            returns,
          },
        },
    backend: python,
    types: isEvent
      ? null
      : `// ${TODO}: the fields ${name} returns, as backend/app.py builds them.\nexport type ${reply} = Result & Record<string, unknown>;\n\n`,
    api: isEvent
      ? `    ${camel(name)}: ${tsArgs} =>\n      call(trick.sendEvent<Result>('${name}'${fields.length ? ', input' : ''})),\n`
      : `    ${camel(name)}: ${tsArgs} =>\n      call(trick.query<${reply}>('${name}'${fields.length ? ', input' : ''})),\n`,
    mock: `    // ${TODO}: behave like backend/app.py, with the same errors.\n    ${name}: () => ({ ok: true }),\n`,
    skill: `- ${Kind} \`${name}\`${shape ? ` \`${shape}\`` : ''}: ${TODO}: what it does, what it returns and when Pana should use it.\n`,
    tests: [
      `    def test_${name}_replies(self) -> None:`,
      `        # ${TODO}: real values, and assert what ${name} stores or returns.`,
      `        reply = self.run_handler("${isEvent ? 'EVENT' : 'QUERY'}", "${name}"${pySample ? `, ${pySample}` : ''})`,
      `        self.assertIn("ok", reply)`,
      '',
      '',
    ].join('\n'),
    sampleTs: sample('ts'),
  };
}

/** Insert `code` right above the line holding `pana:<marker>`. Returns null when the marker is missing. */
export function insertAbove(text, marker, code) {
  const at = text.search(new RegExp(`^[^\\n]*pana:${marker}\\b`, 'm'));
  if (at < 0) return null;
  return text.slice(0, at) + code + text.slice(at);
}
