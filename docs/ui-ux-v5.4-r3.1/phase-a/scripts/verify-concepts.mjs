#!/usr/bin/env node
// Real-browser verification of the three Phase A design candidates only.
// It does NOT replace Phase D visual regression of the formal product.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { openChrome } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PHASE = path.resolve(HERE, '..');
const DOCS = path.resolve(PHASE, '..', '..');
const SHOTS = path.join(PHASE, 'screenshots');
const EXPORTS = path.join(PHASE, 'evidence', 'exports');
const REPORT = path.join(PHASE, 'evidence', 'verification-report.json');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/markdown; charset=utf-8' };

function startServer() {
  return new Promise((resolve) => {
    const requests = [];
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url, 'http://127.0.0.1');
        let pathname;
        try { pathname = decodeURIComponent(url.pathname); } catch { pathname = url.pathname; }
        requests.push({ method: req.method, path: pathname });
        if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
        const target = path.resolve(DOCS, '.' + pathname);
        if (!target.startsWith(DOCS + path.sep)) { res.writeHead(403); res.end('forbidden'); return; }
        const data = await fs.promises.readFile(target);
        res.writeHead(200, { 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(req.method === 'HEAD' ? undefined : data);
      } catch (error) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('not found: ' + (error.code || error.message));
      }
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}`, requests }));
  });
}

const results = [];
const metrics = [];
const captures = [];
let current = null;
function check(id, ok, detail = '') {
  results.push({ concept: current, id, ok: Boolean(ok), detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${current || 'run'} ${id}${ok ? '' : ' :: ' + (typeof detail === 'string' ? detail : JSON.stringify(detail))}`);
}
function finish(id, value) { results.push({ concept: current, id, ok: true, detail: value, informational: true }); console.log(`INFO ${current} ${id} :: ${JSON.stringify(value)}`); }

const { server, origin, requests } = await startServer();
let b = await openChrome();
let browserRuns = 0;
const allRuntimeErrors = [];
let runError = null;
let ctx = null;
async function setupBrowser(client) {
  await client.send('Browser.grantPermissions', { origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] });
  await client.send('Page.bringToFront');
  await client.setViewport(1440, 980, false);
}
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const trace = (...args) => { if (process.env.DEBUG) console.log('[trace]', ...args); };

async function reload(clear = false, persist = false) {
  trace('reload start', ctx.concept, { clear, persist, seq: ctx.seq });
  if (clear) { await b.send('Storage.clearDataForOrigin', { origin, storageTypes: 'local_storage' }); trace('storage cleared'); }
  const url = `${ctx.base}?audit=${ctx.concept}-${Date.now()}-${ctx.seq++}${persist ? '&persist=1' : ''}`;
  trace('navigate', url);
  await b.navigate(url);
  trace('navigate done');
  await wait(140);
  ctx.current = url;
  return url;
}
async function go(route) {
  await b.navigate(`${ctx.current}#${route}`);
  await wait(170);
}
async function top() { await b.evaluate('window.scrollTo(0,0)'); await wait(90); }
async function shot(name, fullPage = false) {
  const file = path.join(SHOTS, name);
  await top();
  await b.screenshot(file, { fullPage });
  captures.push(path.relative(PHASE, file));
  return file;
}
async function click(sel) {
  const ok = await b.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
  await wait(140);
  return ok;
}
async function fill(sel, value) {
  const ok = await b.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await wait(120);
  return ok;
}
async function focusSel(sel) {
  return b.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.focus(); return document.activeElement === el; })()`);
}
const KEYS = { Enter: { key: 'Enter', code: 'Enter', vk: 13, text: '\r' }, Escape: { key: 'Escape', code: 'Escape', vk: 27 }, Tab: { key: 'Tab', code: 'Tab', vk: 9 }, ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', vk: 39 }, ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', vk: 37 } };
async function press(key) {
  const k = KEYS[key];
  const base = { key: k.key, code: k.code, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk };
  if (k.text) await b.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: k.text });
  else await b.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  await wait(150);
}
async function hash() { return b.evaluate('location.hash'); }
async function bodyText() { return b.evaluate('document.body.innerText'); }
async function active() {
  return b.evaluate(`(() => { const e = document.activeElement; return { tag: e?.tagName || '', id: e?.id || '', cls: typeof e?.className === 'string' ? e.className : '', name: e?.getAttribute?.('name') || '', text: (e?.innerText || e?.value || '').trim().slice(0, 80) }; })()`);
}
async function layout(route, viewport) {
  await top();
  const m = await b.evaluate(`(() => {
    const root = document.documentElement, body = document.body;
    const main = document.querySelector('#main') || body;
    const visible = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
    const h1s = [...document.querySelectorAll('#main h1, main h1')].filter(visible).map(e => ({ text: e.innerText.replace(/\\s+/g, ' ').trim().slice(0, 90), px: parseFloat(getComputedStyle(e).fontSize) }));
    const outside = [...document.querySelectorAll('body *')].filter(e => { if (!visible(e)) return false; const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).slice(0, 6).map(e => ({ tag: e.tagName, cls: typeof e.className === 'string' ? e.className.slice(0, 50) : '', left: Math.round(e.getBoundingClientRect().left), right: Math.round(e.getBoundingClientRect().right) }));
    return {
      viewport: { width: innerWidth, height: innerHeight }, scrollWidth: root.scrollWidth, scrollHeight: root.scrollHeight,
      overflowX: root.scrollWidth > innerWidth + 1,
      bodyFontPx: parseFloat(getComputedStyle(body).fontSize), mainFontPx: parseFloat(getComputedStyle(main).fontSize),
      mainTextLength: main.innerText.trim().length,
      h1Count: h1s.length, h1s, buttons: [...document.querySelectorAll('button')].filter(visible).length,
      links: [...document.querySelectorAll('a[href]')].filter(visible).length,
      inputs: [...document.querySelectorAll('input, select, textarea')].filter(visible).length,
      navLabels: [...document.querySelectorAll('#mainnav a')].filter(visible).map(e => e.innerText.replace(/\\s+/g, ' ').trim()).slice(0, 12),
      outside
    };
  })()`);
  metrics.push({ concept: ctx.concept, route, ...viewport, ...m });
  check(`layout-${viewport.kind}-${route}`, !m.overflowX, m);
  return m;
}
async function waitFiles(dir, expected, timeout = 4500) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const files = fs.readdirSync(dir).filter(f => !f.endsWith('.crdownload')).sort();
    if (files.length >= expected) return files;
    await wait(120);
  }
  return fs.readdirSync(dir).filter(f => !f.endsWith('.crdownload')).sort();
}
function draft(goal, objective) {
  return {
    validShape: Boolean(goal && typeof goal === 'object' && goal.$schema && goal.draftId && goal.title && goal.objective && goal.project && goal.authorization),
    statusDraft: goal?.status === 'draft',
    notIssued: goal?.authorization?.issued === false,
    objective: String(goal?.objective || '').includes(objective),
    tasks: Array.isArray(goal?.tasks) ? goal.tasks.length : -1,
    acceptance: Array.isArray(goal?.acceptance) ? goal.acceptance.length : -1,
    unknowns: Array.isArray(goal?.unknowns) ? goal.unknowns.length : -1
  };
}

async function commonKeyboard() {
  const before = await active();
  await press('Tab');
  const after = await active();
  const focusRing = await b.evaluate(`(() => { const e = document.activeElement, s = getComputedStyle(e); return { outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, boxShadow: s.boxShadow }; })()`);
  const changed = before.id !== after.id || before.tag !== after.tag || before.name !== after.name || before.text !== after.text;
  check('keyboard-tab-moves-focus', changed, { before, after });
  check('keyboard-focus-indicator-visible', focusRing.outlineStyle !== 'none' || (focusRing.boxShadow && focusRing.boxShadow !== 'none'), focusRing);
}
async function overlaySearch() {
  const focused = await focusSel('#openSearch');
  await press('Enter');
  const opened = await b.evaluate(`(() => { const el = document.querySelector('#searchOverlay'); return Boolean(el && !el.hidden && getComputedStyle(el).display !== 'none'); })()`);
  const inputFocused = await b.evaluate(`document.activeElement === document.querySelector('#globalSearchInput')`);
  check('search-keyboard-open', focused && opened, { focused, opened });
  check('search-input-autofocus', inputFocused);
  await fill('#globalSearchInput', 'Goal');
  const search = await b.evaluate(`(() => { const el = document.querySelector('#searchResults'); const text = el.innerText.trim(); return { text: text.slice(0, 220), length: text.length, controls: el.querySelectorAll('a,button').length }; })()`);
  check('search-real-input-has-results', search.length > 10 && /goal/i.test(search.text), search);
  await shot(`${ctx.concept}-desktop-search.png`);
  await press('Escape');
  const closed = await b.evaluate(`document.querySelector('#searchOverlay').hidden === true`);
  const restored = await b.evaluate(`document.activeElement === document.querySelector('#openSearch')`);
  check('search-escape-closes', closed);
  check('search-focus-restored', restored, await active());
}
async function overlayConnect() {
  const focused = await focusSel('#openConnect');
  await press('Enter');
  const state = await b.evaluate(`(() => { const overlay = document.querySelector('#connectOverlay'); const body = document.querySelector('#connectBody'); return { open: Boolean(overlay && !overlay.hidden), text: body ? body.innerText : '' }; })()`);
  const required = ['基础', 'AI', 'GitHub', '综合', 'NOT_RUN', '模拟'];
  check('connect-keyboard-open', focused && state.open, { focused, open: state.open });
  check('connect-modes-and-evidence-boundary-shown', required.every(w => state.text.includes(w)), { missing: required.filter(w => !state.text.includes(w)), text: state.text.slice(0, 320) });
  await shot(`${ctx.concept}-desktop-connect.png`);
  await press('Escape');
  const closed = await b.evaluate(`document.querySelector('#connectOverlay').hidden === true`);
  const restored = await b.evaluate(`document.activeElement === document.querySelector('#openConnect')`);
  check('connect-escape-closes', closed);
  check('connect-focus-restored', restored, await active());
}
const ALL_ROUTES = ['home', 'diagnose', 'needs', 'feedback', 'flow', 'goal', 'ui', 'maint', 'test', 'commands', 'command?id=ui-01', 'favorites', 'environment', 'database', 'tools', 'library?tab=chapters', 'library?tab=glossary', 'thinking', 'atlas'];
async function smokeAllRoutes(concept) {
  const files = { a: 'focus.html', b: 'wayfinder.html', c: 'signal.html' };
  ctx = { concept, file: files[concept], base: `${origin}/ui-ux-v5.4-r3.1/phase-a/concepts/${files[concept]}`, seq: 0, current: '' };
  await reload(true);
  current = `${concept}:routes`;
  await b.setViewport(1440, 980, false);
  for (const [i, route] of ALL_ROUTES.entries()) {
    await go(route);
    const m = await b.evaluate(`(() => {
      const root = document.documentElement, main = document.querySelector('#main') || document.body;
      const text = (main.innerText || '').trim();
      return {
        len: text.length,
        hasBad: /undefined|NaN|\\[object Object\\]/.test(text),
        overflowX: root.scrollWidth > innerWidth + 1,
        hash: location.hash,
        h1: (document.querySelector('main h1, #main h1')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80)
      };
    })()`);
    check(`route-smoke-${String(i + 1).padStart(2, '0')}-${route.split('?')[0]}`, m.len > 60 && !m.hasBad && !m.overflowX && m.hash.startsWith('#' + route.split('?')[0]) && m.h1.length > 0, { route, ...m });
  }
}

async function runNoJsIsolated() {
  const cases = [
    { concept: 'a', file: 'focus.html', expected: ['无脚本', '先决定下一步', '发现需求'] },
    { concept: 'b', file: 'wayfinder.html', expected: ['无脚本', '先看地图', '发现需求'] },
    { concept: 'c', file: 'signal.html', expected: ['JavaScript', '信号台', '静态百科', 'README'] }
  ];
  for (const item of cases) {
    current = item.concept;
    const nb = await openChrome();
    try {
      await nb.setViewport(1440, 980, false);
      await nb.send('Emulation.setScriptExecutionDisabled', { value: true });
      await nb.send('Page.navigate', { url: `${origin}/ui-ux-v5.4-r3.1/phase-a/concepts/${item.file}?audit=${item.concept}-nojs` });
      await wait(700);
      const png = path.join(SHOTS, `${item.concept}-desktop-nojs.png`);
      await nb.screenshot(png);
      captures.push(path.relative(PHASE, png));
      await nb.send('Emulation.setScriptExecutionDisabled', { value: false });
      await wait(150);
      const text = await nb.evaluate('document.body.innerText');
      check('no-js-fallback-visible', item.expected.every(w => text.includes(w)), { missing: item.expected.filter(w => !text.includes(w)), text: text.slice(0, 360) });
    } catch (error) {
      check('no-js-fallback-visible', false, error.message);
    } finally {
      try { await nb.close(); } catch { /* ignore */ }
    }
  }
}
async function downloadsAndClipboard(objective, mode) {
  const dir = path.join(EXPORTS, ctx.concept);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir, eventsEnabled: true });
  const cfg = mode === 'a' ? { tab: (k) => `[data-preview-tab="${k}"]`, md: '[data-goal-export="md-copy"]', json: '[data-goal-export="json-copy"]', mdDl: '[data-goal-export="md-download"]', jsonDl: '[data-goal-export="json-download"]', body: '#goalPreviewText' }
    : mode === 'b' ? { tab: (k) => `[data-pv-tab="${k}"]`, md: '[data-b-export="md-copy"]', json: '[data-b-export="json-copy"]', mdDl: '[data-b-export="md-download"]', jsonDl: '[data-b-export="json-download"]', body: '#bPvBody' }
    : { tab: (k) => `[data-mf-tab="${k}"]`, md: '[data-mf-export="md-copy"]', json: '[data-mf-export="json-copy"]', mdDl: '[data-mf-export="md-download"]', jsonDl: '[data-mf-export="json-download"]', body: '#sigManifestBody' };
  const preview = async (kind) => {
    await click(cfg.tab(kind));
    return (await b.evaluate(`document.querySelector(${JSON.stringify(cfg.body)})?.innerText.trim() || ''`));
  };
  const md1 = await preview('markdown');
  check('preview-markdown-contains-objective', md1.includes(objective) && md1.includes('draft'), md1.slice(0, 260));
  const jsonText1 = await preview('json');
  let json1 = null;
  try { json1 = JSON.parse(jsonText1); } catch (e) { check('preview-json-parses', false, { error: e.message, head: jsonText1.slice(0, 200) }); }
  if (json1) {
    check('preview-json-parses', true);
    const d = draft(json1, objective);
    check('preview-json-draft-shape', d.validShape && d.statusDraft && d.notIssued && d.objective && d.tasks > 0 && d.acceptance > 0, { ...d, draftId: json1.draftId, schema: json1.$schema });
    finish('preview-json-summary', { draftId: json1.draftId, schema: json1.$schema, status: json1.status, issued: json1.authorization?.issued, tasks: d.tasks, acceptance: d.acceptance, unknowns: d.unknowns });
  }
  // Copy Markdown.
  await preview('markdown');
  await click(cfg.md);
  await wait(260);
  let clipMd = '';
  try { clipMd = await b.evaluate('navigator.clipboard.readText()'); } catch (e) { clipMd = 'READ_FAILED ' + e.message; }
  check('copy-markdown-works', clipMd.includes(objective) && clipMd.includes('draft'), clipMd.slice(0, 240));
  // Copy JSON.
  await preview('json');
  await click(cfg.json);
  await wait(260);
  let clipJson = '';
  try { clipJson = await b.evaluate('navigator.clipboard.readText()'); } catch (e) { clipJson = 'READ_FAILED ' + e.message; }
  let clipObj = null;
  try { clipObj = JSON.parse(clipJson); } catch { /* reported below */ }
  check('copy-json-works-and-not-issued', Boolean(clipObj) && clipObj.authorization?.issued === false && String(clipObj.objective || '').includes(objective), clipJson.slice(0, 200));
  // Download Markdown and JSON.
  await click(cfg.mdDl);
  await wait(250);
  await click(cfg.jsonDl);
  const files = await waitFiles(dir, 2);
  const mdFiles = files.filter(f => f.endsWith('.md'));
  const jsonFiles = files.filter(f => f.endsWith('.json'));
  check('download-creates-both-files', mdFiles.length === 1 && jsonFiles.length === 1, files);
  let dlJson = null, dlMd = '';
  if (mdFiles.length) dlMd = fs.readFileSync(path.join(dir, mdFiles[0]), 'utf8');
  if (jsonFiles.length) { try { dlJson = JSON.parse(fs.readFileSync(path.join(dir, jsonFiles[0]), 'utf8')); } catch (e) { finish('download-json-parse-error', e.message); } }
  check('downloaded-markdown-matches-export', dlMd.includes(objective) && dlMd.includes('draft'), dlMd.slice(0, 180));
  check('downloaded-json-parses-draft', Boolean(dlJson) && dlJson.status === 'draft' && dlJson.authorization?.issued === false && String(dlJson.objective || '').includes(objective), dlJson ? { draftId: dlJson.draftId, status: dlJson.status, issued: dlJson.authorization?.issued } : files);
  check('downloads-match-preview-and-clipboard', Boolean(dlJson && json1) && dlJson.draftId === json1.draftId && String(dlJson.objective) === String(json1.objective) && clipObj && clipObj.draftId === dlJson.draftId && clipMd.trim() === dlMd.trim(), { fileDraft: dlJson?.draftId, previewDraft: json1?.draftId, clipboardDraft: clipObj?.draftId, clipboardMdLength: clipMd.length, fileMdLength: dlMd.length });
  fs.writeFileSync(path.join(dir, 'inspection.json'), JSON.stringify({ objective, draft: json1 ? draft(json1, objective) : null, files, clipboardMarkdownChars: clipMd.length, downloadedMarkdownChars: dlMd.length }, null, 2));
  // Chrome may drop its own download UI/metadata files into the target directory.
  // They are not part of the deliverable and must not dirty the worktree.
  for (const name of fs.readdirSync(dir)) {
    if (name === 'downloads.html' || name.endsWith('.crdownload')) {
      fs.rmSync(path.join(dir, name), { force: true });
    }
  }
  return { json1, jsonText1, md1, clipMd, clipJson, clipObj, dlMd, dlJson };
}

async function testA() {
  ctx = { concept: 'a', file: 'focus.html', base: `${origin}/ui-ux-v5.4-r3.1/phase-a/concepts/focus.html`, seq: 0, current: '' };
  await b.setViewport(1440, 980, false);
  await reload(true);
  for (const [kind, w, h, mobile] of [['desktop', 1440, 980, false], ['mobile', 390, 844, true]]) {
    await b.setViewport(w, h, mobile);
    await reload(kind === 'desktop');
    for (const route of ['home', 'needs', 'goal']) {
      await go(route);
      await shot(`${ctx.concept}-${kind}-${route}.png`);
      await layout(route, { kind, width: w, height: h });
    }
  }
  await b.setViewport(1440, 980, false);
  await reload(true);
  await go('home');
  const resources = await b.evaluate(`(() => { const list = performance.getEntriesByType('resource').map(e => e.name); return { count: list.length, external: list.filter(n => !n.startsWith(location.origin)) }; })()`);
  check('home-no-external-resource', resources.external.length === 0, resources);
  // Main CTA should reach needs.
  await click('#main a[href="#needs"]');
  check('home-cta-to-needs', (await hash()) === '#needs', await hash());
  await focusSel('#main input, #main button, #main a');
  await commonKeyboard();
  await reload(true);
  await go('needs');
  // Native radio keyboard selection.
  const qFirst = await b.evaluate(`(() => { const r = document.querySelector('#main input[type="radio"]'); if (!r) return null; r.focus(); return { name: r.name, value: r.value }; })()`);
  await press('ArrowRight');
  let needState = await b.evaluate(`(() => { const qs = [...document.querySelectorAll('#main [data-needs-question]')]; return { checked: [...document.querySelectorAll('#main input[type="radio"]:checked')].map(e => ({ name: e.name, value: e.value })), questions: qs.length, allVisible: qs.every(el => el.offsetParent !== null), submitDisabled: Boolean(document.querySelector('#aBriefSubmit')?.disabled), hint: document.querySelector('[data-needs-hint]')?.innerText || '' }; })()`);
  check('needs-native-radio-arrow-key', Boolean(qFirst) && needState.checked.length === 1 && !needState.submitDisabled && needState.hint.includes('已选择'), { qFirst, needState });
  check('needs-four-questions-one-page', needState.questions === 4 && needState.allVisible, { questions: needState.questions, allVisible: needState.allVisible });
  await click('#aBriefSubmit');
  let brief = await b.evaluate(`({ exists: Boolean(document.querySelector('#briefTitle')), text: (document.querySelector('#main')?.innerText || '').slice(0, 1600) })`);
  check('needs-partial-answer-reaches-brief', brief.exists && brief.text.includes('已确认 1/4') && brief.text.includes('仍待确认'), { exists: brief.exists, head: brief.text.slice(0, 420) });
  await click('#needsEdit');
  const editedNeeds = await b.evaluate(`(() => { const qs = [...document.querySelectorAll('#main [data-needs-question]')]; return { questions: qs.length, allVisible: qs.every(el => el.offsetParent !== null), checked: document.querySelectorAll('#main input[type="radio"]:checked').length }; })()`);
  check('needs-edit-returns-with-answers', editedNeeds.questions === 4 && editedNeeds.allVisible && editedNeeds.checked === 1, editedNeeds);
  await click('#aBriefSubmit');
  brief = await b.evaluate(`({ exists: Boolean(document.querySelector('#briefTitle')), text: (document.querySelector('#main')?.innerText || '').slice(0, 1600) })`);
  await shot(`${ctx.concept}-desktop-needs-brief.png`);
  await click('#toGoal');
  check('needs-to-goal-route', (await hash()) === '#goal', await hash());
  const objective = '阶段 A 审定：验证离线本地草案可导出且仍为未签发';
  await fill('[data-goal-field="objective"]', objective);
  await click('#generateGoal');
  let validation = await b.evaluate(`document.querySelector('#goalValidation')?.innerText || ''`);
  check('goal-validation-pass', validation.includes('校验通过'), validation);
  await click('[data-preview-tab="json"]');
  let jsonText1 = await b.evaluate(`document.querySelector('#goalPreviewText')?.innerText.trim() || ''`);
  let json1 = null; try { json1 = JSON.parse(jsonText1); } catch { /* below */ }
  check('goal-json-parses', Boolean(json1), jsonText1.slice(0, 220));
  if (json1) {
    const d = draft(json1, objective);
    check('goal-draft-contract', d.validShape && d.statusDraft && d.notIssued && d.objective && d.tasks > 0 && d.acceptance > 0, { ...d, draftId: json1.draftId, schema: json1.$schema });
    finish('goal-draft-summary', { draftId: json1.draftId, schema: json1.$schema, status: json1.status, issued: json1.authorization?.issued, tasks: d.tasks, acceptance: d.acceptance, unknowns: d.unknowns });
    // Regenerate with identical inputs; expect identical draft.
    await click('#generateGoal');
    await click('[data-preview-tab="json"]');
    const jsonText2 = await b.evaluate(`document.querySelector('#goalPreviewText')?.innerText.trim() || ''`);
    check('goal-deterministic-regenerate', jsonText2 === jsonText1, { same: jsonText2 === jsonText1, first: json1.draftId });
  }
  await shot(`${ctx.concept}-desktop-goal-preview.png`);
  await downloadsAndClipboard(objective, 'a');
  // Persistence across full reload.
  const keys = await b.evaluate('Object.keys(localStorage)');
  check('local-draft-persisted', keys.length > 0, keys);
  await reload(false, true);
  await go('goal');
  const restoredValue = await b.evaluate(`document.querySelector('[data-goal-field="objective"]')?.value || ''`);
  check('persistence-restores-objective-after-reload', restoredValue.includes(objective), restoredValue.slice(0, 160));
  // Offline local draft generation (scope: loaded static page only, not a PWA guarantee).
  await b.send('Network.enable');
  try {
    await b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    const offlineObjective = objective + '（离线继续编辑）';
    await fill('[data-goal-field="objective"]', offlineObjective);
    await click('#generateGoal');
    const offlinePreview = await b.evaluate(`document.querySelector('#goalPreviewText')?.innerText || ''`);
    const offlineMeta = await b.evaluate(`({ online: navigator.onLine, overlay: document.querySelector('#offscreen')?.textContent })`);
    check('offline-local-draft-continues', offlinePreview.includes('离线继续编辑') && JSON.stringify(offlineMeta.online) === 'false', { online: offlineMeta.online, offlineText: offlinePreview.slice(0, 120) });
    check('offline-simulated-not-network-verified', JSON.stringify(offlineMeta.online) === 'false', 'navigator.onLine=false via CDP; this is a local-loaded-page degradation check, not an offline reload/PWA test.');
  } finally {
    await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  }
  await reload(true);
  await go('home');
  await overlaySearch();
  await overlayConnect();
}

async function testB() {
  ctx = { concept: 'b', file: 'wayfinder.html', base: `${origin}/ui-ux-v5.4-r3.1/phase-a/concepts/wayfinder.html`, seq: 0, current: '' };
  await b.setViewport(1440, 980, false);
  await reload(true);
  for (const [kind, w, h, mobile] of [['desktop', 1440, 980, false], ['mobile', 390, 844, true]]) {
    await b.setViewport(w, h, mobile);
    await reload(kind === 'desktop');
    for (const route of ['home', 'needs', 'goal']) {
      await go(route);
      await shot(`${ctx.concept}-${kind}-${route}.png`);
      await layout(route, { kind, width: w, height: h });
    }
  }
  await b.setViewport(1440, 980, false);
  await reload(true);
  await go('home');
  const resources = await b.evaluate(`(() => { const list = performance.getEntriesByType('resource').map(e => e.name); return { count: list.length, external: list.filter(n => !n.startsWith(location.origin)) }; })()`);
  check('home-no-external-resource', resources.external.length === 0, resources);
  await click('#main a[href="#needs"]');
  check('home-cta-to-needs', (await hash()) === '#needs', await hash());
  await focusSel('#main textarea, #main input, #main button, #main a');
  await commonKeyboard();
  await reload(true);
  await go('needs');
  const qFirst = await b.evaluate(`(() => { const r = document.querySelector('#main input[type="radio"]'); if (!r) return null; r.focus(); return { name: r.name, value: r.value }; })()`);
  await press('ArrowRight');
  let needState = await b.evaluate(`(() => ({ checked: [...document.querySelectorAll('#main input[type="radio"]:checked')].map(e => ({ name: e.name, value: e.value })), submitDisabled: document.querySelector('#bNeedsSubmit').disabled, count: document.querySelector('#bNeedsCount')?.innerText || '', aside: document.querySelector('#bLiveAside')?.innerText.slice(0, 260) || '' }))()`);
  check('needs-native-radio-updates-live-brief', Boolean(qFirst) && needState.checked.length === 1 && !needState.submitDisabled && needState.count.includes('1/4'), { qFirst, needState });
  const qids = await b.evaluate(`[...new Set([...document.querySelectorAll('#main input[type="radio"]')].map(e => e.dataset.q))]`);
  await click(`#main input[data-q="${qids[1]}"]`);
  needState = await b.evaluate(`({ count: document.querySelector('#bNeedsCount')?.innerText || '', submitDisabled: document.querySelector('#bNeedsSubmit').disabled })`);
  check('needs-partial-selection-count', needState.count.includes('2/4') && !needState.submitDisabled, needState);
  await click('#bNeedsSubmit');
  let brief = await b.evaluate(`({ exists: Boolean(document.querySelector('#bBriefTitle')), text: (document.querySelector('#main')?.innerText || '').slice(0, 1900) })`);
  check('needs-partial-brief-semantics', brief.exists && brief.text.includes('部分确认') && brief.text.includes('仍待确认'), { exists: brief.exists, head: brief.text.slice(0, 480) });
  await shot(`${ctx.concept}-desktop-needs-brief.png`);
  await click('#bEditNeeds');
  const edited = await b.evaluate(`({ checked: document.querySelectorAll('#main input[type="radio"]:checked').length, submit: Boolean(document.querySelector('#bNeedsSubmit')) })`);
  check('needs-edit-returns-with-answers', edited.checked === 2 && edited.submit, edited);
  await click('#bNeedsSubmit');
  await click('#bToGoal');
  check('needs-to-goal-route', (await hash()) === '#goal', await hash());
  const objective = '阶段 A 审定：验证离线本地草案可导出且仍为未签发';
  await fill('[data-b-field="objective"]', objective);
  const validation = await b.evaluate(`document.querySelector('#main')?.innerText || ''`);
  check('goal-live-validation-pass', validation.includes('结构校验通过') && validation.includes('未签发'), validation.slice(0, 280));
  await click('[data-pv-tab="json"]');
  const jsonText1 = await b.evaluate(`document.querySelector('#bPvBody')?.innerText.trim() || ''`);
  let json1 = null; try { json1 = JSON.parse(jsonText1); } catch { /* below */ }
  check('goal-json-parses', Boolean(json1), jsonText1.slice(0, 220));
  if (json1) {
    const d = draft(json1, objective);
    check('goal-draft-contract', d.validShape && d.statusDraft && d.notIssued && d.objective && d.tasks > 0 && d.acceptance > 0, { ...d, draftId: json1.draftId, schema: json1.$schema });
    finish('goal-draft-summary', { draftId: json1.draftId, schema: json1.$schema, status: json1.status, issued: json1.authorization?.issued, tasks: d.tasks, acceptance: d.acceptance, unknowns: d.unknowns });
    // Re-enter identical objective after switching views -> same draft.
    await click('[data-pv-tab="summary"]');
    await fill('[data-b-field="objective"]', objective);
    await click('[data-pv-tab="json"]');
    const jsonText2 = await b.evaluate(`document.querySelector('#bPvBody')?.innerText.trim() || ''`);
    check('goal-deterministic-same-input', jsonText2 === jsonText1, { same: jsonText2 === jsonText1, first: json1.draftId });
  }
  await click('[data-pv-tab="summary"]');
  await shot(`${ctx.concept}-desktop-goal-preview.png`);
  await downloadsAndClipboard(objective, 'b');
  const keys = await b.evaluate('Object.keys(localStorage)');
  check('local-draft-persisted', keys.length > 0, keys);
  await reload(false, true);
  await go('goal');
  const restoredValue = await b.evaluate(`document.querySelector('[data-b-field="objective"]')?.value || ''`);
  check('persistence-restores-objective-after-reload', restoredValue.includes(objective), restoredValue.slice(0, 160));
  await b.send('Network.enable');
  try {
    await b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    const offlineObjective = objective + '（离线继续编辑）';
    await click('[data-pv-tab="summary"]');
    await fill('[data-b-field="objective"]', offlineObjective);
    const offlinePreview = await b.evaluate(`document.querySelector('#bPvBody')?.innerText || ''`);
    const online = await b.evaluate('navigator.onLine');
    check('offline-local-draft-continues', offlinePreview.includes('离线继续编辑') && online === false, { online, offlineText: offlinePreview.slice(0, 140) });
    check('offline-simulated-not-network-verified', online === false, 'navigator.onLine=false via CDP; local loaded-page draft only, not offline reload.');
  } finally {
    await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  }
  await reload(true);
  await go('home');
  await overlaySearch();
  await overlayConnect();
}

async function testC() {
  ctx = { concept: 'c', file: 'signal.html', base: `${origin}/ui-ux-v5.4-r3.1/phase-a/concepts/signal.html`, seq: 0, current: '' };
  await b.setViewport(1440, 980, false);
  await reload(true);
  for (const [kind, w, h, mobile] of [['desktop', 1440, 980, false], ['mobile', 390, 844, true]]) {
    await b.setViewport(w, h, mobile);
    await reload(kind === 'desktop');
    for (const route of ['home', 'needs', 'goal']) {
      await go(route);
      await shot(`${ctx.concept}-${kind}-${route}.png`);
      await layout(route, { kind, width: w, height: h });
    }
  }
  await b.setViewport(1440, 980, false);
  await reload(true);
  await go('home');
  const resources = await b.evaluate(`(() => { const list = performance.getEntriesByType('resource').map(e => e.name); return { count: list.length, external: list.filter(n => !n.startsWith(location.origin)) }; })()`);
  check('home-no-external-resource', resources.external.length === 0, resources);
  await click('#main a[href="#needs"]');
  check('home-cta-to-needs', (await hash()) === '#needs', await hash());
  await focusSel('#main button, #main input, #main a');
  await commonKeyboard();
  await reload(true);
  await go('needs');
  const qFirst = await b.evaluate(`(() => { const r = document.querySelector('#main input[type="radio"]'); if (!r) return null; r.focus(); return { name: r.name, value: r.value }; })()`);
  await press('ArrowRight');
  let needState = await b.evaluate(`(() => ({ checked: [...document.querySelectorAll('#main input[type="radio"]:checked')].map(e => ({ name: e.name, value: e.value })), submitDisabled: document.querySelector('#sigSubmit').disabled, meter: document.querySelector('#sigMeterVal')?.innerText || '', verdict: document.querySelector('#sigVerdict')?.innerText || '', tag: document.querySelector('#sigVerdict .tag')?.innerText || '' }))()`);
  check('needs-native-radio-arrow-updates-cockpit', Boolean(qFirst) && needState.checked.length === 1 && !needState.submitDisabled && needState.meter === '1/4' && needState.tag.includes('1/4'), { qFirst, needState });
  // Unsure preset: 4 answered, zero confirmed. Must not look like four confirmed facts.
  await click('[data-preset="unsure"]');
  needState = await b.evaluate(`({ checked: document.querySelectorAll('#main input[type="radio"]:checked').length, submitDisabled: document.querySelector('#sigSubmit').disabled, meter: document.querySelector('#sigMeterVal')?.innerText || '', verdict: document.querySelector('#sigVerdict')?.innerText || '', tag: document.querySelector('#sigVerdict .tag')?.innerText || '', bar: document.querySelector('#sigMeterBar')?.style.width || '', pendingRows: document.querySelectorAll('#sigVerdict .sig-list li.pending').length })`);
  check('unsure-preset-stays-pending', needState.checked === 4 && needState.pendingRows === 4 && !needState.submitDisabled && needState.meter === '4/4' && needState.tag === '全部待确认' && needState.verdict.includes('待确认') && needState.verdict.includes('先不下结论') && !needState.verdict.includes('还什么都没') && !needState.verdict.includes('可以先出草案'), needState);
  await wait(2400);
  await shot(`${ctx.concept}-desktop-needs-unsure.png`);
  await click('#sigClear');
  const cleared = await b.evaluate(`({ meter: document.querySelector('#sigMeterVal')?.innerText || '', disabled: document.querySelector('#sigSubmit').disabled, checked: document.querySelectorAll('#main input[type="radio"]:checked').length })`);
  check('needs-clear-resets-selection-and-submit', cleared.meter === '0/4' && cleared.disabled && cleared.checked === 0, cleared);
  const qids = await b.evaluate(`[...new Set([...document.querySelectorAll('#main input[type="radio"]')].map(e => e.dataset.sq))]`);
  await click(`#main input[data-sq="${qids[0]}"]`);
  await click(`#main input[data-sq="${qids[1]}"]`);
  needState = await b.evaluate(`({ meter: document.querySelector('#sigMeterVal')?.innerText || '', submitDisabled: document.querySelector('#sigSubmit').disabled, tag: document.querySelector('#sigVerdict .tag')?.innerText || '', verdict: document.querySelector('#sigVerdict')?.innerText || '' })`);
  check('needs-partial-selection-cockpit', needState.meter === '2/4' && !needState.submitDisabled && needState.tag.includes('2/4'), needState);
  await click('#sigSubmit');
  const brief = await b.evaluate(`({ exists: Boolean(document.querySelector('#sigBriefTitle')), text: (document.querySelector('#main')?.innerText || '').slice(0, 1900) })`);
  check('needs-partial-brief-semantics', brief.exists && brief.text.includes('已确认 2/4') && brief.text.includes('仍待确认'), { exists: brief.exists, head: brief.text.slice(0, 480) });
  await shot(`${ctx.concept}-desktop-needs-brief.png`);
  await click('#sigToGoal');
  check('needs-to-goal-route', (await hash()) === '#goal', await hash());
  const objective = '阶段 A 审定：验证离线本地草案可导出且仍为未签发';
  await fill('#sigObjective', objective);
  const v0 = await b.evaluate(`({ valid: document.querySelector('#sigValid')?.innerText || '', prevDisabled: document.querySelector('#sigPrev').disabled, editor: Boolean(document.querySelector('#sigGoalEditor')) })`);
  check('goal-step1-editable-valid', v0.valid.includes('结构有效') && v0.prevDisabled && v0.editor, v0);
  await click('#sigNext');
  const step1 = await b.evaluate(`({ next: Boolean(document.querySelector('#sigNext')), prevDisabled: document.querySelector('#sigPrev').disabled, constraints: Boolean(document.querySelector('#sigConstraints')), scope: Boolean(document.querySelector('#sigScopeIn')) })`);
  check('goal-step2-boundaries', step1.next && !step1.prevDisabled && step1.constraints && step1.scope, step1);
  await fill('#sigConstraints', '保留静态架构与无 JS 回退');
  await click('#sigNext');
  const step2 = await b.evaluate(`({ nextDisabled: document.querySelector('#sigNext')?.disabled, acceptance: Boolean(document.querySelector('#sigAcceptance')), confirm: Boolean(document.querySelector('#sigConfirmStep')) })`);
  check('goal-step3-acceptance', step2.nextDisabled && step2.acceptance && step2.confirm, step2);
  await click('#sigConfirmStep');
  const confirmed = await b.evaluate(`({ count: document.querySelector('#sigConfirmCount')?.innerText || '', pill: document.querySelector('#sigManifestBody')?.innerText.includes('人工核对 1/3') || false })`);
  check('goal-manual-confirmation-is-tracked-not-signoff', confirmed.count.trim() === '1' && confirmed.pill, confirmed);
  await click('[data-mf-tab="summary"]');
  await wait(2450);
  await shot(`${ctx.concept}-desktop-goal-preview.png`);
  await downloadsAndClipboard(objective, 'c');
  const keys = await b.evaluate('Object.keys(localStorage)');
  check('local-draft-persisted', keys.length > 0, keys);
  await reload(false, true);
  await go('goal');
  const restoredStep = await b.evaluate(`document.querySelector('.rail-step[aria-current="step"]')?.dataset.step || ''`);
  const restoredMeta = await b.evaluate(`({ valid: document.querySelector('#sigValid')?.innerText || '', confirm: document.querySelector('#sigConfirmCount')?.innerText || '' })`);
  check('persistence-restores-goal-step-and-confirmations', restoredStep === '2' && restoredMeta.valid.includes('结构有效') && restoredMeta.confirm.trim() === '1', { restoredStep, ...restoredMeta });
  // Continue from the restored acceptance step by intentionally going back to step 1.
  await click('.rail-step[data-step="0"]');
  const restored = await b.evaluate(`({ value: document.querySelector('#sigObjective')?.value || '', valid: document.querySelector('#sigValid')?.innerText || '', confirm: document.querySelector('#sigConfirmCount')?.innerText || '' })`);
  check('persistence-restores-objective-after-reload', restored.value.includes(objective) && restored.valid.includes('结构有效'), restored);
  await b.send('Network.enable');
  try {
    await b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    const offlineObjective = objective + '（离线继续编辑）';
    await fill('#sigObjective', offlineObjective);
    await click('[data-mf-tab="summary"]');
    const offlinePreview = await b.evaluate(`document.querySelector('#sigManifestBody')?.innerText || ''`);
    const online = await b.evaluate('navigator.onLine');
    check('offline-local-draft-continues', offlinePreview.includes('离线继续编辑') && online === false, { online, offlineText: offlinePreview.slice(0, 140) });
    check('offline-simulated-not-network-verified', online === false, 'navigator.onLine=false via CDP; local loaded-page draft only, not offline reload.');
  } finally {
    await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  }
  await reload(true);
  await go('home');
  await overlaySearch();
  await overlayConnect();
}

try {
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.mkdirSync(EXPORTS, { recursive: true });
  // Remove draft temp screenshots from the evidence folder; final screenshots live in phase-a/screenshots.
  for (const f of fs.readdirSync(path.join(PHASE, 'evidence'))) if (/^tmp-.*\.png$/.test(f)) fs.rmSync(path.join(PHASE, 'evidence', f));
  await setupBrowser(b);
  for (const [name, fn] of [['a', testA], ['b', testB], ['c', testC]]) {
    if (ONLY.length && !ONLY.includes(name)) continue;
    if (browserRuns > 0) {
      allRuntimeErrors.push(...b.runtimeErrors);
      await b.close();
      b = await openChrome();
      await setupBrowser(b);
    }
    browserRuns++;
    current = name;
    console.log(`\n=== Candidate ${name.toUpperCase()} ===`);
    try { await smokeAllRoutes(name); } catch (error) { check('route-smoke-fatal', false, error.stack || error.message); }
    try { await fn(); } catch (error) { check('fatal-runtime', false, error.stack || error.message); }
  }
  allRuntimeErrors.push(...b.runtimeErrors);
  current = 'run';
  check('no-uncaught-browser-exceptions', allRuntimeErrors.length === 0, allRuntimeErrors.slice(0, 12));
  await runNoJsIsolated();
  const secureLocal = requests.every(r => r.method === 'GET' || r.method === 'HEAD');
  finish('scope', { phase: 'A prototype verification only', browser: 'local real Chrome via CDP', origin, requestCount: requests.length, onlyLocalHTTP: true, note: 'Not DESIGN_APPROVED; not Phase D visual parity of formal product; not formal Phase B/C implementation.' });
  const failed = results.filter(r => !r.ok);
  const report = {
    generatedAt: new Date().toISOString(), scope: 'Phase A candidate prototypes only — user design approval remains pending; NOT formal Phase D or DESIGN_APPROVED.',
    environment: { browser: 'local Chrome headless via CDP; fresh process per candidate in final run', origin: 'local loopback ephemeral port', transport: 'real HTTP static server', viewports: ['1440×980 desktop', '390×844 mobile'], deterministicTime: 'none in app' },
    totals: { checks: results.filter(r => !r.informational).length, passed: results.filter(r => !r.informational && r.ok).length, failed: failed.length, informational: results.filter(r => r.informational).length },
    server: { requests: requests.length, nonGetRequests: requests.filter(r => r.method !== 'GET' && r.method !== 'HEAD').length },
    captures, metrics, results,
    limits: ['Prototype verification uses real Chrome and real HTTP, but does not exercise the formal site build.', 'Offline check is local-loaded-page draft continuation via CDP navigator.onLine=false; not an offline reload/PWA test.', 'Connection states are simulated explanation text only; no real GitHub or AI authorization was requested.', 'No third-party skills installed; no project data sent externally.']
  };
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(PHASE, 'evidence', 'verification-summary.md'), summaryMarkdown(report));
  console.log(`\nTotals: ${report.totals.checks} checks, ${report.totals.passed} passed, ${report.totals.failed} failed.`);
  console.log(`Report: ${REPORT}`);
  if (failed.length) process.exitCode = 1;
} catch (error) {
  runError = error.stack || error.message;
  console.error(runError);
  process.exitCode = 2;
} finally {
  try { await b.close(); } catch { /* ignore */ }
  // Chrome can write its download UI/metadata after a test returns; clean up
  // only after the browser process is closed so exports stay reviewable.
  await new Promise((r) => setTimeout(r, 250));
  for (const concept of ['a', 'b', 'c']) {
    const dir = path.join(EXPORTS, concept);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (name === 'downloads.html' || name.endsWith('.crdownload')) {
        fs.rmSync(path.join(dir, name), { force: true });
      }
    }
  }
  await new Promise((r) => server.close(r));
}
if (runError) process.exit(1);

function summaryMarkdown(report) {
  const lines = [
    '# 阶段 A 原型验证摘要', '',
    `> 范围：仅三套阶段 A 候选原型；**不是** DESIGN_APPROVED、**不是**正式工程验证或阶段 D 视觉一致性。`, '',
    `- 生成时间（UTC）：${report.generatedAt}`,
    `- 环境：真实本机 Chrome（CDP）、真实 HTTP 环回静态服务；桌面 1440×980、移动 390×844。`,
    `- 结果：**${report.totals.checks} 项检查，${report.totals.passed} 通过，${report.totals.failed} 失败**。`,
    `- 截图：${report.captures.length} 张（\`screenshots/\`）；导出样例：\`evidence/exports/\`。`,
    `- 服务请求：${report.server.requests} 条，仅静态 GET/HEAD。`, '',
    '## 口径与限制', '',
    ...report.limits.map(x => `- ${x}`), '',
    '## 失败/待处理项', ''
  ];
  const failed = report.results.filter(r => !r.ok);
  if (!failed.length) lines.push('本次自动化检查无失败项。');
  else lines.push(...failed.map(r => `- ${r.concept} / ${r.id}：${String(r.detail).slice(0, 400)}`));
  lines.push('', '## 逐项结果', '', '| 候选 | 检查 | 结果 | 摘要 |', '|---|---|---|---|');
  for (const r of report.results) {
    if (r.informational) continue;
    lines.push(`| ${r.concept} | ${r.id} | ${r.ok ? 'PASS' : 'FAIL'} | ${String(r.detail).replace(/\|/g, '/').replace(/\n/g, ' ').slice(0, 140)} |`);
  }
  lines.push('', '## 测量记录（演示口径，不是正式视觉基线）', '', '| 候选 | 视口 | 路由 | scrollWidth | overflowX | H1 | 按钮 | 链接 | 正文长度 |', '|---|---|---|---|---|---|---|---|---|');
  for (const m of report.metrics) lines.push(`| ${m.concept} | ${m.kind} ${m.viewport.width}×${m.viewport.height} | ${m.route} | ${m.scrollWidth} | ${m.overflowX} | ${m.h1s.map(h => h.px + 'px').join('/')} | ${m.buttons} | ${m.links} | ${m.mainTextLength} |`);
  lines.push('');
  return lines.join('\n');
}
