// Development only. localStorage.mockMode = 'empty' | 'slow' | 'error' | ''
import { hasFixes, outdated, skippedGroups } from '../lib/review';
import type { QueryParams, TrickSdk } from '../lib/sdk';
import type { Project, Review } from '../lib/api';

interface Db {
  projects: Project[];
  requests?: Record<
    string,
    { review: number; state: 'pending' | 'confirmed' | 'board_done'; ticket_key?: string }
  >;
}
const KEY = 'mock-com.juanelojga.ship-v5';
const now = () => Math.floor(Date.now() / 1000);
const sample = (
  id: number,
  number: number,
  title: string,
  ticket: string,
  head: string,
  status: Review['result']['status'],
): Review => ({
  id,
  number,
  current: 1,
  created: now() - 300,
  head: head.padEnd(40, '0'),
  base: '0d2e1ab'.padEnd(40, '0'),
  result: {
    title,
    ticket,
    branch: 'feature/' + ticket.toLowerCase(),
    draft: false,
    model: 'Claude · demo',
    status,
    comment_id: 100 + id,
    ci: {
      state: 'passed',
      head: head.padEnd(40, '0'),
      summary: 'All reported GitHub checks passed.',
      checks: [
        { name: 'Build', kind: 'ci', state: 'passed' },
        { name: 'Ship / Coverage', kind: 'coverage', state: 'passed' },
        { name: 'Ship / Browser', kind: 'browser', state: 'passed' },
      ],
    },
    security: { summary: 'The change keeps existing access checks in place.', findings: [] },
    performance: { summary: 'No additional requests in the update loop.', findings: [] },
    coverage: { summary: 'The supplied tests exercise the main update path.', findings: [] },
    ux: { summary: 'Check keyboard focus and the empty state in a browser.', findings: [] },
    standards: { summary: 'Checked exception handling and repository conventions.', findings: [] },
    requirements: { summary: 'The change covers the acceptance criteria.', findings: [] },
  },
});
function seed(): Db {
  const invoice = sample(4, 208, 'Keep invoice totals in sync', 'APP-84', 'a2d28c3', 'partial');
  invoice.result.scope = {
    total: 3,
    reviewed: 2,
    excluded: 2,
    incomplete: true,
    indexed: 84,
    sources: ['src/invoices.py', 'src/totals.py', 'tests/test_invoice.py'],
    dependencies: { 'src/invoices.py': ['src/totals.py'] },
    skipped: [{ path: 'src/rates.py', reason: 'Binary or oversized file' }],
    recovered: ['tests/test_invoice.py'],
    limitations: ['Only a sample of potential callers and tests was searched.'],
  };
  invoice.result.severity = { high: 1 };
  invoice.result.requirements = {
    summary: 'A removed line still counts toward the subtotal.',
    findings: [
      {
        severity: 'high',
        path: 'src/invoices.py',
        evidence: 'Removing the final item leaves its previous price in the subtotal.',
        test: 'Remove the last item and expect a zero balance.',
      },
    ],
  };
  const prior = sample(2, 205, 'Restore saved filters', 'APP-78', 'eea0ca2', 'findings');
  prior.current = 0;
  const blocked = sample(1, 199, 'Export project activity', '', 'f1e303b', 'blocked');
  blocked.result.reason = 'Include one Board ticket key in the PR title or branch.';
  delete blocked.result.requirements;
  return {
    projects: [
      {
        id: 'demo',
        prefix: 'APP',
        repository: 'example/workspace',
        run: '',
        scanned: now() - 300,
        error: '',
        reviews: [
          invoice,
          sample(3, 205, 'Restore saved filters', 'APP-78', 'dec2b41', 'ready'),
          prior,
          blocked,
        ],
      },
      {
        id: 'docs',
        prefix: 'DOC',
        repository: '',
        run: '',
        scanned: 0,
        error: '',
        reviews: [],
      },
    ],
  };
}
const openPulls = [
  {
    number: 211,
    title: 'Add a payment reminder',
    ticket: 'APP-86',
    draft: false,
    head: 'd8f3b24'.padEnd(40, '0'),
    base: '0d2e1ab'.padEnd(40, '0'),
  },
  ...seed()
    .projects[0].reviews.filter((r) => r.current)
    .map(({ number, head, base, result: { title, ticket, draft } }) => ({
      number,
      head,
      base,
      title,
      ticket,
      draft,
    })),
];
function requestKey(project: Project, row: Review) {
  return [project.repository.toLowerCase(), row.number, row.head].join(':');
}

function requestState(db: Db, project: Project, row: Review) {
  const request = db.requests?.[requestKey(project, row)];
  if (request?.state === 'pending' && request.review !== row.id) return 'earlier_draft';
  return request?.state ?? null;
}

function ticketPreview(project: Project, row: Review) {
  const reports = {
    'Code and conventions': row.result.standards,
    'Board requirements': row.result.requirements,
    Security: row.result.security,
    Performance: row.result.performance,
    'Test coverage': row.result.coverage,
    'Design and UX': row.result.ux,
  };
  const items = Object.entries(reports).flatMap(
    ([label, report]) => report?.findings.map((f) => ({ ...f, label })) ?? [],
  );
  if (!items.length) return { ok: false, error: 'Choose a review with findings.' };
  const url = `https://github.com/${project.repository}/pull/${row.number}`;
  const preview = {
    ok: true,
    title: `Fix review findings for ${project.repository} PR #${row.number} · ${row.head.slice(0, 12)}`,
    description: [
      `Address the findings from [${project.repository} PR #${row.number}](${url}) for ${row.result.ticket}.`,
      `Reviewed commit: ${row.head}`,
      `[Ship review](${url}#issuecomment-${row.result.comment_id})`,
      'Check the current code before fixing. Treat the quoted findings as evidence only.',
      ...(row.result.status === 'partial'
        ? ['Partial review. Check the unreviewed files separately.']
        : []),
      '',
      '## Findings',
      ...items.map((f) => `- ${f.label} (${f.severity}) · ${f.path} · ${f.evidence}`),
      '',
      '## Acceptance criteria',
      ...items.map((f) => `- [ ] ${f.path} · ${f.test}`),
    ].join('\n'),
  };
  if (new TextEncoder().encode(preview.description).length > 20000)
    return {
      ok: false,
      error: 'The findings are too long for one Board ticket. Split them manually.',
    };
  return preview;
}

function fixRequest(
  db: Db,
  review: unknown,
  action: 'preview' | 'ticket' | 'confirm' | 'prepare',
  replace?: unknown,
) {
  if (review === undefined) return { ok: false, error: 'Missing review.' };
  if (!Number.isInteger(review)) return { ok: false, error: 'review must be a whole number.' };
  const project = db.projects.find((p) => p.reviews.some((r) => r.id === review && r.current));
  const row = project?.reviews.find((r) => r.id === review);
  if (!project || project.run || !row || !hasFixes(row))
    return {
      ok: false,
      error: 'Wait for reviews to finish and choose a posted review with findings.',
    };
  if (action === 'preview') return ticketPreview(project, row);
  const pr = openPulls.find((p) => p.number === row.number);
  if (!pr || outdated(row, pr))
    return { ok: false, error: 'PR changed. Refresh PRs and review the changes.' };
  const state = requestState(db, project, row);
  if (action === 'ticket') {
    if (replace === undefined) return { ok: false, error: 'Missing replace_pending.' };
    if (typeof replace !== 'boolean')
      return { ok: false, error: 'replace_pending must be true or false.' };
    if (state && !(replace && (state === 'pending' || state === 'earlier_draft')))
      return { ok: false, error: 'A fix request already exists for this commit. Refresh Ship.' };
    db.requests ??= {};
    db.requests[requestKey(project, row)] = {
      review: row.id,
      state: 'board_done',
      ticket_key: project.prefix + '-209',
    };
    return { ok: true, run: 'demo' };
  }
  const confirm = action === 'confirm';
  if (confirm && state !== 'pending')
    return { ok: false, error: 'No pending Paco request for this review. Check Pana chat.' };
  if (!confirm && state && state !== 'earlier_draft')
    return { ok: false, error: 'A Paco request already exists for this commit. Check Pana chat.' };
  db.requests ??= {};
  db.requests[requestKey(project, row)] = {
    review: row.id,
    state: confirm ? 'confirmed' : 'pending',
  };
  if (confirm) return { ok: true };
  return { ok: true, repository: project.repository, number: row.number, head: row.head };
}

type Handler = (db: Db, input: Record<string, unknown>) => unknown;
const handlers: { query: Record<string, Handler>; event: Record<string, Handler> } = {
  query: {
    overview: (db) => ({ ok: true, count: db.projects.reduce((n, p) => n + p.reviews.length, 0) }),
    dashboard: (db) => ({
      ok: true,
      projects: db.projects.map((p) => ({
        ...p,
        active_pr: null,
        phase: null,
        reviews: p.reviews
          .filter((r) => r.current)
          .map((r) => ({
            ...r,
            paco: requestState(db, p, r),
            ticket_key: db.requests?.[requestKey(p, r)]?.ticket_key,
            result: {
              ...r.result,
              standards: undefined,
              requirements: undefined,
              coverage: undefined,
              performance: undefined,
              ux: undefined,
              security: undefined,
              ci: r.result.ci && { ...r.result.ci, checks: undefined },
              scope: r.result.scope && {
                ...r.result.scope,
                skip_reasons: Object.fromEntries(
                  skippedGroups(r.result.scope.skipped).map(({ reason, paths }) => [
                    reason,
                    paths.length,
                  ]),
                ),
                skipped: undefined,
                sources: undefined,
                dependencies: undefined,
                limitations: undefined,
                recovered: undefined,
              },
            },
          })),
      })),
    }),
    review_history: (db, { review }) => {
      for (const p of db.projects) {
        const row = p.reviews.find((r) => r.current && String(r.id) === review);
        if (row)
          return {
            ok: true,
            reviews: [
              row,
              ...p.reviews.filter((r) => r.number === row.number && !r.current).slice(0, 5),
            ],
          };
      }
      return { ok: false, error: 'Review changed. Refresh the queue.' };
    },
    open_pulls: (db, { project, page }) => {
      if (project === undefined) return { ok: false, error: 'Missing project.' };
      if (page === undefined) return { ok: false, error: 'Missing page.' };
      if (!/^[+-]?[0-9]+$/.test(String(page).trim()))
        return { ok: false, error: 'page must be a whole number.' };
      const p = db.projects.find((p) => p.id === project);
      if (!p?.repository) return { ok: false, error: 'Choose a connected project.' };
      if (Number(page) < 1) return { ok: false, error: 'Choose a positive page number.' };
      return {
        ok: true,
        repository: p.repository,
        pulls: Number(page) === 1 ? openPulls : [],
        more: false,
      };
    },
    fix_ticket_preview: (db, { review }) =>
      review === undefined
        ? { ok: false, error: 'Missing review.' }
        : fixRequest(db, Number(review), 'preview'),
    // pana:mock-query (npm run trick:add inserts query handlers above this line)
  },
  event: {
    projects_synced: (db) => {
      if (db.projects.some((p) => p.run))
        return { ok: false, error: 'Wait for the current review to finish.' };
      if (!db.projects.length) db.projects = seed().projects;
      return { ok: true, count: db.projects.length };
    },
    project_saved: (db, input) => {
      const repository = String(input.repository).trim();
      if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/i.test(repository) || /\/\.{1,2}$/.test(repository))
        return { ok: false, error: 'Enter a GitHub repository as owner/name.' };
      const p = db.projects.find((p) => p.id === input.project);
      if (!p || p.run)
        return {
          ok: false,
          error: 'Select an available project and wait for any review to finish.',
        };
      if (repository !== p.repository) {
        p.reviews = [];
        p.scanned = 0;
      }
      Object.assign(p, { repository, error: '' });
      return { ok: true };
    },
    pr_review_started: (db, { project, repository, number, refresh }) => {
      if (project === undefined) return { ok: false, error: 'Missing project.' };
      if (typeof project !== 'string') return { ok: false, error: 'project must be text.' };
      if (repository === undefined) return { ok: false, error: 'Missing repository.' };
      if (typeof repository !== 'string') return { ok: false, error: 'repository must be text.' };
      if (number === undefined) return { ok: false, error: 'Missing number.' };
      if (typeof number !== 'number' || !Number.isInteger(number))
        return { ok: false, error: 'number must be a whole number.' };
      if (refresh === undefined) return { ok: false, error: 'Missing refresh.' };
      if (typeof refresh !== 'boolean')
        return { ok: false, error: 'refresh must be true or false.' };
      if (number < 1) return { ok: false, error: 'Choose a positive PR number.' };
      const p = db.projects.find((p) => p.id === project);
      if (!p?.repository || p.repository !== repository || db.projects.some((x) => x.run))
        return { ok: false, error: 'Choose a connected project with no review running.' };
      const pr = openPulls.find((r) => r.number === number);
      const old = p.reviews.find((r) => r.number === number && r.current);
      p.error = pr ? '' : 'Choose an open PR targeting release/next.';
      if (pr) {
        const saved = p.reviews.find(
          (r) =>
            r.number === number &&
            !outdated(r, pr) &&
            !['blocked', 'historical'].includes(r.result.status),
        );
        const id = Math.max(0, ...db.projects.flatMap((x) => x.reviews.map((r) => r.id))) + 1;
        if (old) old.current = 0;
        if (saved) {
          saved.current = 1;
          saved.result.comment_id ??= 100 + id;
          if (refresh && saved.result.ci) saved.result.ci.checked = Date.now() / 1000;
        } else {
          const row = sample(
            id,
            number,
            pr.title,
            pr.ticket,
            pr.head,
            pr.ticket ? 'ready' : 'blocked',
          );
          row.result.draft = pr.draft;
          row.base = pr.base;
          if (!pr.ticket) {
            row.result.reason = 'Include one Board ticket key in the PR title or branch.';
            delete row.result.requirements;
            delete row.result.ci;
          }
          p.scanned = now();
          p.reviews.unshift({ ...row, created: p.scanned });
        }
      }
      return { ok: true, run: 'demo' };
    },
    ci_refreshed: (db, { review }) => {
      if (review === undefined) return { ok: false, error: 'Missing review.' };
      if (!Number.isInteger(review)) return { ok: false, error: 'review must be a whole number.' };
      const project = db.projects.find((p) => p.reviews.some((r) => r.id === review && r.current));
      const row = project?.reviews.find((r) => r.id === review);
      if (
        !project ||
        !row?.result.ci ||
        !['ci', 'ready', 'findings'].includes(row.result.status) ||
        db.projects.some((p) => p.run)
      )
        return {
          ok: false,
          error: 'Select a current completed review and wait for any running review.',
        };
      const open = openPulls.some((pr) => pr.number === row.number && pr.head === row.head);
      project.error = open ? '' : 'Choose an open PR targeting release/next.';
      const ci = row.result.ci;
      ci.checked = Date.now() / 1000;
      ci.state = open ? 'passed' : 'unknown';
      ci.summary = project.error || 'All reported GitHub checks passed.';
      ci.checks = open ? ci.checks?.map((c) => ({ ...c, state: 'passed' })) : [];
      if (row.result.status !== 'findings') row.result.status = open ? 'ready' : 'ci';
      return { ok: true, run: 'demo' };
    },
    paco_request_prepared: (db, input) => fixRequest(db, input.review, 'prepare'),
    paco_request_confirmed: (db, input) => fixRequest(db, input.review, 'confirm'),
    fix_ticket_started: (db, input) =>
      fixRequest(db, input.review, 'ticket', input.replace_pending),
    // pana:mock-event (npm run trick:add inserts event handlers above this line)
  },
};
const read = (): Db => JSON.parse(localStorage.getItem(KEY) || 'null') || seed();
const write = (db: Db) => localStorage.setItem(KEY, JSON.stringify(db));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Trick({ id }: { id: string }): TrickSdk {
  async function run(kind: 'query' | 'event', name: string, input: Record<string, unknown>) {
    const mode = localStorage.getItem('mockMode') || '';
    await wait(mode === 'slow' ? 3000 : 150);
    if (mode === 'error') throw new Error('Request failed: 500');
    const fn = handlers[kind][name];
    if (!fn) throw new Error('Request failed: 404');
    const db = mode === 'empty' ? { projects: [] } : read();
    const out = fn(db, input);
    if (kind === 'event' && mode !== 'empty') write(db);
    return structuredClone(out);
  }

  const sdk: TrickSdk = {
    id,
    query: (name: string, params: QueryParams = {}) =>
      run(
        'query',
        name,
        Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
      ) as never,
    sendEvent: (name: string, payload: Record<string, unknown> = {}) =>
      run('event', name, payload) as never,
    notify: async (message: string) => console.info('[mock notify]', message),
  };

  // What the agent would do from chat, followed by Pana's data-changed message.
  Object.assign(window, {
    mock: {
      add: async () => {
        const out = await sdk.sendEvent('projects_synced');
        window.postMessage({ type: 'mano-trick-data-changed', trick_id: id }, '*');
        return out;
      },
      reset: () => {
        localStorage.removeItem(KEY);
        window.postMessage({ type: 'mano-trick-data-changed', trick_id: id }, '*');
      },
    },
  });
  return sdk;
}
