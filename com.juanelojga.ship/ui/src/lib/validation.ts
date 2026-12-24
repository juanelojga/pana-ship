import type { Policy, Settings, Skill, Workflow } from './settings';

export type FieldError = { field: string; message: string };
type Problem = FieldError & {
  section: 'Defaults' | 'Skills' | 'Workflows';
  record?: string;
};

// Give the first invalid control a single, nearby description. A summary can
// still point back to it while another section or record is selected.
export function invalid(error: FieldError | undefined, field: string) {
  return error?.field === field
    ? { 'aria-invalid': true, 'aria-describedby': field + '-error' }
    : {};
}

function policyProblem(policy: Partial<Policy>, workflow?: Workflow): Problem | undefined {
  const where = workflow
    ? { section: 'Workflows' as const, record: workflow.id }
    : { section: 'Defaults' as const };
  if ((!workflow || policy.language !== undefined) && !policy.language?.trim())
    return { ...where, field: 'ship-review-language', message: 'Enter a review language or Auto.' };
  if (policy.exclusions?.some((pattern) => pattern.trim().length > 256))
    return {
      ...where,
      field: 'ship-additional-file-exclusions',
      message: 'Use up to 256 characters per file pattern.',
    };
}

// Compare like Python str.casefold() even for expansions such as ß / ss.
// Preserve dotless i, which Unicode default folding keeps separate from I.
export function nameKey(value: string) {
  return Array.from(value.trim(), (c) => (c === 'ı' ? c : c.toLowerCase().toUpperCase())).join('');
}

function invalidName(items: (Skill | Workflow)[]) {
  const names = new Set<string>();
  return items.find(({ name }) => {
    const key = nameKey(name);
    if (!key || name.length > 80 || names.has(key)) return true;
    names.add(key);
    return false;
  });
}

export function settingsProblem(settings: Settings): Problem | undefined {
  const policy = policyProblem(settings.defaults);
  if (policy) return policy;
  const skillName = invalidName(settings.skills);
  if (skillName)
    return {
      section: 'Skills',
      record: skillName.id,
      field: 'ship-skill-name',
      message: 'Enter a unique skill name of up to 80 characters.',
    };
  const skill = settings.skills.find(
    (s) => !s.instructions.trim() || s.instructions.length > 12000,
  );
  if (skill)
    return {
      section: 'Skills',
      record: skill.id,
      field: 'ship-review-instructions',
      message: 'Enter skill instructions (up to 12,000 characters).',
    };
  const name = invalidName(settings.workflows);
  if (name)
    return {
      section: 'Workflows',
      record: name.id,
      field: 'ship-workflow-name',
      message: 'Enter a unique workflow name of up to 80 characters.',
    };
  for (const workflow of settings.workflows) {
    const issue = policyProblem(workflow.overrides, workflow);
    if (issue) return issue;
    const where = { section: 'Workflows' as const, record: workflow.id };
    const { steps } = workflow;
    if (!steps.length || steps.length > 20)
      return { ...where, field: 'ship-add-step', message: 'Use 1-20 steps per workflow.' };
    const first = steps.findIndex((step) => step.enabled);
    if (first < 0)
      return {
        ...where,
        field: 'ship-step-0-enabled',
        message: 'Enable at least one review step.',
      };
    for (const [i, step] of steps.entries()) {
      if (step.enabled && step.validation && (i === first || !step.previous))
        return {
          ...where,
          field: 'ship-step-' + i + '-validation',
          message: 'Validation needs earlier findings and an enabled review step.',
        };
      if (step.model && (!step.model.trim() || step.model.length > 180))
        return {
          ...where,
          field: 'ship-step-' + i + '-model',
          message: 'Enter a model ID of up to 180 characters.',
        };
    }
  }
}
