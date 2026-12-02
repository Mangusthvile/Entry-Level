/*
  Checks the game in a hidden Edge window at 1366 x 650 (Version 1.11, written
  overnight; PLAN.md section 2: nothing may scroll or be cut off at that size).

    npm run dev                                      the game must be running on port 5173
    node scripts/edge/run.mjs scripts/edge/play.mjs  a whole run through the real screens
    node scripts/edge/run.mjs scripts/edge/dictionary.mjs        every Dictionary page measured
    node scripts/edge/run.mjs scripts/edge/rulebook-beside-watch.mjs
    node scripts/edge/run.mjs scripts/edge/watch-facts.mjs       facts inside the watch's dial
                                                     (IDS=EDU01,AI05 ROLL=1 for some, with a roll)

  Pictures go to %TEMP%\shots (or SHOTS=folder). Page errors are printed at the end.
  CHAR='{"name":"Pat","interest":"software","finance":"poor","type":"ESTJ","boost":true}'
  picks the character for play.mjs (boost: strong stats after graduation, to reach the ending).
  LOGPAGE=1 prints the scenario's progress lines as they happen.

  A scenario exports default async ({ go, ev, shot, click, clickSel, clickText, wait, measure, log }) => {}.
    go(url)      open a page          ev(js)       run JavaScript in it, get the answer back
    shot(name)   save a picture       measure()    things off the screen or cut off by a box
    click(x, y), clickSel(css), clickText(words)   real mouse clicks

  Three traps (learned the hard way):
  - After a JS file changes, Vite serves it as file.js?t=..., so a scenario's
    import('/src/ui/router.js') gets a second copy ("No screen named ..."). Restart
    npm run dev before a scripted pass, and don't edit JS files while one runs (Vite
    reloads the page and the scenario stops).
  - Click with element.click() inside ev() rather than holding on to an element
    across a redraw: most screens redraw on every click, so an element found before
    the click is gone after it.
  - Test runs must not reach the High Scores: this script blocks api/high-scores.
*/
import { spawn, execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const scenario = process.argv[2];
const port = Number(process.argv[3] ?? 9333);
const OUT = process.env.SHOTS ?? join(tmpdir(), 'shots');
const W = Number(process.env.W ?? 1366), H = Number(process.env.H ?? 650);

const profile = mkdtempSync(join(tmpdir(), 'edgeprof-'));
const proc = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 50; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    target = list.find((t) => t.type === 'page');
    if (target) break;
  } catch {}
  await sleep(200);
}
if (!target) { console.error('no edge'); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pending = new Map();
const errors = [];
ws.addEventListener('message', (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  if (process.env.LOGPAGE && msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'log' && String(msg.params.args[0]?.value ?? '').startsWith('@')) console.log('PAGE', msg.params.args.map((a) => a.value ?? a.description).join(' '));
  if (msg.method === 'Page.frameNavigated' && !msg.params.frame.parentId) console.log('NAVIGATED', msg.params.frame.url);
});
const send = (method, params = {}) => new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
await send('Runtime.enable');
await send('Page.enable');
// Test runs must never reach the user's High Scores file (scripts/saves-plugin.js).
await send('Network.enable');
await send('Network.setBlockedURLs', { urls: ['*api/high-scores*'] });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

const api = {
  errors,
  // GAME_PORT=5174 when the game runs on another port (the scenarios say 5173).
  async go(url) { url = url.replace(':5173', `:${process.env.GAME_PORT ?? 5173}`); await send('Page.navigate', { url }); await sleep(1500); },
  async ev(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? JSON.stringify(r.result.exceptionDetails));
    return r.result?.result?.value;
  },
  async shot(name, clip) {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    const fs = await import('node:fs');
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(join(OUT, `${name}.jpg`), Buffer.from(r.result.data, 'base64'));
    return join(OUT, `${name}.jpg`);
  },
  async click(x, y) {
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  },
  async clickSel(sel) {
    const box = await api.ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (!box) throw new Error('no element ' + sel);
    await api.click(box.x, box.y);
    await sleep(250);
  },
  async clickText(text, sel = 'button') {
    const box = await api.ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.textContent.trim().includes(${JSON.stringify(text)}) && x.getBoundingClientRect().width); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (!box) throw new Error('no button with ' + text);
    await api.click(box.x, box.y);
    await sleep(400);
  },
  wait: sleep,
  // Things that leave the screen or are clipped inside a box that hides overflow.
  async measure() {
    return api.ev(`(() => {
      const out = [];
      const W = innerWidth, H = innerHeight;
      if (document.documentElement.scrollHeight > H + 1) out.push('page scrolls: ' + document.documentElement.scrollHeight);
      for (const e of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(e);
        if (cs.display === 'none' || cs.visibility === 'hidden' || e.closest('[hidden]')) continue;
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (cs.position !== 'fixed' && (r.bottom > H + 1 || r.right > W + 1) && e.children.length === 0 && e.textContent.trim()) out.push('off screen: ' + (e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 40) + ' ' + Math.round(r.bottom));
        if ((cs.overflow === 'hidden' || cs.overflowY === 'hidden') && e.scrollHeight > e.clientHeight + 2 && e.textContent.trim() && !e.matches('.icon, i, svg')) out.push('clipped: ' + (e.className || e.tagName) + ' by ' + (e.scrollHeight - e.clientHeight) + 'px: ' + e.textContent.trim().slice(0, 50));
      }
      return out.slice(0, 40);
    })()`);
  },
  log: (...a) => console.log(...a),
};

try {
  const mod = await import(pathToFileURL(scenario).href);
  await mod.default(api);
} catch (e) {
  console.error('SCENARIO ERROR', e.message);
} finally {
  if (errors.length) console.log('PAGE ERRORS:', [...new Set(errors)].slice(0, 20));
  ws.close();
  try { execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: 'ignore' }); } catch {}
  // Edge's helpers outlive the launcher: stop every process using this run's profile.
  const name = profile.split(/[\\/]/).pop();
  const ps = `Get-CimInstance Win32_Process -Filter "name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${name}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`;
  try { execSync(`powershell -NoProfile -EncodedCommand ${Buffer.from(ps, 'utf16le').toString('base64')}`, { stdio: 'ignore' }); } catch {}
  process.exit(0);
}
