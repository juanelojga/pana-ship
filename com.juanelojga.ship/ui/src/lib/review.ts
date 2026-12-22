import type { Review } from './api';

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
