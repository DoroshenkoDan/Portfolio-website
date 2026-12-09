export function uiScale() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
}
