import {navigation} from "@/data/navigation";
import {projects} from "@/data/projects";
import {canScrollInside} from "@/lib/canScrollInside";
import {createEdgeGesture} from "@/lib/edgeGesture";
import {localizePath, stripLocale} from "@/lib/i18n/config";
import {getPageEdges, waitForPage} from "@/lib/pageEdges";
import {neighborPath} from "@/lib/pageOrder";
import {isSideways} from "@/lib/wheelSwipe";
import {setActiveProject, setTransition} from "@/webgl/sceneStatus";
import {storyConfig} from "@/webgl/storyConfig";

const config = storyConfig.transition;
const NO_EDGES = {start: false, end: false};
const KEYS = {ArrowDown: 1, PageDown: 1, End: 1, " ": 1, ArrowUp: -1, PageUp: -1, Home: -1};
const OWN_KEYS = "input, textarea, select, [contenteditable], [role=menu], [aria-haspopup], [data-own-arrows]";
const PRESSABLE = "a, button, [role=button]";

const gesture = createEdgeGesture(config);
let router = null;
let busy = false;
let frame = 0;
let lastFrame = 0;
let shown = 0;
let point = null;
let interrupt = null;
let swallowRepeat = false;

const ease = (value) => (value < 0.5 ? 2 * value * value : 1 - (-2 * value + 2) ** 2 / 2);
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const inIntro = () => "intro" in document.documentElement.dataset;

const nextFrame = () => new Promise((done) => { requestAnimationFrame(done); });

async function tween(seconds, step) {
  const begin = performance.now();
  for(let value = 0; value < 1;) {
    const now = await nextFrame();
    value = Math.min(1, Math.max(0, (now - begin) / (seconds * 1000)));
    step(value);
  }
}

function cover(value) {
  const root = document.documentElement;
  shown = value;
  root.style.setProperty("--cover", value.toFixed(3));
  root.style.setProperty("--cover-gone", config.contentGone);
  if(reduced()) root.dataset.coverFade = "";
  else setTransition(value, 0);
}

function uncover() {
  const root = document.documentElement;
  shown = 0;
  setTransition(0, 0);
  root.style.removeProperty("--cover");
  root.style.removeProperty("--cover-gone");
  delete root.dataset.coverFade;
  delete root.dataset.pageFilling;
  delete root.dataset.pageCovered;
}

const pagePaths = (pathname) => navigation.map(({href}) => localizePath(pathname.split("/")[1], href));

export const neighborOf = (pathname, direction) => neighborPath(pagePaths(pathname), pathname, direction);

const arrival = (path) => waitForPage(path, config.arrivalTimeout, pagePaths(path).includes(path));

function edgesAt(target) {
  const {pathname} = window.location;
  const edges = getPageEdges(pathname);
  const zoomed = (window.visualViewport?.scale ?? 1) > 1.01;
  if(!edges || zoomed || inIntro() || target.closest?.("[role=menu]")) return NO_EDGES;
  return {
    start: Boolean(neighborOf(pathname, -1)) && edges.atStart() && !canScrollInside(target, -1),
    end: Boolean(neighborOf(pathname, 1)) && edges.atEnd() && !canScrollInside(target, 1),
  };
}

async function travel({ path, url = path, side, source }) {
  const root = document.documentElement;
  const from = shown;
  const fade = reduced();
  busy = true;
  cancelAnimationFrame(frame);
  frame = 0;
  gesture.reset();
  let popped = false;
  const pop = new Promise((done) => {
    interrupt = () => {
      popped = true;
      done();
    };
  });

  root.dataset.pageFilling = "";
  await tween(config.fill * (1 - from), (value) => cover(from + (1 - from) * ease(value)));
  root.dataset.pageCovered = "";
  delete root.dataset.pageFilling;

  if(!popped) {
    if(source === "scroll" && stripLocale(path) === "/projects") setActiveProject(side === "end" ? projects.length - 1 : 0);
    router.push(url, {scroll: false});
    const edges = await Promise.race([arrival(path), pop]);
    if(edges && !popped) {
      if(source === "language") window.scrollTo({top: 0, behavior: "instant"});
      else {
        if(side === "start") window.scrollTo({top: 0, behavior: "instant"});
        edges.enter(side, source);
      }
    }
  }
  if(popped) await arrival(window.location.pathname);

  cover(1);
  root.dataset.pageCovered = "";
  await nextFrame();
  await nextFrame();

  await tween(config.clear, (value) => {
    const cleared = ease(value);
    if(fade) root.style.setProperty("--cover", (1 - cleared).toFixed(3));
    else setTransition(1, cleared);
    if(cleared >= config.uncover) delete root.dataset.pageCovered;
  });
  uncover();
  gesture.reset();
  interrupt = null;
  busy = false;
}

function fill(now) {
  const delta = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  const {direction, value, full} = gesture.tick(delta, now);
  const path = full ? neighborOf(window.location.pathname, direction) : null;
  if(path) {
    travel({path, side: direction > 0 ? "start" : "end", source: "scroll"});
    return;
  }
  if(direction === 0) {
    frame = 0;
    uncover();
    return;
  }
  document.documentElement.dataset.pageFilling = "";
  cover(value);
  frame = requestAnimationFrame(fill);
}

function startFilling() {
  if(frame || busy) return;
  lastFrame = performance.now();
  frame = requestAnimationFrame(fill);
}

function consume(event) {
  if(event.cancelable) event.preventDefault();
  event.stopImmediatePropagation();
}

function go(direction) {
  if(busy || inIntro()) return false;
  const path = neighborOf(window.location.pathname, direction);
  if(!path) return false;
  travel({path, side: direction > 0 ? "start" : "end", source: "scroll"});
  return true;
}

function onWheel(event) {
  if((event.ctrlKey || isSideways(event)) && !busy) return;
  const used = gesture.wheel(event.deltaY, event.timeStamp, busy ? NO_EDGES : edgesAt(event.target), performance.now());
  if(!used && !busy) return;
  consume(event);
  startFilling();
}

function onTouchStart(event) {
  if(busy || event.touches.length > 1) {
    point = null;
    gesture.touchEnd(performance.now());
    if(busy) consume(event);
    return;
  }
  const {clientX, clientY} = event.touches[0];
  point = {x: clientX, y: clientY};
  gesture.touchStart(edgesAt(event.target));
}

function onTouchMove(event) {
  if(busy) {
    consume(event);
    return;
  }
  if(!point) return;
  const {clientX, clientY} = event.touches[0];
  const used = gesture.touchMove(point.x - clientX, point.y - clientY, window.innerHeight, performance.now());
  point = {x: clientX, y: clientY};
  if(!used) return;
  consume(event);
  startFilling();
}

function onTouchEnd(event) {
  const used = gesture.touchEnd(performance.now());
  point = null;
  if(used || busy) consume(event);
}

function onKey(event) {
  if(!(event.key in KEYS)) return;
  if(!event.repeat) swallowRepeat = false;
  if(busy || swallowRepeat) {
    swallowRepeat = true;
    consume(event);
    return;
  }
  if(event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if(event.target.closest?.(event.key === " " ? `${OWN_KEYS}, ${PRESSABLE}` : OWN_KEYS)) return;
  const direction = event.key === " " && event.shiftKey ? -1 : KEYS[event.key];
  const edges = edgesAt(event.target);
  if((direction > 0 ? edges.end : edges.start) && go(direction)) {
    swallowRepeat = true;
    consume(event);
  }
}

function onClick(event) {
  if(event.defaultPrevented || event.button !== 0) return;
  if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest?.("a[href]");
  if(!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
  const url = new URL(link.href, window.location.href);
  const from = window.location.pathname;
  if(url.origin !== window.location.origin) return;
  if(busy) {
    event.preventDefault();
    return;
  }
  if(url.pathname === from) {
    const edges = getPageEdges(from);
    if(!edges) return;
    event.preventDefault();
    edges.enter("start", "current");
    return;
  }
  event.preventDefault();
  travel({
    path: url.pathname,
    url: url.pathname + url.search + url.hash,
    side: "start",
    source: stripLocale(url.pathname) === stripLocale(from) ? "language" : "menu",
  });
}

function onPopState() {
  if(busy) {
    interrupt?.();
    return;
  }
  cancelAnimationFrame(frame);
  frame = 0;
  gesture.reset();
  uncover();
}

const LISTENERS = [
  ["wheel", onWheel],
  ["touchstart", onTouchStart],
  ["touchmove", onTouchMove],
  ["touchend", onTouchEnd],
  ["touchcancel", onTouchEnd],
  ["keydown", onKey],
];

export function attachTransitions(nextRouter) {
  router = nextRouter;
  for(const [type, listener] of LISTENERS) window.addEventListener(type, listener, {capture: true, passive: false});
  document.addEventListener("click", onClick, true);
  window.addEventListener("popstate", onPopState);
  return () => {
    for(const [type, listener] of LISTENERS) window.removeEventListener(type, listener, {capture: true});
    document.removeEventListener("click", onClick, true);
    window.removeEventListener("popstate", onPopState);
    if(busy) return;
    cancelAnimationFrame(frame);
    frame = 0;
    gesture.reset();
    uncover();
  };
}

export const transitioner = {go};
