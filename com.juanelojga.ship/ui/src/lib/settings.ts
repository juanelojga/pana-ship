import type { Severity } from './api';
export type Provider = {
  id: string;
  name: string;
  base: string;
  format: 'openai' | 'anthropic';
  model: string;
  models?: string[];
  available?: boolean;
};
export type Policy = {
  severity: Severity;
  posting: 'always' | 'ask' | 'never';
  ci: 'strict' | 'failures';
  language: string;
  exclusions: string[];
};
export type Skill = { id: string; name: string; instructions: string; ticket: boolean };
export type Step = {
  skill: string;
  enabled: boolean;
  required: boolean;
  previous: boolean;
  validation: boolean;
  phase: 'chunk' | 'once';
  provider: string;
  model: string;
};
export type Workflow = { id: string; name: string; steps: Step[]; overrides: Partial<Policy> };
export type Settings = {
  provider: string;
  workflow: string;
  defaults: Policy;
  skills: Skill[];
  workflows: Workflow[];
  projects: Record<string, string>;
};
export type Configuration = {
  settings: Settings;
  providers: Provider[];
  revision: number;
  factory: Settings;
};
export const providerName = (p: Provider) => p.name + ' · ' + p.model;
export const projectWorkflow = (settings: Settings, project: string) =>
  settings.projects[project] || settings.workflow;
export const postingLabels = { always: 'Always publish', ask: 'Ask first', never: 'Keep private' };
export const severityLabels = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' };
export const ciLabels = { failures: 'Block failures only', strict: 'Require passing CI' };
export function preview(config: Configuration, choice: string) {
  const { settings, providers } = config;
  const workflow = settings.workflows.find((w) => w.id === choice);
  if (!workflow || !settings.provider) return null;
  const policy = { ...settings.defaults, ...workflow.overrides };
  const steps = workflow.steps.filter((s) => s.enabled);
  const perChunk = steps.filter((s) => s.phase === 'chunk').length;
  const once = steps.length - perChunk;
  const targets = steps.map((s) => {
    const id = s.provider || settings.provider;
    const p = providers.find((p) => p.id === id);
    return id === 'pana'
      ? 'Pana AI'
      : p
        ? p.name +
          ' · ' +
          (s.model || p.model) +
          ' · ' +
          p.base +
          (p.available ? '' : ' (key missing)')
        : 'Unavailable';
  });
  return {
    workflow,
    policy,
    targets: [...new Set(targets)],
    estimate: [perChunk ? perChunk + ' per chunk' : '', once ? once + ' per review' : '']
      .filter(Boolean)
      .join(' + '),
  };
}
