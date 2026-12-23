import type { Pull, Review } from './api';

export function skippedGroups(skipped: NonNullable<Review['result']['scope']>['skipped'] = []) {
  const groups = new Map<string, string[]>();
  for (const { path, reason } of skipped) {
    const paths = groups.get(reason) ?? [];
    paths.push(path);
    groups.set(reason, paths);
  }
  return Array.from(groups, ([reason, paths]) => {
    const extension = paths[0].match(/\.([a-z0-9]{1,8})$/i)?.[1].toLowerCase();
    const type =
      extension && paths.every((path) => path.toLowerCase().endsWith('.' + extension))
        ? extension.toUpperCase() + ' '
        : '';
    return {
      reason,
      paths,
      label: paths.length + ' ' + type + (paths.length === 1 ? 'file' : 'files'),
    };
  });
}

export function outdated(saved: Review, pr: Pull) {
  return (
    saved.head !== pr.head ||
    saved.base !== pr.base ||
    saved.result.title !== pr.title ||
    saved.result.draft !== pr.draft ||
    saved.result.ticket !== pr.ticket
  );
}

export function canRetry({ result }: Review) {
  return (
    result.status !== 'historical' &&
    ((Number.isInteger(result.comment_id) && (result.comment_id ?? 0) > 0) ||
      result.publication === 'private' ||
      result.publication === 'pending')
  );
}

export function pacoRestriction(review: Review | undefined) {
  if (!review) return 'Review this PR before asking Paco.';
  switch (review.paco) {
    case 'board_pending':
      return 'A request may already exist for this commit. Check Board first.';
    case 'board_done':
      return 'A Board request already exists for this commit. Check Board first.';
    case 'pending':
      return 'A Slack draft is waiting for your confirmation in Pana.';
    case 'confirmed':
      return 'You already confirmed a request for this commit. Check Pana for delivery.';
  }
  return fixRestriction(review);
}

export function hasFixes(review: Review) {
  return !fixRestriction(review);
}

function fixRestriction({ result }: Review) {
  if (result.status === 'blocked')
    return 'The review was blocked. Resolve the issue and review again.';
  if (result.status === 'historical') return 'Review this PR again to get a current verdict.';
  if (result.status === 'no_code') return 'This PR has no reviewable changes.';
  if (!result.ticket) return 'Link this PR to a Board ticket and review it again.';
  if (!result.comment_id)
    return result.publication === 'pending' || result.publication === 'private'
      ? 'Ask Paco requires a published review.'
      : 'Check GitHub first. Ship could not confirm the review comment.';
  const levels = ['critical', 'high', 'medium', 'low'] as const;
  const threshold = result.policy?.severity ?? 'medium';
  const active = levels.slice(0, levels.indexOf(threshold) + 1);
  if (
    !['findings', 'partial'].includes(result.status) ||
    !active.some((level) => result.severity?.[level])
  )
    return (
      'Paco needs a blocking finding (' +
      threshold[0].toUpperCase() +
      threshold.slice(1) +
      ' or higher).'
    );
  return '';
}
