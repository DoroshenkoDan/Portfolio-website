export function canScrollInside(target, direction) {
  for(let element = target; element instanceof Element && !element.matches("main, body"); element = element.parentElement) {
    const left = direction > 0
      ? element.scrollHeight - element.clientHeight - element.scrollTop
      : element.scrollTop;
    if(left > 1 && /auto|scroll/.test(getComputedStyle(element).overflowY)) return true;
  }
  return false;
}
