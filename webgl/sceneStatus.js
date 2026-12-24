// A bridge between the 3D scene and the regular page: the canvas runs in its own React tree,
// so the scene writes its state here and the interface reads it.
import {printCount} from '@/webgl/Avatar/prints';

let status = {hasFigure: false, lampOn: false, printsFound: 0, printsTotal: printCount};
let figures = 0;
let angle = 0;
const found = new Set();
const statusListeners = new Set();
const angleListeners = new Set();
const printListeners = new Set();

function setStatus(next) {
  if(Object.keys(next).every((key) => status[key] === next[key])) return;
  status = {...status, ...next};
  statusListeners.forEach((listener) => listener());
}

export const getStatus = () => status;

export function subscribeStatus(listener) {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

// counted, because a hidden route can release its figure after the new route has added one
export function addFigure() {
  figures += 1;
  setStatus({hasFigure: true});
  return () => {
    figures -= 1;
    setStatus({hasFigure: figures > 0, lampOn: false});
  };
}

export const setLampOn = (lampOn) => setStatus({lampOn});

export function markPrintFound(id) {
  if(found.has(id)) return;
  found.add(id);
  setStatus({printsFound: found.size});
  printListeners.forEach((listener) => listener(id, found.size, printCount));
}

// each newly found print, as it happens
export function subscribePrintFound(listener) {
  printListeners.add(listener);
  return () => printListeners.delete(listener);
}

// the angle changes every frame, so its readers get a value instead of a React update
export function setAngle(degrees) {
  const next = Math.round(((degrees % 360) + 360) % 360) % 360;
  if(next === angle) return;
  angle = next;
  angleListeners.forEach((listener) => listener(angle));
}

// the project the slider has chosen; the laptop reads it every frame, so a plain getter is enough
let activeProject = 0;

export const getActiveProject = () => activeProject;

export function setActiveProject(index) {
  activeProject = index;
}

// the slide open on the about section; the head reads it every frame
let aboutSlide = 0;

export const getAboutSlide = () => aboutSlide;

export function setAboutSlide(index) {
  aboutSlide = index;
}

export function subscribeAngle(listener) {
  angleListeners.add(listener);
  listener(angle);
  return () => angleListeners.delete(listener);
}

// how far the home page story has gone (see webgl/storyConfig.js): written by the page on scroll,
// read by the scene every frame, so a plain value is enough; 0 on every other page
let storyProgress = 0;

export const getStoryProgress = () => storyProgress;

export function setStoryProgress(progress) {
  storyProgress = progress;
}

// the avatar's outline on screen, rebuilt every frame: for each horizontal band of the canvas, the leftmost and
// rightmost pixel the figure covers ({left, right, rows, width, height}), or null without the avatar
let silhouette = null;

export const getSilhouette = () => silhouette;

export function setSilhouette(next) {
  silhouette = next;
}

// the home page story on phones, drawn by the scene behind the avatar as one block (webgl/Story/StoryText.js).
// The page lays it out and sets it here again when the layout changes; every frame it moves it in place
// ({text, x, top, width, fontSize, lineHeight, viewHeight, visible}, in canvas pixels), so the scene reads it
// directly. null where the page doesn't hand the story to the scene.
let storyText = null;
const storyTextListeners = new Set();

export const getStoryText = () => storyText;

export function setStoryText(next) {
  if(next === storyText) return;
  storyText = next;
  storyTextListeners.forEach((listener) => listener());
}

export function subscribeStoryText(listener) {
  storyTextListeners.add(listener);
  return () => storyTextListeners.delete(listener);
}

// the symbol flood between two pages (see components/layout/PageTransition): flood 0..1 fills the screen from its
// edges to the center, reveal 0..1 clears it from the center outward; both 0 while a page is open
let transition = {flood: 0, reveal: 0};

export const getTransition = () => transition;

export function setTransition(flood, reveal) {
  transition = {flood, reveal};
}

// the contacts page icon (see webgl/ContactIcon): the icon of the contact chosen in the terminal ({path, stroke},
// a 24 by 24 SVG path), and when the last pulse was sent by "open" or "copy"
let contactIcon = {icon: null, pulse: 0};

export const getContactIcon = () => contactIcon;

export function setContactIcon(icon) {
  contactIcon = {...contactIcon, icon};
}

export function sendContactPulse() {
  contactIcon = {...contactIcon, pulse: performance.now()};
}

// whether anything on screen is drawn brighter than 1 this frame: only such pixels glow, so Bloom runs only then
// (see webgl/effects/GatedBloomEffect.js). Set from frame callbacks, read and cleared once per frame by Bloom
let glow = false;
// off where Bloom should add nothing at all (phones on the home page), whatever asks for it
let glowAllowed = true;

export function allowGlow(allowed) {
  glowAllowed = allowed;
}

export function requestGlow() {
  glow = true;
}

export function takeGlow() {
  const was = glow && glowAllowed;
  glow = false;
  return was;
}

// when the first-visit intro handed the page over (performance.now()), so the figure fades in with the page;
// 0 when it hasn't
let introReveal = 0;

export const getIntroReveal = () => introReveal;

export function setIntroReveal(time) {
  introReveal = time;
}

// what the intro waits for before it hands the page over, by name: the figure's shaders, so it doesn't appear
// with a stall (see AvatarModel). Holding the same name again changes nothing
const introHolds = new Set();

export const introHeld = () => introHolds.size > 0;

export function holdIntro(name) {
  introHolds.add(name);
}

export function releaseIntro(name) {
  introHolds.delete(name);
}
