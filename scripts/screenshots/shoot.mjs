import {spawn} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const output = join(root, "public/textures/projects");
const chromePath = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const port = 9335;
const settleMs = 7000;

const desktop = {width: 1440, height: 960, deviceScaleFactor: 2, mobile: false};
const phoneSite = {width: 390, height: 714, deviceScaleFactor: 2, mobile: true};
const phoneFrame = {width: 390, height: 844, deviceScaleFactor: 2, mobile: false};
const iphoneAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";

const source = readFileSync(join(root, "data/projects.js"), "utf8");
const {projects} = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
const only = process.argv.slice(2);
const selected = only.length ? projects.filter(({id}) => only.includes(id)) : projects;
const unknown = only.filter((id) => !projects.some((project) => project.id === id));
if(unknown.length) console.log(`unknown ids: ${unknown.join(", ")}`);

const profile = mkdtempSync(join(tmpdir(), "shots-"));
const chrome = spawn(chromePath, [
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--headless=new", "--hide-scrollbars",
  "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--no-first-run", "--no-default-browser-check", "about:blank",
], {stdio: "ignore"});

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const pending = new Map();
const events = [];
let socket;
let lastId = 0;

const send = (method, params = {}) => new Promise((done, fail) => {
  const id = ++lastId;
  pending.set(id, {done, fail});
  socket.send(JSON.stringify({id, method, params}));
});

const evaluate = async (expression) =>
  (await send("Runtime.evaluate", {expression, awaitPromise: true, returnByValue: true})).result.value;

async function connect() {
  for(let attempt = 0; attempt < 50; attempt++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = targets.find((target) => target.type === "page");
      if(page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}

async function open(url, metrics, userAgent = "") {
  await send("Emulation.setDeviceMetricsOverride", metrics);
  await send("Emulation.setTouchEmulationEnabled", {enabled: metrics.mobile, maxTouchPoints: metrics.mobile ? 5 : 1});
  await send("Emulation.setUserAgentOverride", {userAgent});
  events.length = 0;
  const {errorText} = await send("Page.navigate", {url});
  if(errorText) throw new Error(`the site did not open (${errorText})`);
  const start = Date.now();
  while(!events.includes("Page.loadEventFired") && Date.now() - start < 30000) await sleep(200);
}

async function acceptCookies(label) {
  if(!label) return;
  const clicked = await evaluate(`(() => {
    const found = [];
    const walk = (node) => {
      for(const element of node.querySelectorAll("*")) {
        if(element.shadowRoot) walk(element.shadowRoot);
        const text = element.tagName === "INPUT" ? element.value : element.children.length === 0 ? element.textContent.trim() : null;
        if(text === ${JSON.stringify(label)}) found.push(element);
      }
    };
    walk(document);
    if(!found.length) return false;
    (found[0].closest("button, a, [role=button]") ?? found[0]).click();
    return true;
  })()`);
  if(clicked) await sleep(1500);
}

async function capture(format) {
  const {data} = await send("Page.captureScreenshot", {format, quality: format === "png" ? undefined : 88});
  return Buffer.from(data, "base64");
}

function save(name, buffer) {
  writeFileSync(join(output, name), buffer);
  console.log(`  ${name} ${Math.round(buffer.length / 1024)} KB`);
}

async function shoot(project) {
  const {id, site, cookieAccept} = project;
  console.log(`${id} — ${site}`);

  await open(site, desktop);
  await sleep(settleMs);
  await acceptCookies(cookieAccept);
  save(`${id}.webp`, await capture("webp"));

  await open(site, phoneSite, iphoneAgent);
  await sleep(settleMs);
  await acceptCookies(cookieAccept);
  const shot = await capture("png");

  await open(pathToFileURL(join(here, "phone-frame.html")).href, phoneFrame);
  await evaluate(`render("data:image/png;base64,${shot.toString("base64")}", ${JSON.stringify(new URL(site).hostname.replace(/^www\./, ""))})`);
  const start = Date.now();
  while(!(await evaluate("document.body.dataset.ready === 'true'")) && Date.now() - start < 10000) await sleep(100);
  save(`${id}-mobile.webp`, await capture("webp"));
}

try {
  socket = new WebSocket(await connect());
  await new Promise((done) => socket.addEventListener("open", done));
  socket.addEventListener("message", ({data}) => {
    const message = JSON.parse(data);
    if(message.id && pending.has(message.id)) {
      const {done, fail} = pending.get(message.id);
      pending.delete(message.id);
      if(message.error) fail(new Error(message.error.message));
      else done(message.result);
    } else if(message.method) {
      events.push(message.method);
    }
  });
  await send("Page.enable");

  for(const project of selected) {
    try {
      await shoot(project);
    } catch(error) {
      console.log(`  failed: ${error.message}`);
    }
  }
} finally {
  socket?.close();
  chrome.kill();
  await sleep(500);
  rmSync(profile, {recursive: true, force: true});
}
