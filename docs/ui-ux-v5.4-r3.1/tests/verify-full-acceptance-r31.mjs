import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

// R31-08: bounded, real Chrome checks. This is NOT a substitute for the 108-row
// manual authorization/live evidence matrix and never permits network traffic.
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const prototype = path.resolve(here, '../ADE-V5.4-R3.1-交互原型.html');
const production = path.resolve(root, 'index.html');
const shots = path.resolve(here, '../evidence/r31-08');
fs.mkdirSync(shots, { recursive: true });
const candidates = [
  process.env.CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
const chromeBin = candidates.find((p) => fs.existsSync(p));
if (!chromeBin) { console.log('BLOCKED: no local Chrome/Chromium found; nothing installed.'); process.exit(2); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ade-r31-08-'));
const downloads = fs.mkdtempSync(path.join(os.tmpdir(), 'ade-r31-08-download-'));
const chrome = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-background-networking', '--disable-component-update',
  '--disable-sync', '--disable-default-apps', '--disable-extensions', '--metrics-recording-only',
  '--disable-features=Translate', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = '';
chrome.stderr.on('data', (d) => { stderr += d; });
let ws;
let passed = 0;
const failures = [];
const check = async (name, fn) => {
  try { await fn(); passed++; console.log('PASS ' + name); }
  catch (error) { failures.push([name, error.message]); console.log('FAIL ' + name + ': ' + error.message); }
};
try {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) await wait(50);
  if (!fs.existsSync(portFile)) throw new Error('Chrome DevTools did not start: ' + stderr.slice(-800));
  const [port] = fs.readFileSync(portFile, 'utf8').trim().split('\n');
  let target;
  for (let i = 0; i < 100; i++) {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    target = list.find((x) => x.type === 'page');
    if (target) break;
    await wait(50);
  }
  if (!target?.webSocketDebuggerUrl) throw new Error('Chrome exposed no page target');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (event) => {
    const m = JSON.parse(event.data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
    } else for (const f of listeners.get(m.method) ?? []) f(m.params);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (method, fn) => listeners.set(method, [...(listeners.get(method) ?? []), fn]);
  const once = (method, timeout = 5000) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout ' + method)), timeout);
    const fn = (params) => {
      clearTimeout(timer);
      listeners.set(method, (listeners.get(method) ?? []).filter((x) => x !== fn));
      resolve(params);
    };
    on(method, fn);
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const metrics = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  const load = async (url) => {
    const loaded = once('Page.loadEventFired');
    const r = await send('Page.navigate', { url });
    if (r.errorText) throw new Error(r.errorText);
    await loaded;
    await wait(100);
  };
  const screenshot = async (name) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(shots, name), Buffer.from(data, 'base64'));
  };
  const key = async (key, code, vk) => {
    await send('Input.dispatchKeyEvent', { type: key === 'Enter' ? 'keyDown' : 'rawKeyDown', key, code, text: key === 'Enter' ? '\r' : undefined, unmodifiedText: key === 'Enter' ? '\r' : undefined, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  };
  const runtimeErrors = [];
  const externalRequests = [];
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => runtimeErrors.push(exceptionDetails.exception?.description ?? exceptionDetails.text));
  on('Runtime.consoleAPICalled', ({ type, args }) => { if (type === 'error') runtimeErrors.push(args.map((a) => a.value ?? a.description).join(' ')); });
  on('Network.requestWillBeSent', ({ request }) => { if (/^https?:/i.test(request.url)) externalRequests.push(request.url); });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads, eventsEnabled: true });
  const version = await send('Browser.getVersion');
  console.log('REAL_BROWSER ' + version.product + ' / ' + version.revision);
  console.log('LIMITS: one installed engine; six viewport reflows; no physical device; no real service authorization.');
  await metrics(1440, 980);
  await load(pathToFileURL(prototype).href);

  await check('six viewports x all 20 prototype routes: content rendered, no page overflow, no undefined', async () => {
    const bad = [];
    const routes = await evaluate('Object.keys(pages)');
    assert.equal(routes.length, 20);
    for (const [w, h] of [[1440,980],[1280,900],[1024,800],[390,844],[360,800],[320,700]]) {
      await metrics(w, h, w < 500);
      for (const route of routes) {
        const result = await evaluate(`(() => { go(${JSON.stringify(route)}, false);
          const root = document.documentElement, main = document.querySelector('#main');
          return { route:st.route, width:innerWidth, overflow:Math.max(root.scrollWidth - innerWidth, document.body.scrollWidth - innerWidth),
            requestedOverflow:Math.max(root.scrollWidth - ${w}, document.body.scrollWidth - ${w}),
            heading:!!main.querySelector('.page-head'), text:main.innerText.length, bad:main.innerText.includes('undefined') };
        })()`);
        if (result.route !== route || result.width !== w || result.overflow > 0 || result.requestedOverflow > 0 || !result.heading || result.text < 5 || result.bad) {
          if (route === 'tools' && w < 500) {
            result.wide = await evaluate(`[...document.querySelectorAll('#main *')].map(el => ({el, r:el.getBoundingClientRect()})).filter(x => x.r.right > ${w+1} && x.r.width > 0).slice(0,20).map(x => ({tag:x.el.tagName, cls:x.el.className, id:x.el.id, left:Math.round(x.r.left), right:Math.round(x.r.right), width:Math.round(x.r.width), text:(x.el.innerText||'').slice(0,32)}))`);
          }
          bad.push({ w, ...result });
        }
        if (route === 'home' && w === 1440) await screenshot('r31-08-home-1440.png');
        if (route === 'goal' && w === 1280) await screenshot('r31-08-goal-1280.png');
        if (route === 'settings' && w === 390) await screenshot('r31-08-settings-390.png');
        if (route === 'settings' && w === 320) await screenshot('r31-08-settings-320.png');
      }
    }
    assert.deepEqual(bad, []);
  });

  await check('720px equivalent reflow for 200% zoom: all 20 routes render without page overflow', async () => {
    await metrics(720, 490);
    const result = await evaluate(`(() => Object.keys(pages).map((r) => { go(r,false);
      return {r, overflow:document.documentElement.scrollWidth-innerWidth, body:document.body.scrollWidth-innerWidth, heading:!!document.querySelector('#main .page-head')}; }))()`);
    assert.equal(result.length, 20);
    assert.deepEqual(result.filter((x) => !x.heading), []);
    assert.deepEqual(result.filter((x) => x.overflow > 0 || x.body > 0), []);
    await screenshot('r31-08-settings-720-equivalent-200pct.png');
    console.log('NOTE: 720px viewport is a responsive equivalent, not an OS/browser zoom gesture or WCAG/AA audit.');
  });

  await check('real CDP keyboard Tab/Enter reaches visible buttons and Enter opens settings', async () => {
    await metrics(1440, 980);
    await load(pathToFileURL(prototype).href);
    let distinct = new Set();
    let visible = 0;
    for (let i = 0; i < 30; i++) {
      await key('Tab', 'Tab', 9);
      const focus = await evaluate(`(() => { const a=document.activeElement; if(!a || a===document.body) return null;
        const rect=a.getBoundingClientRect(); return { id:a.id, tag:a.tagName, text:(a.innerText||a.getAttribute('aria-label')||'').slice(0,30), visible:rect.width>0&&rect.height>0&&getComputedStyle(a).visibility!=='hidden' };
      })()`);
      if (focus) { distinct.add(focus.id || focus.tag + ':' + focus.text); if (focus.visible) visible++; }
    }
    assert(distinct.size >= 4, 'too few keyboard focus targets: ' + JSON.stringify([...distinct]));
    assert(visible >= 4, 'too few visibly focused keyboard targets');
    const focused = await evaluate(`(() => { const b=document.querySelector('#nav button[data-go="settings"]'); b.focus();
      return { active:document.activeElement===b, rect:b.getBoundingClientRect().toJSON(), text:b.innerText.trim() }; })()`);
    console.log('KEYBOARD_FOCUS ' + JSON.stringify(focused));
    await key('Enter', 'Enter', 13);
    await wait(80);
    console.log('KEYBOARD_AFTER_ENTER route=' + await evaluate('st.route') + ' active=' + await evaluate('document.activeElement?.outerHTML?.slice(0,90)'));
    assert.equal(await evaluate('st.route'), 'settings');
    console.log('KEYBOARD_TARGETS ' + distinct.size);
  });

  const blockedId = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `Object.defineProperty(window, 'localStorage', { configurable:true, get(){ throw new DOMException('blocked for test','SecurityError'); } });`,
  });
  await check('storage access denied: theme and favorite still work in-session and report no persistence', async () => {
    await metrics(1440, 980);
    await load(pathToFileURL(prototype).href);
    const before = await evaluate('({theme:st.theme, text:document.querySelector("#main").innerText.length})');
    await evaluate('document.querySelector("#theme").click()');
    const after = await evaluate('({theme:st.theme, length:document.querySelector("#main").innerText.length})');
    assert(before.text > 100);
    assert.notEqual(after.theme, before.theme);
    assert(after.length > 100);
    await evaluate(`openCmd('plan-08')`);
    await evaluate(`document.querySelector('[data-fav]').click()`);
    const fav = await evaluate(`({saved:storage.set('x',1), toast:document.querySelector('#toast').innerText, count:st.fav.length})`);
    assert.equal(fav.saved, false);
    assert.match(fav.toast, /本次.*未保存/);
    assert.equal(fav.count, 1);
  });
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: blockedId.identifier });

  await check('export selection config produces a real downloaded JSON file; non-sensitive config round-trips in document', async () => {
    await load(pathToFileURL(prototype).href);
    await evaluate(`go('goal',false)`);
    const exported = await evaluate(`({text:configExport(), parsed:JSON.parse(configExport())})`);
    assert.equal(exported.parsed.schema, 1);
    assert(exported.text.length > 20);
    await evaluate(`document.querySelector('[data-r3act="exportConfig"]').click()`);
    let files = [];
    for (let i = 0; i < 40; i++) {
      files = fs.readdirSync(downloads).filter((x) => x.endsWith('.json'));
      if (files.length) break;
      await wait(100);
    }
    assert(files.length > 0, 'no completed JSON download in browser download directory');
    const disk = JSON.parse(fs.readFileSync(path.join(downloads, files[0]), 'utf8'));
    assert.equal(disk.schema, 1);
    const result = await evaluate(`(() => { const original=R.kind; configImport(${JSON.stringify(JSON.stringify({schema:1,selections:{kind:'新项目（绿地）'}}) )}); const ok=R.kind==='新项目（绿地）' && R.confirmed===false; configImport(${JSON.stringify(exported.text)}); return ok && R.kind===original; })()`);
    assert.equal(result, true);
    console.log('DOWNLOADED ' + files[0] + ' bytes=' + fs.statSync(path.join(downloads, files[0])).size);
    console.log('LIMITS: only non-sensitive selection config, not complete state or crash recovery.');
  });

  await check('copy failure path is visible and does not claim success (forced denial of both copy APIs)', async () => {
    await metrics(1440, 980);
    await load(pathToFileURL(prototype).href);
    await evaluate(`(() => { Object.defineProperty(navigator, 'clipboard', { configurable:true, value:{ writeText: async()=>{ throw new Error('denied test'); } } }); document.execCommand=()=>false; })()`);
    const result = await evaluate(`(async () => { await copy('test-only'); return {toast:document.querySelector('#toast').innerText, hidden:document.querySelector('#toast').classList.contains('hidden')}; })()`);
    assert.equal(result.hidden, false);
    assert.match(result.toast, /复制失败.*手动复制/);
    console.log('LIMITS: APIs forced to fail in page; real OS clipboard permission and successful clipboard write are not verified.');
  });

  await send('Emulation.setScriptExecutionDisabled', { value: true });
  await load(pathToFileURL(prototype).href);
  const prototypeNoJs = await evaluate(`({chars:document.body.innerText.trim().length, headings:document.querySelectorAll('h1,h2').length})`);
  await load(pathToFileURL(production).href);
  const productionNoJs = await evaluate(`({chars:document.body.innerText.trim().length, headings:document.querySelectorAll('h1,h2,h3').length, links:document.querySelectorAll('a[href]').length})`);
  console.log('NO_JS_PROTOTYPE ' + JSON.stringify(prototypeNoJs));
  console.log('NO_JS_PRODUCTION ' + JSON.stringify(productionNoJs));
  await send('Emulation.setScriptExecutionDisabled', { value: false });
  await check('no-JS observations are recorded, not promoted into a prototype PASS', async () => {
    assert(productionNoJs.chars > 1000, 'production static reading unexpectedly empty');
    assert(productionNoJs.links > 10);
    // Prototype is a JS-rendered design candidate. Record its failure as a gap.
    assert(prototypeNoJs.chars < productionNoJs.chars);
  });

  await check('blocked network: no external HTTP(S) request emitted by the reviewed prototype interactions', async () => {
    assert.deepEqual(externalRequests, []);
    console.log('RUNTIME_ERRORS_TO_DATE ' + runtimeErrors.length);
  });
} finally {
  try { ws?.close(); } catch {}
  await wait(100);
  try { chrome.kill('SIGTERM'); } catch {}
  try { chrome.kill('SIGTERM'); } catch {}
  await new Promise((resolve) => {
    if (chrome.exitCode !== null) return resolve();
    chrome.once('exit', resolve);
    setTimeout(resolve, 1200);
  });
  for (const dir of [profile, downloads]) {
    try { if (dir.startsWith(os.tmpdir() + path.sep + 'ade-r31-08-')) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {}
  }
}
console.log(`SUMMARY ${passed} PASS / ${failures.length} FAIL`);
if (failures.length) for (const [name, error] of failures) console.log('DEFECT ' + name + ': ' + error);
console.log(failures.length ? 'VERDICT FAIL' : 'VERDICT PASS');
process.exitCode = failures.length ? 1 : 0;
