/* ADE V5.4 R3.1 — 正式构建页的真实 HTTP 功能与用户旅程验收。
 * 仅使用本机 Chrome DevTools Protocol 与本地 mock，不调用真实第三方服务、不外发项目数据。
 * 运行：node docs/ui-ux-v5.4-r3.1/phase-d/tests/verify-formal.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { openChrome } from '../../phase-a/scripts/cdp.mjs';
import { validateGoalSchema, validateGoalContract } from '../../../../scripts/goal-contract.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PHASE_D = path.resolve(HERE, '..');
const EVIDENCE = path.join(PHASE_D, 'evidence');
const EVIDENCE_DOWNLOADS = path.join(EVIDENCE, 'downloads');
// Chrome may write its own extension/component downloads into the configured
// download directory. Keep the scratch directory outside the repo and copy
// only the two files produced by the product back as evidence.
const DOWNLOADS = fs.mkdtempSync(path.join(os.tmpdir(), 'ade-r31-downloads-'));
const BASE = process.env.ADE_BASE_URL || 'http://127.0.0.1:4174/';
const VIEWPORTS = [
  { width: 1440, height: 980, mobile: false, label: 'desktop-1440' },
  { width: 1280, height: 900, mobile: false, label: 'desktop-1280' },
  { width: 1024, height: 800, mobile: false, label: 'desktop-1024' },
  { width: 390, height: 844, mobile: true, label: 'mobile-390' },
  { width: 360, height: 800, mobile: true, label: 'mobile-360' },
  { width: 320, height: 700, mobile: true, label: 'mobile-320' }
];
const CHANNELS = ['home', 'needs', 'goal', 'connect', 'r31-library'];
const ROUTE_ALIASES = ['diagnose', 'feedback', 'flow', 'ui', 'maint', 'test', 'environment', 'database', 'tools', 'thinking', 'favorites', 'library'];
const MOCK_SHA = '0123456789abcdef0123456789abcdef01234567';
fs.mkdirSync(EVIDENCE, { recursive: true });
fs.mkdirSync(EVIDENCE_DOWNLOADS, { recursive: true });

const checks = [];
let currentSection = 'setup';
function startSection(name) { currentSection = name; console.log('\n== ' + name + ' =='); }
function record(name, pass, detail = '') {
  const entry = { section: currentSection, name, pass: !!pass, detail: String(detail || '').slice(0, 800) };
  checks.push(entry);
  console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + entry.detail : ''));
}
function assert(condition, message) { if (!condition) throw new Error(message); }
async function test(name, fn) {
  try { const value = await fn(); record(name, true, typeof value === 'string' ? value : ''); return value; }
  catch (error) { record(name, false, error && error.message ? error.message : String(error)); return null; }
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- 本地 mock：AI 兼容 API ---------- */
const mock = { models: 200, chat: 200, calls: [] };
const mockServer = http.createServer((req, res) => {
  const send = (status, body, type = 'application/json') => {
    res.writeHead(status, {
      'Content-Type': type + '; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization,content-type,accept',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
    });
    res.end(body);
  };
  if (req.method === 'OPTIONS') { send(204, ''); return; }
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => {
    const bodyText = Buffer.concat(chunks).toString('utf8');
    let status = 404;
    let body = '{"error":"not found"}';
    if (req.method === 'GET' && req.url === '/v1/models') {
      status = mock.models;
      body = status === 200 ? JSON.stringify({ data: [{ id: 'mock-a' }, { id: 'mock-b' }] }) : 'mock models unavailable';
      send(status, body, status === 200 ? 'application/json' : 'text/plain');
    } else if (req.method === 'POST' && req.url === '/v1/chat/completions') {
      status = mock.chat;
      if (status === 200) {
        const isTest = bodyText.includes('连接测试');
        const content = isTest ? 'OK' : '建议 1：补充键盘可恢复性验收。\n建议 2：离线后仍保留草稿。';
        body = JSON.stringify({ choices: [{ message: { content } }] });
      } else {
        body = status === 401 ? 'mock unauthorized' : status === 429 ? 'mock rate limited' : 'mock server failure';
      }
      send(status, body, status === 200 ? 'application/json' : 'text/plain');
    } else send(404, 'not found', 'text/plain');
    mock.calls.push({ method: req.method, path: req.url, status, auth: Boolean(req.headers.authorization) });
  });
});
await new Promise((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
const MOCK_ORIGIN = `http://127.0.0.1:${mockServer.address().port}`;
const MOCK_ENDPOINT = MOCK_ORIGIN + '/v1';

const cdp = await openChrome();
let runId = 0;
let downloadBehaviorSet = false;
try {
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DOWNLOADS }).then(() => { downloadBehaviorSet = true; }).catch(() => {});
  await cdp.setViewport(1440, 980, false);

  const js = (expression) => cdp.evaluate(expression);
  const click = (selector) => js(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('missing selector ${selector}'); el.click(); return true; })()`);
  const textOf = (selector) => js(`((document.querySelector(${JSON.stringify(selector)}) || {}).textContent || '').trim()`);
  const checked = (selector) => js(`!!(document.querySelector(${JSON.stringify(selector)}) || {}).checked`);
  async function setChecked(selector, wanted) {
    const current = await checked(selector);
    if (current !== wanted) await click(selector);
  }
  const setValue = (selector, value) => js(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('missing selector ${selector}');
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return el.value;
  })()`);
  async function reset(hash = '#home', { clear = false } = {}) {
    if (clear) await js(`try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}`);
    runId += 1;
    await cdp.navigate(BASE + '?run=' + runId + hash);
    await cdp.wait(120);
  }
  async function waitFor(expression, timeout = 7000, label = '') {
    const started = Date.now();
    let last;
    while (Date.now() - started < timeout) {
      try { const value = await js(expression); if (value) return value; } catch (error) { last = error; }
      await cdp.wait(80);
    }
    throw new Error('timeout waiting for ' + (label || expression) + (last ? ' / ' + last.message : ''));
  }
  const goalFromDom = async () => JSON.parse(await js(`document.getElementById('r31-goal-json').textContent`));
  const goalValid = (goal) => {
    const schema = validateGoalSchema(goal);
    const contract = validateGoalContract(goal);
    return { schema, contract };
  };
  async function installGitHubMock(options = {}) {
    await js(`(() => {
      window.__ghCalls = [];
      window.__ghSha = ${JSON.stringify(options.sha || MOCK_SHA)};
      window.__ghFail = ${Number(options.fail || 0)};
      const original = window.fetch.bind(window);
      window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : input.url;
        if (url.indexOf('https://api.github.com/') === 0) {
          const method = (init && init.method) || 'GET';
          window.__ghCalls.push({ url, method });
          if (method !== 'GET') return Promise.resolve(new Response('only GET allowed', { status: 405 }));
          if (window.__ghFail) return Promise.resolve(new Response('denied', { status: window.__ghFail }));
          const headers = { 'Content-Type': 'application/json' };
          if (url.indexOf('/commits/') >= 0) return Promise.resolve(new Response(JSON.stringify({ sha: window.__ghSha }), { status: 200, headers }));
          return Promise.resolve(new Response(JSON.stringify({ default_branch: 'design/v5.4-r3.1', private: false, permissions: { pull: true, push: false } }), { status: 200, headers }));
        }
        return original(input, init);
      };
    })()`);
  }
  async function key(key, code, modifiers = 0, extra = {}) {
    const base = Object.assign({ key, code, modifiers, windowsVirtualKeyCode: extra.vk || 0 }, extra);
    if (key === 'Enter') {
      await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'rawKeyDown' }, base));
      await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'char', text: '\r', unmodifiedText: '\r' }, base));
      await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
    } else {
      await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, base));
      await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
    }
    await cdp.wait(60);
  }

  /* ---------- A. 正式构建基础与五频道 ---------- */
  startSection('A 正式构建基础');
  await reset('#home', { clear: true });
  await test('正式页在真实 HTTP 下加载并增强五频道', async () => {
    const s = await js(`({ appHidden: document.getElementById('r31-app').hidden, theme: document.documentElement.dataset.theme, channels: ['home','needs','goal','connect','r31-library'].filter((id) => document.getElementById(id)).length, navLinks: new Set(Array.from(document.querySelectorAll('#r31-nav a[data-nav], .r31-mobile-nav a[data-nav]')).map((a) => a.getAttribute('data-nav'))).size })`);
    assert(s.appHidden === false, 'r31-app hidden'); assert(s.theme === 'light', 'theme=' + s.theme); assert(s.channels === 5, 'channels=' + s.channels); assert(s.navLinks === 5, 'navLinks=' + s.navLinks);
    return JSON.stringify(s);
  });
  await test('旧内容仍在 DOM 且数量为 97 解法 / 58 术语', async () => {
    const s = await js(`({ legacySections: document.querySelectorAll('.r31-legacy > section').length, solutions: document.querySelectorAll('[id^="sol-"]').length, terms: document.querySelectorAll('[id^="term-"]').length, chapters: document.querySelectorAll('[id^="ch-"]').length, oldFirst: (document.querySelector('#r31-app ~ .r31-legacy, .r31-legacy') || {}).id || '' })`);
    assert(s.legacySections >= 15, 'legacy sections=' + s.legacySections); assert(s.solutions === 97, 'solutions=' + s.solutions); assert(s.terms === 58, 'terms=' + s.terms); assert(s.chapters > 0, 'chapters=' + s.chapters);
    return JSON.stringify(s);
  });
  await test('无外部资源请求', async () => {
    const resources = await js(`performance.getEntriesByType('resource').map((r) => r.name).filter((n) => !n.startsWith(location.origin) && !n.startsWith('data:') && !n.startsWith('blob:'))`);
    assert(resources.length === 0, resources.join(', ')); return 'external resources: 0';
  });
  await test('所有同页链接目标存在或属于已实现的兼容路由', async () => {
    const result = await js(`(() => {
      const aliases = ${JSON.stringify(ROUTE_ALIASES.concat(['commands', 'command', 'library']))};
      const missing = [];
      let total = 0;
      for (const a of document.querySelectorAll('a[href^="#"]')) {
        const href = a.getAttribute('href');
        total += 1;
        if (!href || href === '#') { missing.push({ href, text: a.textContent.trim().slice(0, 40) }); continue; }
        const raw = decodeURIComponent(href.slice(1));
        const id = raw.split('?')[0];
        if (document.getElementById(id)) continue;
        if (aliases.indexOf(id) >= 0) continue;
        missing.push({ href, text: a.textContent.trim().slice(0, 40) });
      }
      return { total, missing };
    })()`);
    assert(result.missing.length === 0, JSON.stringify(result.missing).slice(0, 500)); return result.total + ' hash links checked';
  });

  /* ---------- B. 六视口 + 全部章节路由 ---------- */
  startSection('B 六视口与全部既有路由');
  await reset('#home', { clear: false });
  const routeIds = await js(`Array.from(document.querySelectorAll('section[id]')).map((s) => s.id)`);
  const routeResults = [];
  for (const viewport of VIEWPORTS) {
    await cdp.setViewport(viewport.width, viewport.height, viewport.mobile);
    await reset('#home');
    const channelResult = await test(`${viewport.label} 五频道无横向溢出`, async () => {
      const result = await js(`(async () => {
        document.documentElement.style.scrollBehavior = 'auto';
        const out = [];
        for (const id of ${JSON.stringify(CHANNELS)}) {
          location.hash = '#' + id;
          document.getElementById(id).scrollIntoView({ block: 'start' });
          await new Promise((r) => setTimeout(r, 30));
          const el = document.getElementById(id);
          const rect = el.getBoundingClientRect();
          const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
          out.push({ id, overflow: sw - document.documentElement.clientWidth, top: Math.round(rect.top), bottom: Math.round(rect.bottom) });
        }
        return out;
      })()`);
      const bad = result.filter((r) => r.overflow > 1 || r.bottom <= 0 || r.top > viewport.height - 60);
      assert(bad.length === 0, JSON.stringify(bad)); return result.map((r) => r.id + ':overflow=' + r.overflow).join(' ');
    });
    const routeResult = await test(`${viewport.label} ${routeIds.length} 个 section 路由可见且无溢出`, async () => {
      const result = await js(`(async () => {
        document.documentElement.style.scrollBehavior = 'auto';
        const ids = ${JSON.stringify(routeIds)};
        const out = [];
        for (const id of ids) {
          location.hash = '#' + id;
          await new Promise((r) => setTimeout(r, 35));
          const el = document.getElementById(id);
          const rect = el.getBoundingClientRect();
          const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
          out.push({ id, overflow: sw - document.documentElement.clientWidth, visible: rect.bottom > 0 && rect.top < innerHeight, top: Math.round(rect.top) });
        }
        return out;
      })()`);
      const bad = result.filter((r) => r.overflow > 1 || !r.visible);
      assert(bad.length === 0, JSON.stringify(bad).slice(0, 500)); return routeIds.length + ' routes';
    });
    const navResult = await test(`${viewport.label} 导航在对应断点可见`, async () => {
      const n = await js(`({ desktop: getComputedStyle(document.querySelector('#r31-nav')).display, mobile: getComputedStyle(document.querySelector('.r31-mobile-nav')).display })`);
      if (viewport.width <= 720) assert(n.mobile !== 'none', JSON.stringify(n)); else assert(n.desktop !== 'none', JSON.stringify(n));
      return JSON.stringify(n);
    });
    routeResults.push({ viewport: viewport.label, channelResult, routeResult, navResult });
  }
  await cdp.setViewport(1440, 980, false);
  await reset('#home');
  await test('200% 缩放等效视口 720×490 五频道无横向溢出', async () => {
    await cdp.setViewport(720, 490, false);
    await reset('#home');
    const result = await js(`(async () => {
      document.documentElement.style.scrollBehavior = 'auto';
      const out = [];
      for (const id of ${JSON.stringify(CHANNELS)}) {
        location.hash = '#' + id;
        document.getElementById(id).scrollIntoView({ block: 'start' });
        await new Promise((r) => setTimeout(r, 25));
        out.push({ id, overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth });
      }
      return out;
    })()`);
    const bad = result.filter((r) => r.overflow > 1); assert(bad.length === 0, JSON.stringify(bad)); return JSON.stringify(result);
  });
  await cdp.setViewport(1440, 980, false);

  /* ---------- C. 兼容路由别名 ---------- */
  startSection('C 旧路由兼容');
  await reset('#home');
  for (const alias of ROUTE_ALIASES) {
    await test('旧别名 #' + alias, async () => {
      const expected = alias === 'library' || alias === 'favorites' ? 'r31-library' : { diagnose: 'sec-next', feedback: 'sec-verify', flow: 'sec-goalflow', ui: 'sec-ui', maint: 'sec-maint', test: 'sec-qa', environment: 'sec-setup', database: 'sec-encyclopedia', tools: 'sec-toolkit', thinking: 'sec-atlas' }[alias];
      await js(`location.hash = ${JSON.stringify('#' + alias)}`);
      await cdp.wait(260);
      const r = await js(`(() => { const el = document.getElementById(${JSON.stringify(expected)}); if (!el) return { exists: false }; const rect = el.getBoundingClientRect(); return { exists: true, visible: rect.bottom > 0 && rect.top < innerHeight, top: Math.round(rect.top) }; })()`);
      assert(r.exists && r.visible, JSON.stringify(r)); return expected;
    });
  }
  await test('#commands 打开搜索', async () => {
    await js(`location.hash = '#commands'`); await cdp.wait(260);
    const visible = await js(`!document.getElementById('r31-search-overlay').hidden`);
    assert(visible, 'search overlay not open');
    await js(`document.getElementById('r31-search-close').click()`); await cdp.wait(80);
  });
  await test('#command?id=ui-01 定位到解法', async () => {
    await js(`location.hash = '#command?id=ui-01'`); await cdp.wait(300);
    const r = await js(`(() => { const el = document.getElementById('sol-ui-01'); if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top), visible: b.bottom > 0 && b.top < innerHeight }; })()`);
    assert(r && r.visible, JSON.stringify(r)); return 'sol-ui-01';
  });
  await test('#library?tab=glossary&term=… 定位到术语', async () => {
    const first = await js(`(document.querySelector('[id^="term-"]') || {}).id || ''`);
    assert(first, 'no term id');
    const term = first.replace(/^term-/, '');
    await js(`location.hash = ${JSON.stringify('#library?tab=glossary&term=' + term)}`); await cdp.wait(300);
    const r = await js(`(() => { const el = document.getElementById(${JSON.stringify(first)}); const b = el.getBoundingClientRect(); return { top: Math.round(b.top), visible: b.bottom > 0 && b.top < innerHeight }; })()`);
    assert(r.visible, JSON.stringify(r)); return first;
  });

  /* ---------- D. 需求发现与 Goal 导出 ---------- */
  startSection('D 需求发现与 Goal 工作台');
  await reset('#home', { clear: true });
  await test('需求发现初始四题均未回答', async () => {
    const states = await js(`Array.from(document.querySelectorAll('[data-q-state]')).map((n) => ({ id: n.getAttribute('data-q-state'), text: n.textContent.trim(), state: n.dataset.state || '' }))`);
    assert(states.length === 4, 'question states=' + states.length); assert(states.every((s) => s.text.includes('未回答')), JSON.stringify(states)); return JSON.stringify(states);
  });
  await test('四步选择式访谈：原话 + 未知 + 约束 → 可编辑简报', async () => {
    const raw = '我想缩短新用户从问题到 Goal 的路径，但不知道应保留哪些内容。';
    await setValue('#r31-raw', raw);
    await click('input[name="r31-baseline"][value="greenfield"]');
    await click('input[name="r31-user"][value="unknown"]');
    await click('input[name="r31-outcome"][value="ux"]');
    await click('input[name="r31-constraint"][value="quality"]');
    await cdp.wait(100);
    const r = await js(`({ states: Array.from(document.querySelectorAll('[data-q-state]')).map((n) => n.textContent.trim()), brief: document.getElementById('r31-need-brief').innerText, meta: document.getElementById('r31-need-meta').innerText })`);
    assert(r.states.filter((x) => x.includes('已确认')).length === 3, JSON.stringify(r.states));
    assert(r.states.filter((x) => x.includes('待确认')).length === 1, JSON.stringify(r.states));
    assert(r.brief.includes('待确认'), 'unknown not marked'); assert(r.brief.includes('greenfield') || r.brief.includes('全新'), 'baseline missing in brief');
    return r.states.join(' / ');
  });
  await test('简报复制与“进入 Goal”交接', async () => {
    await click('#r31-need-copy'); await cdp.wait(80);
    const copied = await js(`window.__ADE_R31_LAST_COPY__ || ''`);
    assert(copied.includes('我想缩短新用户'), 'copy missing raw');
    await click('#r31-need-to-goal'); await cdp.wait(260);
    const hash = await js(`location.hash`);
    const fields = await js(`({ title: document.getElementById('r31-goal-title').value, audience: document.getElementById('r31-goal-audience').value, baseline: document.getElementById('r31-goal-baseline').value, scope: document.getElementById('r31-goal-scope-in').value, states: Array.from(document.querySelectorAll('[data-goal-state]')).map((n) => n.textContent.trim()) })`);
    assert(hash === '#goal', 'hash=' + hash); assert(fields.title.includes('我想缩短'), 'title=' + fields.title); assert(fields.audience === '待确认', 'audience=' + fields.audience); assert(fields.baseline === 'greenfield', 'baseline=' + fields.baseline); assert(fields.scope.length > 0, 'scope empty');
    const goal = await goalFromDom(); const v = goalValid(goal);
    assert(v.schema.ok, JSON.stringify(v.schema.errors)); assert(v.contract.ok, JSON.stringify(v.contract.errors)); assert(goal.status === 'DRAFT', 'status=' + goal.status); assert(goal.authorization.allowed.join(',') === 'read', 'allowed=' + goal.authorization.allowed);
    return 'DRAFT; schema ok; contract ok; missing=' + goal.missing.length;
  });
  await test('Goal 输入刷新后仍可恢复', async () => {
    await reset('#goal', { clear: false });
    const title = await js(`document.getElementById('r31-goal-title').value`);
    assert(title.includes('我想缩短'), 'title after reload=' + title); return title.slice(0, 24);
  });
  await test('Goal 示例两次生成完全一致且通过 canonical schema/contract', async () => {
    await click('#r31-goal-demo'); await cdp.wait(100);
    const first = await js(`document.getElementById('r31-goal-json').textContent`);
    await click('#r31-goal-demo'); await cdp.wait(100);
    const second = await js(`document.getElementById('r31-goal-json').textContent`);
    assert(first === second, 'non-deterministic output');
    const goal = JSON.parse(first); const v = goalValid(goal);
    assert(v.schema.ok, JSON.stringify(v.schema.errors)); assert(v.contract.ok, JSON.stringify(v.contract.errors));
    assert(goal.method === '确定性规则 ade-goal-rules/1.0', 'method=' + goal.method); assert(goal.authorization.allowed.join(',') === 'read', 'authorization'); assert(goal.status === 'DRAFT', 'status');
    return 'deterministic; schema ok; contract ok; complete=' + v.contract.complete + '; warnings=' + v.contract.warnings.length;
  });
  await test('Goal 复制与 JSON / Markdown 导出', async () => {
    await click('#r31-goal-copy'); await cdp.wait(80);
    const copied = await js(`window.__ADE_R31_LAST_COPY__ || ''`); assert(copied.includes('DRAFT') && copied.includes('授权'), 'copy content missing');
    const jsonBefore = await js(`document.getElementById('r31-goal-json').textContent`);
    for (const [selector, filename] of [['#r31-goal-download-json', 'ade-goal-draft.json'], ['#r31-goal-download-md', 'ade-goal-draft.md']]) {
      for (const f of fs.readdirSync(DOWNLOADS)) { try { fs.unlinkSync(path.join(DOWNLOADS, f)); } catch (_) {} }
      await click(selector);
      const downloaded = await waitFor(`(() => { try { return !!window.__ADE_R31_LAST_DOWNLOAD__; } catch (e) { return false; } })()`, 2000);
      const payload = await js(`window.__ADE_R31_LAST_DOWNLOAD__`);
      assert(payload && payload.filename === filename, 'payload=' + JSON.stringify(payload && payload.filename));
      let fileSeen = false;
      // Browser download completion can lag behind the click under load; allow up to 10s.
      for (let i = 0; i < 100; i++) { if (fs.existsSync(path.join(DOWNLOADS, filename))) { fileSeen = true; break; } await sleep(100); }
      assert(fileSeen, 'real download file was not written to disk: ' + filename);
      const disk = fs.readFileSync(path.join(DOWNLOADS, filename), 'utf8');
      assert(disk === payload.content, 'disk content differs for ' + filename);
      fs.copyFileSync(path.join(DOWNLOADS, filename), path.join(EVIDENCE_DOWNLOADS, filename));
      if (filename.endsWith('.json')) { const g = JSON.parse(payload.content); const v = goalValid(g); assert(v.schema.ok && v.contract.ok, 'exported JSON invalid'); assert(payload.content === jsonBefore, 'exported JSON differs from preview'); }
      else { assert(payload.content.includes('## ') && payload.content.includes('DRAFT'), 'markdown missing headings/DRAFT'); }
    }
    return 'copy ok; JSON/MD payloads ok; real download dir=' + (downloadBehaviorSet ? 'enabled' : 'not available');
  });

  /* ---------- E. 搜索、键盘与焦点 ---------- */
  startSection('E 搜索、键盘与焦点');
  await reset('#home', { clear: false });
  await test('Ctrl+K 打开搜索并聚焦输入框', async () => {
    await key('k', 'KeyK', 2, { vk: 75 });
    await cdp.wait(120);
    const r = await js(`({ visible: !document.getElementById('r31-search-overlay').hidden, active: document.activeElement && document.activeElement.id })`);
    assert(r.visible, 'overlay not open'); assert(r.active === 'r31-search-input', 'active=' + r.active); return JSON.stringify(r);
  });
  await test('搜索返回真实索引结果并支持键盘循环焦点', async () => {
    await cdp.send('Input.insertText', { text: '假通过' }); await cdp.wait(180);
    const count = await js(`document.querySelectorAll('#r31-search-results .r31-result').length`);
    assert(count > 0, 'no results for 假通过'); assert(await js(`document.getElementById('r31-search-results').innerText.includes('假通过')`), 'query text missing');
    let allInside = true;
    for (let i = 0; i < 24; i++) { await key('Tab', 'Tab', 0, { vk: 9 }); if (!(await js(`!!(document.activeElement && document.activeElement.closest('#r31-search-overlay'))`))) { allInside = false; break; } }
    assert(allInside, 'focus escaped search dialog while tabbing');
    for (let i = 0; i < 4; i++) await key('Tab', 'Tab', 8, { vk: 9 });
    assert(await js(`!!(document.activeElement && document.activeElement.closest('#r31-search-overlay'))`), 'shift-tab focus escaped');
    return 'results=' + count + '; focus kept inside for 28 tab moves';
  });
  await test('Escape 关闭搜索并恢复触发按钮焦点', async () => {
    await key('Escape', 'Escape', 0, { vk: 27 }); await cdp.wait(100);
    const r = await js(`({ hidden: document.getElementById('r31-search-overlay').hidden, active: document.activeElement && document.activeElement.id })`);
    assert(r.hidden, 'not closed'); assert(r.active === 'r31-search-btn', 'focus=' + r.active); return JSON.stringify(r);
  });
  await test('搜索结果可用 Enter 激活并定位到目标', async () => {
    await js(`document.getElementById('r31-search-btn').click()`); await cdp.wait(100);
    await setValue('#r31-search-input', '假通过'); await cdp.wait(120);
    const target = await js(`(() => { const b = document.querySelector('#r31-search-results .r31-result'); if (!b) return ''; b.focus(); return b.getAttribute('data-target'); })()`);
    assert(target && target.startsWith('#'), 'no result target'); await key('Enter', 'Enter', 0, { vk: 13 }); await cdp.wait(200);
    const r = await js(`({ hidden: document.getElementById('r31-search-overlay').hidden, exists: !!document.querySelector(${JSON.stringify(target)}) })`);
    assert(r.hidden && r.exists, JSON.stringify(r) + ' target=' + target); return target;
  });
  await test('搜索查询按文本转义，不注入 HTML', async () => {
    await js(`document.getElementById('r31-search-btn').click()`); await cdp.wait(80);
    await setValue('#r31-search-input', '<img src=x onerror="window.__r31xss=1">'); await cdp.wait(150);
    const r = await js(`({ imgs: document.querySelectorAll('#r31-search-results img').length, xss: window.__r31xss || 0, text: document.getElementById('r31-search-results').innerText.slice(0, 180) })`);
    assert(r.imgs === 0 && !r.xss, JSON.stringify(r));
    await key('Escape', 'Escape', 0, { vk: 27 });
    return 'escaped text';
  });
  await test('“/” 可打开搜索', async () => {
    await key('/', 'Slash', 0, { vk: 191 }); await cdp.wait(120);
    assert(await js(`!document.getElementById('r31-search-overlay').hidden`), 'slash did not open'); await key('Escape', 'Escape', 0, { vk: 27 }); return 'ok';
  });
  await test('Tab 进入导航、焦点可见并用 Enter 激活频道', async () => {
    await reset('#home', { clear: false });
    await js(`document.querySelector('.r31-brand').focus()`); await cdp.wait(60);
    let found = false; let outline = ''; let hops = 0;
    for (let i = 0; i < 3; i++) {
      await key('Tab', 'Tab', 0, { vk: 9 });
      const r = await js(`({ nav: !!(document.activeElement && document.activeElement.closest('#r31-nav')), href: document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('href'), outline: document.activeElement ? getComputedStyle(document.activeElement).outlineStyle : '' })`);
      if (r.nav) { hops += 1; outline = r.outline; if (r.href === '#needs') { found = true; break; } }
    }
    assert(found, 'tab never reached #r31-nav'); assert(outline !== 'none', 'focused nav outline=' + outline);
    await key('Enter', 'Enter', 0, { vk: 13 }); await cdp.wait(180);
    const hash = await js(`location.hash`); assert(hash && hash !== '#home', 'Enter did not navigate, hash=' + hash); return 'hash=' + hash + '; outline=' + outline;
  });
  await test('阅读字号切换可逆且跨刷新保留', async () => {
    await reset('#home', { clear: false });
    const before = await js(`getComputedStyle(document.getElementById('r31-app')).fontSize`);
    await click('#r31-font-btn'); await cdp.wait(60);
    const one = await js(`({ size: document.documentElement.dataset.readingSize, fs: getComputedStyle(document.getElementById('r31-app')).fontSize, label: document.getElementById('r31-font-btn').textContent.trim() })`);
    assert(one.size === 'large', JSON.stringify(one)); assert(one.fs !== before, 'font-size did not change: ' + before);
    await reset('#home', { clear: false });
    const persisted = await js(`document.documentElement.dataset.readingSize`);
    assert(persisted === 'large', 'reading size not persisted: ' + persisted);
    await click('#r31-font-btn'); await cdp.wait(40); await click('#r31-font-btn'); await cdp.wait(40);
    assert(await js(`document.documentElement.dataset.readingSize`) === 'normal', 'did not return to normal');
    return before + ' -> ' + one.fs + '; persisted';
  });

  /* ---------- F. 连接、权限、失败、离线 ---------- */
  startSection('F 连接模式、授权与降级');
  await reset('#connect', { clear: true });
  await setValue('#r31-goal-title', '连接测试草稿不可丢失');
  await setValue('#r31-goal-objective', '验证连接失败、撤销与离线时 Goal 草稿仍保留。');
  await setValue('#r31-goal-audience', '需要验证连接降级的项目负责人');
  await setValue('#r31-goal-scope-in', '验证四种连接模式与失败降级');
  await setValue('#r31-goal-platform', 'Web 浏览器（桌面与移动）');
  await setValue('#r31-goal-constraints', '不向真实第三方外发项目数据');
  await setValue('#r31-goal-acceptance', '失败后保留 Goal 草稿并回到基础模式');
  await setValue('#r31-goal-tasks', '用本地 mock 验证连接、撤销与离线恢复');
  await cdp.wait(60);
  const draftBefore = await js(`document.getElementById('r31-goal-json').textContent`);
  await test('不安全端点被拒绝且不发起请求', async () => {
    await setValue('#r31-ai-endpoint', 'http://example.com/v1'); await setValue('#r31-ai-model', 'mock-a');
    const beforeCalls = mock.calls.length;
    await click('#r31-ai-connect'); await cdp.wait(200);
    const r = await js(`({ status: document.getElementById('r31-ai-status').textContent, mode: document.getElementById('r31-app').dataset.mode })`);
    assert(r.status.includes('端点必须为 https'), 'status=' + r.status); assert(r.mode === 'basic', 'mode=' + r.mode); assert(mock.calls.length === beforeCalls, 'request was sent');
    return r.status.slice(0, 70);
  });
  await test('AI 连接失败 HTTP 500 → 基础模式、清除会话密钥且保留 Goal 草稿', async () => {
    mock.models = 500;
    await setValue('#r31-ai-endpoint', MOCK_ENDPOINT); await setValue('#r31-ai-model', 'mock-a'); await setValue('#r31-ai-key', 'fake-test-key-not-a-real-secret');
    await setChecked('#r31-ai-consent', false);
    await click('#r31-ai-connect'); await waitFor(`document.getElementById('r31-ai-status').textContent.includes('连接失败：HTTP 500')`, 5000, 'AI connect 500');
    const r = await js(`({ mode: document.getElementById('r31-app').dataset.mode, status: document.getElementById('r31-ai-status').textContent, draft: document.getElementById('r31-goal-json').textContent })`);
    const cleared = await js(`({ keyInput: document.getElementById('r31-ai-key').value, consent: document.getElementById('r31-ai-consent').checked, storedKey: sessionStorage.getItem('ade_r31_ai_key') || '', storedConsent: sessionStorage.getItem('ade_r31_ai_consent') || '' })`);
    assert(r.mode === 'basic', 'mode=' + r.mode); assert(r.draft === draftBefore, 'goal draft changed');
    assert(cleared.keyInput === '' && cleared.consent === false && cleared.storedKey === '' && cleared.storedConsent === '', JSON.stringify(cleared));
    return r.status.slice(0, 90) + '; session key/consent cleared';
  });
  await test('AI 连接成功但未授权 → 已验证不外发，不调用 chat', async () => {
    mock.models = 200; const chatBefore = mock.calls.filter((c) => c.path === '/v1/chat/completions').length;
    await setValue('#r31-ai-key', 'fake-test-key-not-a-real-secret');
    await click('#r31-ai-connect'); await waitFor(`document.getElementById('r31-ai-status').textContent.startsWith('已验证 ·')`, 5000, 'AI connect 200');
    const r = await js(`({ mode: document.getElementById('r31-app').dataset.mode, label: document.getElementById('r31-mode-label').textContent, runDisabled: document.getElementById('r31-ai-run').disabled, card: (document.querySelector('[data-mode-card="ai"] .r31-mode-state') || {}).textContent || '' })`);
    assert(r.mode === 'basic', 'mode=' + r.mode); assert(r.runDisabled, 'run not disabled before consent'); assert(r.card.includes('未授权外发'), 'card=' + r.card); assert(mock.calls.filter((c) => c.path === '/v1/chat/completions').length === chatBefore, 'chat called before consent');
    return JSON.stringify(r);
  });
  await test('勾选外发同意 → AI 模式；真实请求 mock 并显示响应', async () => {
    await setChecked('#r31-ai-consent', true); await cdp.wait(80);
    assert(await js(`document.getElementById('r31-app').dataset.mode`) === 'ai', 'not ai after consent');
    await click('#r31-ai-run'); await waitFor(`document.getElementById('r31-ai-output').textContent.includes('AI 响应（真实调用）：OK')`, 5000, 'AI run OK');
    const calls = mock.calls.filter((c) => c.path === '/v1/chat/completions');
    assert(calls.length >= 1 && calls[calls.length - 1].method === 'POST' && calls[calls.length - 1].auth, JSON.stringify(calls[calls.length - 1]));
    return 'mock POST /v1/chat/completions; Authorization present; response OK';
  });
  await test('Goal AI 只给未采纳建议，不修改 Goal JSON', async () => {
    const before = await js(`document.getElementById('r31-goal-json').textContent`);
    await click('#r31-goal-ai'); await waitFor(`document.getElementById('r31-goal-ai-output').textContent.includes('AI 建议（未采纳')`, 5000, 'Goal AI suggestion');
    const after = await js(`document.getElementById('r31-goal-json').textContent`);
    assert(before === after, 'AI suggestion changed goal'); assert(await js(`document.getElementById('r31-goal-ai-output').textContent.includes('不会自动写入')`), 'missing disclaimer');
    return 'suggestion only; draft unchanged';
  });
  await test('AI 调用 HTTP 500/429 → 保留连接与草稿', async () => {
    for (const code of [500, 429]) {
      mock.chat = code; const before = await js(`document.getElementById('r31-goal-json').textContent`);
      await click('#r31-ai-run'); await waitFor(`document.getElementById('r31-ai-output').textContent.includes('HTTP ${code}')`, 5000, 'AI run ' + code);
      const r = await js(`({ mode: document.getElementById('r31-app').dataset.mode, draft: document.getElementById('r31-goal-json').textContent, out: document.getElementById('r31-ai-output').textContent })`);
      assert(r.mode === 'ai', 'mode after ' + code + '=' + r.mode); assert(r.draft === before, 'draft changed after ' + code); assert(r.out.includes('基础模式仍可用'), 'missing fallback note');
    }
    return '500 and 429 preserve AI mode and draft';
  });
  await test('AI 调用 HTTP 401 → 断开 AI、清除会话密钥、保留草稿', async () => {
    mock.chat = 401; await click('#r31-ai-run'); await waitFor(`document.getElementById('r31-app').dataset.mode === 'basic'`, 5000, 'AI 401 fallback');
    const r = await js(`({ status: document.getElementById('r31-ai-status').textContent, key: document.getElementById('r31-ai-key').value, consent: document.getElementById('r31-ai-consent').checked, draft: document.getElementById('r31-goal-json').textContent, out: document.getElementById('r31-ai-output').textContent })`);
    assert(r.status === '未连接', 'status=' + r.status); assert(r.key === '' && r.consent === false, 'credentials not cleared'); assert(r.draft === draftBefore, 'draft changed'); assert(r.out.includes('权限被拒绝或已撤销'), r.out.slice(0, 100));
    return 'AI disconnected; key cleared; draft retained';
  });
  await test('AI 撤销按钮清除会话密钥与同意', async () => {
    mock.chat = 200;
    await setValue('#r31-ai-endpoint', MOCK_ENDPOINT); await setValue('#r31-ai-model', 'mock-a'); await setValue('#r31-ai-key', 'fake-test-key-not-a-real-secret'); await setChecked('#r31-ai-consent', true);
    await click('#r31-ai-connect'); await waitFor(`document.getElementById('r31-ai-status').textContent.startsWith('已验证 ·')`, 5000, 'AI reconnect');
    assert(await js(`document.getElementById('r31-app').dataset.mode`) === 'ai', 'not ai after reconnect');
    await click('#r31-ai-revoke'); await cdp.wait(100);
    const r = await js(`({ mode: document.getElementById('r31-app').dataset.mode, key: document.getElementById('r31-ai-key').value, consent: document.getElementById('r31-ai-consent').checked, stored: sessionStorage.getItem('ade_r31_ai_key') || '' })`);
    assert(r.mode === 'basic' && r.key === '' && r.consent === false && r.stored === '', JSON.stringify(r)); return JSON.stringify(r);
  });
  await test('GitHub 未授权不能连接；授权后仅 GET 且显示固定 SHA', async () => {
    await installGitHubMock();
    await setValue('#r31-gh-repo', 'pwl1987/ade-handbook'); await setValue('#r31-gh-ref', 'design/v5.4-r3.1'); await setValue('#r31-gh-token', 'fake-github-token-not-real');
    await setChecked('#r31-gh-consent', false); await click('#r31-gh-connect'); await cdp.wait(180);
    let r = await js(`({ status: document.getElementById('r31-gh-status').textContent, calls: window.__ghCalls.length })`);
    assert(r.status.includes('请先勾选只读授权'), 'status=' + r.status); assert(r.calls === 0, 'calls before consent=' + r.calls);
    await setChecked('#r31-gh-consent', true); await click('#r31-gh-connect');
    await waitFor(`document.getElementById('r31-gh-status').textContent.startsWith('已验证 ·')`, 5000, 'GitHub connect');
    r = await js(`({ mode: document.getElementById('r31-app').dataset.mode, status: document.getElementById('r31-gh-status').textContent, calls: window.__ghCalls, conn: JSON.parse(sessionStorage.getItem('ade_r31_gh_conn') || '{}') })`);
    assert(r.mode === 'github', 'mode=' + r.mode); assert(r.calls.length === 2, 'calls=' + r.calls.length); assert(r.calls.every((c) => c.method === 'GET'), JSON.stringify(r.calls)); assert(r.conn.sha === MOCK_SHA, 'sha=' + r.conn.sha);
    return '2 GET calls; mode github; sha verified (mock)';
  });
  await test('GitHub 固定 SHA 带入 Goal 且 schema 有效', async () => {
    await click('#r31-gh-to-goal'); await cdp.wait(260);
    assert(await js(`location.hash`) === '#goal', 'hash not goal');
    const goal = await goalFromDom(); const v = goalValid(goal);
    assert(goal.baseline.sha === MOCK_SHA, 'sha=' + goal.baseline.sha); assert(goal.baseline.repo === 'pwl1987/ade-handbook', 'repo=' + goal.baseline.repo); assert(v.schema.ok, JSON.stringify(v.schema.errors));
    return 'baseline.sha=' + MOCK_SHA.slice(0, 12) + '…; schema ok';
  });
  await test('AI + GitHub 同时授权 → 综合模式', async () => {
    await setValue('#r31-ai-endpoint', MOCK_ENDPOINT); await setValue('#r31-ai-model', 'mock-a'); await setValue('#r31-ai-key', 'fake-test-key-not-a-real-secret'); await setChecked('#r31-ai-consent', true);
    await click('#r31-ai-connect'); await waitFor(`document.getElementById('r31-ai-status').textContent.startsWith('已验证 ·')`, 5000, 'AI reconnect for smart');
    assert(await js(`document.getElementById('r31-app').dataset.mode`) === 'smart', 'mode not smart');
    const r = await js(`({ label: document.getElementById('r31-mode-label').textContent, run: document.getElementById('r31-ai-run').disabled, gh: document.getElementById('r31-gh-to-goal').disabled })`);
    assert(r.label === '综合模式', 'label=' + r.label); assert(r.run === false && r.gh === false, JSON.stringify(r)); return JSON.stringify(r);
  });
  await test('离线 → 离线·基础模式；恢复 → 综合模式；Goal 草稿不丢', async () => {
    const before = await js(`document.getElementById('r31-goal-json').textContent`);
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0, connectionType: 'none' });
    await waitFor(`!document.getElementById('r31-offline').hidden && document.getElementById('r31-app').dataset.mode === 'basic'`, 3000, 'offline state');
    const off = await js(`({ label: document.getElementById('r31-mode-label').textContent, banner: document.getElementById('r31-offline').textContent.trim(), draft: document.getElementById('r31-goal-json').textContent })`);
    assert(off.label.includes('离线'), 'label=' + off.label); assert(off.draft === before, 'draft changed offline');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1, connectionType: 'wifi' });
    await waitFor(`document.getElementById('r31-offline').hidden && document.getElementById('r31-app').dataset.mode === 'smart'`, 3000, 'online restore');
    const on = await js(`document.getElementById('r31-mode-label').textContent`); assert(on === '综合模式', 'label after online=' + on);
    return 'offline label: ' + off.label + '; restored: ' + on;
  });
  await test('刷新后从会话恢复综合模式（授权不跨会话持久化）', async () => {
    await reset('#connect', { clear: false });
    const r = await js(`({ mode: document.getElementById('r31-app').dataset.mode, ai: document.getElementById('r31-ai-status').textContent, gh: document.getElementById('r31-gh-status').textContent })`);
    assert(r.mode === 'smart', 'mode=' + r.mode); assert(r.ai.startsWith('已验证'), 'ai=' + r.ai); assert(r.gh.startsWith('已验证'), 'gh=' + r.gh); return JSON.stringify({ mode: r.mode });
  });
  await test('撤销 GitHub 只读授权 → 回到已授权的 AI 模式并清除令牌', async () => {
    await click('#r31-gh-revoke'); await cdp.wait(100);
    const r = await js(`({ mode: document.getElementById('r31-app').dataset.mode, gh: document.getElementById('r31-gh-status').textContent, token: document.getElementById('r31-gh-token').value, stored: sessionStorage.getItem('ade_r31_gh_token') || '', goal: document.getElementById('r31-goal-json').textContent })`);
    assert((r.gh === '未连接' || r.gh.startsWith('已撤销')) && r.token === '' && r.stored === '', JSON.stringify(r)); assert(r.mode === 'ai', 'expected ai after gh revoke, got ' + r.mode); assert(r.goal.includes(MOCK_SHA), 'goal SHA lost'); return JSON.stringify({ mode: r.mode });
  });
  await test('GitHub 403 → 基础模式且不猜测 SHA', async () => {
    await click('#r31-ai-revoke'); await cdp.wait(80);
    await installGitHubMock({ fail: 403 });
    await setValue('#r31-gh-repo', 'pwl1987/ade-handbook'); await setValue('#r31-gh-ref', 'design/v5.4-r3.1');
    await setChecked('#r31-gh-consent', true); await click('#r31-gh-connect');
    await waitFor(`document.getElementById('r31-gh-status').textContent.includes('读取失败：HTTP 403')`, 5000, 'GH 403');
    const r = await js(`({ mode: document.getElementById('r31-app').dataset.mode, status: document.getElementById('r31-gh-status').textContent, stored: JSON.parse(sessionStorage.getItem('ade_r31_gh_conn') || '{}') })`);
    assert(r.mode === 'basic', 'mode=' + r.mode); assert(!r.stored.connected, 'still connected'); assert(r.status.includes('不猜测仓库事实'), 'missing honesty');
    return r.status.slice(0, 90);
  });
  await test('GitHub 失败不覆盖已带入的 Goal 基线', async () => {
    const goal = await goalFromDom(); assert(goal.baseline.sha === MOCK_SHA, 'baseline SHA overwritten'); return 'retained ' + goal.baseline.sha.slice(0, 12) + '…';
  });

  /* ---------- G. 无 JavaScript 回退 ---------- */
  startSection('G 无 JavaScript 内容回退');
  await reset('#home', { clear: false });
  await test('禁用脚本后旧内容仍可读、R3.1 增强层隐藏', async () => {
    await cdp.send('Emulation.setScriptExecutionDisabled', { value: true });
    try {
      await cdp.send('Page.navigate', { url: BASE + '?nojs=' + Date.now() });
      await cdp.wait(1200);
      await cdp.screenshot(path.join(PHASE_D, 'screenshots', 'actual', 'nojs-1440-home.png'));
    } finally {
      await cdp.send('Emulation.setScriptExecutionDisabled', { value: false });
    }
    const r = await js(`({ appHidden: document.getElementById('r31-app').hidden, legacyText: (document.querySelector('.r31-legacy') || document.body).innerText.length, hasLegacyTitle: /95|百科|章节|术语/.test(document.body.innerText), hasUi10: document.body.innerText.toLowerCase().includes('ui-10') })`);
    assert(r.appHidden === true, 'r31-app not hidden without JS'); assert(r.legacyText > 5000, 'legacy text length=' + r.legacyText); assert(r.hasLegacyTitle, 'no legacy content markers'); assert(r.hasUi10, 'UI-10 not in no-JS content');
    return JSON.stringify({ appHidden: r.appHidden, legacyText: r.legacyText, hasUi10: r.hasUi10 });
  });
  await reset('#home', { clear: false });

  /* ---------- H. 运行期错误与报告 ---------- */
  startSection('H 运行期错误与汇总');
  await test('全流程未出现未捕获运行时异常', async () => {
    assert(cdp.runtimeErrors.length === 0, cdp.runtimeErrors.slice(0, 5).join(' | ')); return 'runtime errors: 0';
  });
  const failed = checks.filter((c) => !c.pass);
  const report = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE,
    mode: 'real HTTP local build; local mock for AI; in-page mock for GitHub read-only (not a real third-party verification)',
    viewports: VIEWPORTS,
    routeIds,
    routeResults,
    summary: { total: checks.length, passed: checks.length - failed.length, failed: failed.length },
    mockCalls: mock.calls.map((c) => ({ method: c.method, path: c.path, status: c.status, auth: c.auth })),
    runtimeErrors: cdp.runtimeErrors,
    checks
  };
  fs.writeFileSync(path.join(EVIDENCE, 'functional-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('\nSUMMARY ' + JSON.stringify(report.summary));
  if (failed.length) { console.log('FAILED: ' + failed.map((c) => c.name).join(' | ')); process.exitCode = 1; }
} catch (error) {
  console.error('FATAL', error && error.stack ? error.stack : error);
  fs.writeFileSync(path.join(EVIDENCE, 'functional-report.json'), JSON.stringify({ fatal: String(error && error.stack || error), checks, runtimeErrors: cdp.runtimeErrors }, null, 2) + '\n');
  process.exitCode = 2;
} finally {
  try { await cdp.close(); } catch (_) {}
  await new Promise((resolve) => mockServer.close(resolve));
  fs.rmSync(DOWNLOADS, { recursive: true, force: true });
}
