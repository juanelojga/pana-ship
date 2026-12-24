// The only file that knows handler names. Components and stores call this, never the SDK.
import type { Configuration, Policy, Skill } from './settings';
import type { Result, TrickSdk } from './sdk';

export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type CheckState = 'passed' | 'pending' | 'failed' | 'unknown' | 'missing';
export interface Report {
  summary: string;
  findings: { severity?: Severity; path: string; evidence: string; test: string }[];
}
export interface Review {
  id: number;
  number: number;
  head: string;
  base: string;
  current: number;
  paco?:
    | 'queued'
    | 'claimed'
    | 'sent'
    | 'earlier_draft'
    | 'pending'
    | 'confirmed'
    | 'board_pending'
    | 'board_done'
    | null;
  ticket_key?: string | null;
  created: number;
  result: {
    title: string;
    branch: string;
    draft: boolean;
    model: string;
    ticket: string;
    status:
      | 'ready'
      | 'suggestions'
      | 'findings'
      | 'blocked'
      | 'historical'
      | 'partial'
      | 'no_code'
      | 'ci';
    scope?: {
      reviewed: number;
      chunks?: number;
      completed_chunks?: number;
      total: number;
      incomplete: boolean;
      list_incomplete?: boolean;
      excluded?: number;
      indexed?: number;
      skip_reasons?: Record<string, number>;
      skipped?: { path: string; reason: string }[];
      recovered?: string[];
      sources?: string[];
      dependencies?: Record<string, string[]>;
      limitations?: string[];
    };
    severity?: Partial<Record<Severity, number>>;
    ci?: {
      checked?: number;
      state: CheckState;
      head: string;
      summary: string;
      checks?: { name: string; kind: string; state: CheckState }[];
    };
    security?: Report;
    performance?: Report;
    coverage?: Report;
    ux?: Report;
    standards?: Report;
    requirements?: Report;
    reason?: string;
    comment_id?: number;
    workflow?: string;
    workflow_id?: string;
    policy?: Policy;
    publication?: 'sending' | 'pending' | 'private' | 'unconfirmed' | 'posted';
    draft_body?: string;
    draft_revision?: string;
    published_body?: string;
    warnings?: string[];
    extra?: (Report & { label: string })[];
    audit?: {
      validator: string;
      original: { path: string; evidence: string; severity: Severity };
      action: string;
      reason: string;
      severity: Severity;
    }[];
    snapshot?: {
      skill: Skill;
      provider: string;
      model: string;
      phase: string;
      required: boolean;
    }[];
    executions?: {
      step: number;
      name: string;
      model: string;
      status: string;
      provider: string;
      error?: string;
      chunk?: { number: number; total: number };
    }[];
  };
}
export interface Project {
  conflict_count?: number;
  id: string;
  prefix: string;
  repository: string;
  run: string;
  chunk?: string;
  active_pr?: number | null;
  phase?: 'reviewing' | 'requirements' | 'commenting' | 'ci' | null;
  scanned: number;
  error: string;
  reviews: Review[];
}
export type DashboardReply = Result & { projects: Project[]; revision?: number };

export type ReviewHistoryReply = Result & { reviews: Review[] };

export type Pull = {
  conflicts?: boolean | null;
  conflict_confirmed?: boolean;
  approval: string;
  number: number;
  head: string;
  base: string;
  title: string;
  ticket: string;
  draft: boolean;
};
export type OpenPullsReply = Result & { repository: string; pulls: Pull[]; more: boolean };

export type ConfigurationReply = Result & Configuration;

export type ReviewEstimateReply = Result & { calls: number; chunks: number; revision: number };
export type PacoConflictDraftReply = Result & {
  project: string;
  repository: string;
  number: number;
  ticket: string;
  head: string;
  base: string;
  branch: string;
  text: string;
};

// pana:types (npm run trick:add inserts reply types above this line)

/** A handler can fail two ways: the SDK throws (non-2xx), or it returns { ok: false }. */
export class HandlerError extends Error {}

export async function call<T extends Result>(request: Promise<T>): Promise<T> {
  const r = await request;
  if (r && r.ok === false) throw new HandlerError(r.error || 'Something went wrong');
  return r;
}

export function createApi(trick: TrickSdk) {
  return {
    trickId: trick.id,
    projectsSynced: () => call(trick.sendEvent<Result & { count: number }>('projects_synced')),
    projectSaved: (input: { project: string; repository: string }) =>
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
      approval: string;
    }) => call(trick.sendEvent<Result & { run: string }>('pr_review_started', input)),
    ciRefreshed: (input: { review: number }) =>
      call(trick.sendEvent<Result & { run: string }>('ci_refreshed', input)),
    pacoRequestPrepared: async (input: { review: number }) => {
      const { repository, number, head, comment_id } = await call(
        trick.sendEvent<
          Result & { repository: string; number: number; head: string; comment_id: number }
        >('paco_request_prepared', input),
      );
      const url = `https://github.com/${repository}/pull/${number}#issuecomment-${comment_id}`;
      const prompt = `Draft a Slack request to @Paco for Ship review ${input.review}, PR #${number}, head ${head}. Use ${trick.id} SKILL.md and review_history. Only final findings at or above the saved blocking severity, same branch. Stop if SHA changed. No new PR or merge. Show channel and text. Ask me to confirm. Send only after my yes and paco_request_confirmed succeeds.`;
      const message = prompt.length + url.length < 500 ? prompt + ' ' + url : prompt;
      try {
        await trick.notify(message, { spawnSession: true, showChat: true });
      } catch {
        throw new HandlerError(
          'Could not open Pana chat. Ask Pana about Ship review ' + input.review + '.',
        );
      }
    },
    prSquashMerged: (input: {
      project: string;
      repository: string;
      number: number;
      head: string;
      base: string;
    }) => call(trick.sendEvent<Result & { sha: string }>('pr_squash_merged', input)),
    partialReviewRetried: (input: { review: number }) =>
      call(trick.sendEvent<Result & { run: string }>('partial_review_retried', input)),
    configuration: () => call(trick.query<ConfigurationReply>('configuration')),
    settingsSaved: (input: { revision: number; settings: string }) =>
      call(trick.sendEvent<Result>('settings_saved', input)),
    providerSaved: (input: { revision: number; provider: string; key: string; test: boolean }) =>
      call(trick.sendEvent<Result & { id?: string; models?: string[] }>('provider_saved', input)),
    providerRemoved: (input: { revision: number; provider: string }) =>
      call(trick.sendEvent<Result>('provider_removed', input)),
    workflowStarted: (input: {
      project: string;
      repository: string;
      number: number;
      revision: number;
      workflow: string;
      retry: number;
      approval: string;
      // The screen shows progress, so only reviews started from chat wake Pana when they end.
    }) =>
      call(
        trick.sendEvent<Result & { run: string }>('workflow_started', { ...input, notify: false }),
      ),
    reviewEstimate: (input: {
      project: string;
      repository: string;
      number: string;
      workflow: string;
    }) => call(trick.query<ReviewEstimateReply>('review_estimate', input)),
    pacoSendRequested: async (input: { review: number }) => {
      const { request } = await call(
        trick.sendEvent<Result & { request: string }>('paco_send_requested', input),
      );
      try {
        await trick.notify(
          `Ship direct Paco request ${request}. Use ${trick.id} SKILL.md. If the standing rule matches, claim with paco_send_claimed and send now to @Paco in #internal-squad-are on Slack. Record paco_sent only with the Slack receipt. Report the link or blocker. Never retry.`,
          { spawnSession: true, showChat: false },
        );
      } catch {
        throw new HandlerError(
          'Could not confirm Pana received the request. Check Pana chat and Slack before trying again.',
        );
      }
    },
    publicationDecided: (input: {
      review: number;
      publish: boolean;
      body: string;
      draft_revision: string;
    }) => call(trick.sendEvent<Result>('publication_decided', input)),
    pacoConflictDraft: async (input: { project: string; number: string; approval: string }) => {
      const { project, number } = await call(
        trick.query<PacoConflictDraftReply>('paco_conflict_draft', input),
      );
      const prompt = `Draft a Slack request to @Paco to resolve only merge conflicts with release/next for PR #${number}. Use ${trick.id} SKILL.md and paco_conflict_draft with project ${project}, number ${number}, approval ${input.approval}. Show destination and exact text. Only send after my explicit yes and paco_conflict_confirmed succeeds. Never use direct send.`;
      try {
        await trick.notify(prompt, { spawnSession: true, showChat: true });
      } catch {
        throw new HandlerError(
          `Could not open Pana chat. Ask Pana for the conflict draft for PR #${number}.`,
        );
      }
    },
    // pana:api (npm run trick:add inserts methods above this line)
  };
}

export type Api = ReturnType<typeof createApi>;
