export function neighborPath(paths, pathname, direction) {
  const index = paths.indexOf(pathname);
  return index === -1 ? null : paths[index + direction] ?? null;
}
