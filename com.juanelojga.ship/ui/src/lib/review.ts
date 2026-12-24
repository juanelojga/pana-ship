import { severityLabels } from './settings';
import type { Project, Pull, Review } from './api';
type Revision = Omit<Pull, 'approval'>;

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

function revisionChange(saved: Review, pr: Revision) {
  if (saved.head !== pr.head) return 'The PR commit changed.';
  if (saved.base !== pr.base) return 'The target branch changed.';
  if (saved.result.ticket !== pr.ticket) return 'The Board ticket changed.';
  if (saved.result.title !== pr.title) return 'The PR title changed.';
  if (saved.result.draft !== pr.draft) return 'The draft status changed.';
  return '';
}

export function outdated(saved: Review, pr: Revision) {
  return !!revisionChange(saved, pr);
}

export function previousReview(saved: Review, pr: Revision, verdict: string) {
  if (saved.head === pr.head) {
    const change = revisionChange(saved, pr);
    if (saved.paco && saved.paco !== 'pending' && saved.paco !== 'earlier_draft')
      return change + ' ' + pacoRestriction(saved);
    return change + ' Choose Review to check this PR again before asking Paco.';
  }
  if (saved.paco === 'queued' || saved.paco === 'claimed' || saved.paco === 'sent')
    return `The Paco request covers ${saved.head.slice(0, 8)} only. Choose Review to check ${pr.head.slice(0, 8)}.`;
  const prior =
    saved.paco === 'confirmed'
      ? ' You confirmed a Paco request for that commit.'
      : saved.paco === 'pending'
        ? ' The Slack draft only covers that commit.'
        : '';
  const again = saved.paco === 'confirmed' ? ' again' : '';
  return `Ship marked ${saved.head.slice(0, 8)} as “${verdict}”.${prior} Choose Review to check ${pr.head.slice(0, 8)} before asking Paco${again}.`;
}

export function canRetry({ result }: Review) {
  return (
    result.status !== 'historical' &&
    ((Number.isInteger(result.comment_id) && (result.comment_id ?? 0) > 0) ||
      result.publication === 'private' ||
      result.publication === 'pending')
  );
}

export function directPaco(project: Project, review: Review) {
  return (
    project.repository.toLowerCase() === 'tugestion-com/area-cdmx' &&
    project.prefix === 'ARE' &&
    review.result.publication === 'posted' &&
    /^ARE-[0-9]+$/.test(review.result.ticket)
  );
}

export function pacoRestriction(review: Review | undefined) {
  if (!review) return 'Review this PR before asking Paco. Only published reviews qualify.';
  const boardKey = review.ticket_key ? review.ticket_key + ' · ' : '';
  switch (review.paco) {
    case 'queued':
      return 'Waiting for Pana to claim this request. Check Pana chat for delivery. Unclaimed requests expire after 10 minutes.';
    case 'claimed':
      return 'Pana claimed this request. Check Pana chat for delivery before taking any further action.';
    case 'sent':
      return 'Pana reported delivery to @Paco in #internal-squad-are. Check Pana chat for the Slack link.';
    case 'board_pending':
      return boardKey + 'A request may already exist for this commit. Check Board first.';
    case 'board_done':
      return boardKey + 'A Board request already exists for this commit. Check Board first.';
    case 'pending':
      return `Continue in Pana chat. Ask for the Slack draft for Ship review ${review.id} and confirm it there.`;
    case 'confirmed':
      return 'You already confirmed a Paco request for this commit. Check Pana chat for delivery. After a push, choose Refresh PRs.';
  }
  return fixRestriction(review);
}

export function hasFixes(review: Review) {
  return !fixRestriction(review);
}

function fixRestriction({ result }: Review) {
  if (result.status === 'blocked')
    return (
      'Review blocked. ' +
      (result.reason || 'Open Review details to see what happened.') +
      ' Then choose Review.'
    );
  if (result.status === 'historical') return 'Review this PR again to get a current verdict.';
  if (result.status === 'no_code')
    return 'This PR has no reviewable changes. Check the excluded files on GitHub.';
  if (!result.ticket) return 'Link this PR to a Board ticket and review it again.';
  if (result.publication === 'pending')
    return 'Ask Paco requires a published review. Open Review details to preview the GitHub comment.';
  if (result.publication === 'private')
    return 'This review is private. Ask Paco requires a published review.';
  if (!result.comment_id)
    return 'Ship could not confirm the review comment. Check GitHub before choosing Review again.';
  const levels = ['critical', 'high', 'medium', 'low'] as const;
  const threshold = result.policy?.severity ?? 'medium';
  const active = levels.slice(0, levels.indexOf(threshold) + 1);
  if (
    !['findings', 'partial'].includes(result.status) ||
    !active.some((level) => result.severity?.[level])
  )
    return (
      'No findings at or above ' +
      severityLabels[threshold] +
      ' for Paco.' +
      (result.status === 'partial' ? ' Open Review details to see what still needs checking.' : '')
    );
  return '';
}
