const pages = new Map();
const waiting = new Set();
let shownPath = null;

export const getPageEdges = (path) => pages.get(path) ?? null;

export function registerPageEdges(path, edges) {
  pages.set(path, edges);
  waiting.forEach((check) => check());
  return () => {
    if(pages.get(path) === edges) pages.delete(path);
  };
}

export function markPageShown(path) {
  shownPath = path;
  waiting.forEach((check) => check());
}

export function waitForPage(path, timeoutMs, hasEdges) {
  return new Promise((done) => {
    const finish = () => {
      clearTimeout(timer);
      waiting.delete(check);
      done(getPageEdges(path));
    };
    const check = () => {
      if(hasEdges ? pages.has(path) : shownPath === path) finish();
    };
    const timer = setTimeout(finish, timeoutMs);
    waiting.add(check);
    check();
  });
}
