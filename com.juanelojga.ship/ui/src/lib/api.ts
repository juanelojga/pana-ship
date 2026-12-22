// The only file that knows handler names. Components and stores call this, never the SDK.
import type { Result, TrickSdk } from './sdk';

export interface Report {
  summary: string;
  findings: { path: string; evidence: string; test: string }[];
}
export interface Review {
  id: number;
  number: number;
  head: string;
  base: string;
  current: number;
  created: number;
  result: {
    title: string;
    branch: string;
    draft: boolean;
    model: string;
    ticket: string;
    status: 'ready' | 'findings' | 'blocked' | 'fixed' | 'partial';
    scope?: {
      reviewed: number;
      total: number;
      incomplete: boolean;
      indexed?: number;
      skipped?: { path: string; reason: string }[];
      recovered?: string[];
      sources?: string[];
      dependencies?: Record<string, string[]>;
      limitations?: string[];
    };
    standards?: Report;
    requirements?: Report;
    reason?: string;
    fix?: string;
    verification?: number;
  };
}
export interface Project {
  id: string;
  prefix: string;
  repository: string;
  push_fixes: boolean;
  run: string;
  scanned: number;
  error: string;
  reviews: Review[];
}
export type DashboardReply = Result & { projects: Project[] };

export type ReviewHistoryReply = Result & { reviews: Review[] };

export type Pull = {
  number: number;
  head: string;
  base: string;
  title: string;
  ticket: string;
  draft: boolean;
};
export type OpenPullsReply = Result & { repository: string; pulls: Pull[]; more: boolean };

// pana:types (npm run trick:add inserts reply types above this line)

/** A handler can fail two ways: the SDK throws (non-2xx), or it returns { ok: false }. */
export async function call<T extends Result>(request: Promise<T>): Promise<T> {
  const r = await request;
  if (r && r.ok === false) throw new Error(r.error || 'Something went wrong');
  return r;
}

export function createApi(trick: TrickSdk) {
  return {
    trickId: trick.id,
    projectsSynced: () => call(trick.sendEvent<Result & { count: number }>('projects_synced')),
    projectSaved: (input: { project: string; repository: string; push_fixes: boolean }) =>
      call(trick.sendEvent<Result>('project_saved', input)),
    dashboard: () => call(trick.query<DashboardReply>('dashboard')),
    reviewHistory: (input: { review: string }) =>
      call(trick.query<ReviewHistoryReply>('review_history', input)),
    openPulls: (input: { project: string; page: string }) =>
      call(trick.query<OpenPullsReply>('open_pulls', input)),
    prReviewStarted: (input: {
      project: string;
      repository: string;
      number: number;
      refresh: boolean;
      fix_repository: string;
    }) => call(trick.sendEvent<Result & { run: string }>('pr_review_started', input)),
    prSquashMerged: (input: {
      project: string;
      repository: string;
      number: number;
      head: string;
      base: string;
    }) => call(trick.sendEvent<Result & { sha: string }>('pr_squash_merged', input)),
    // pana:api (npm run trick:add inserts methods above this line)
  };
}

export type Api = ReturnType<typeof createApi>;
