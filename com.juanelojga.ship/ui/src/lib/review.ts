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

export function hasFixes({ result }: Review) {
  return (
    (result.status === 'findings' || result.status === 'partial') &&
    !!result.ticket &&
    !!result.comment_id &&
    (result.severity?.critical ?? 0) +
      (result.severity?.high ?? 0) +
      (result.severity?.medium ?? 0) >
      0
  );
}
