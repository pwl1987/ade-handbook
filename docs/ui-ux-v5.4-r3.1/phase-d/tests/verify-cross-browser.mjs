import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { validateGoalSchema, validateGoalContract } from '../../../../scripts/goal-contract.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const require = createRequire(import.meta.url);
let pw;
try {
  const modulePath = process.env.ADE_PLAYWRIGHT_CORE;
  pw = modulePath ? require(path.resolve(modulePath)) : require('playwright-core');
} catch (error) {
  console.error('NOT_RUN: playwright-core is not installed.');
  console.error('Install it outside the repo and set ADE_PLAYWRIGHT_CORE to its package directory, e.g.:');
  console.error('  npm install --prefix <TMP_DIR>/ade-cross-browser playwright-core');
  console.error('  node <TMP_DIR>/ade-cross-browser/node_modules/playwright-core/cli.js install webkit');
  console.error('  ADE_PLAYWRIGHT_CORE=<TMP_DIR>/ade-cross-browser/node_modules/playwright-core node docs/ui-ux-v5.4-r3.1/phase-d/tests/verify-cross-browser.mjs');
  process.exit(2);
}
const BASE = (process.env.ADE_BASE_URL || 'http://127.0.0.1:4174/').replace(/\/*$/, '/');
const ENGINE_NAMES = (process.env.ADE_ENGINES || 'webkit,firefox').split(',').map(s => s.trim()).filter(Boolean);
const VIEWPORTS = [
  { width: 1440, height: 980, label: 'desktop-1440' },
  { width: 1280, height: 900, label: 'desktop-1280' },
  { width: 1024, height: 800, label: 'desktop-1024' },
  { width: 390, height: 844, label: 'mobile-390' },
  { width: 360, height: 800, label: 'mobile-360' },
  { width: 320, height: 700, label: 'mobile-320' }
];
const CHANNELS = ['home', 'needs', 'goal', 'connect', 'r31-library'];
const ALIASES = { diagnose: 'sec-next', feedback: 'sec-verify', flow: 'sec-goalflow', ui: 'sec-ui', maint: 'sec-maint', test: 'sec-qa', environment: 'sec-setup', database: 'sec-encyclopedia', tools: 'sec-toolkit', thinking: 'sec-atlas', favorites: 'r31-library', library: 'r31-library' };
const MOCK_SHA = '0123456789abcdef0123456789abcdef01234567';
const checks = [];
function record(engine, name, status, detail = '') {
  checks.push({ engine, name, status, pass: status === 'PASS', detail: String(detail || '').slice(0, 1200) });
  console.log(status + ' ' + engine + ' ' + name + (detail ? ' — ' + String(detail).slice(0, 300) : ''));
}
async function test(engine, name, fn) {
  try { const v = await fn(); record(engine, name, 'PASS', typeof v === 'string' ? v : ''); return v; }
  catch (e) { record(engine, name, 'FAIL', e && e.message ? e.message : String(e)); return null; }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const mock = { models: 200, chat: 200, calls: [] };
const mockServer = http.createServer((req, res) => {
  const send = (status, body, type = 'application/json') => {
    res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,content-type,accept', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' });
    res.end(body);
  };
  if (req.method === 'OPTIONS') { send(204, ''); return; }
  const chunks = []; req.on('data', c => chunks.push(c));
  req.on('end', () => {
    const text = Buffer.concat(chunks).toString('utf8');
    let status = 404, body = '{"error":"not found"}';
    if (req.method === 'GET' && req.url === '/v1/models') {
      status = mock.models; body = status === 200 ? JSON.stringify({ data: [{ id: 'mock-a' }, { id: 'mock-b' }] }) : 'mock models unavailable';
      send(status, body, status === 200 ? 'application/json' : 'text/plain');
    } else if (req.method === 'POST' && req.url === '/v1/chat/completions') {
      status = mock.chat;
      if (status === 200) body = JSON.stringify({ choices: [{ message: { content: text.includes('连接测试') ? 'OK' : '建议 1：补充键盘可恢复性验收。' } }] });
      else body = status === 401 ? 'mock unauthorized' : 'mock server failure';
      send(status, body, status === 200 ? 'application/json' : 'text/plain');
    } else send(404, 'not found', 'text/plain');
    mock.calls.push({ method: req.method, path: req.url, status, auth: Boolean(req.headers.authorization) });
  });
});
await new Promise(r => mockServer.listen(0, '127.0.0.1', r));
const MOCK_ENDPOINT = `http://127.0.0.1:${mockServer.address().port}/v1`;

const initGithubMock = () => {
  window.__ghCalls = [];
  const original = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input.url;
    if (url.indexOf('https://api.github.com/') === 0) {
      const method = (init && init.method) || 'GET';
      window.__ghCalls.push({ url, method });
      if (method !== 'GET') return Promise.resolve(new Response('only GET allowed', { status: 405 }));
      const headers = { 'Content-Type': 'application/json' };
      if (url.indexOf('/commits/') >= 0) return Promise.resolve(new Response(JSON.stringify({ sha: window.__ghSha || '0123456789abcdef0123456789abcdef01234567' }), { status: 200, headers }));
      return Promise.resolve(new Response(JSON.stringify({ default_branch: 'design/v5.4-r3.1', private: false, permissions: { pull: true, push: false } }), { status: 200, headers }));
    }
    return original(input, init);
  };
};

async function runEngine(engineName, engineType) {
  let browser;
  try { browser = await engineType.launch({ headless: true }); }
  catch (e) {
    const reason = e.message.slice(0, 900);
    record(engineName, 'engine launch', 'NOT_RUN', reason);
    return { engine: engineName, status: 'NOT_RUN', launched: false, reason };
  }
  try {
    const runtimeErrors = [];
    const expectedNetworkConsoleErrors = [];
    const captureConsole = (scope, message) => {
      if (message.type() !== 'error') return;
      const text = message.text();
      // The test intentionally asks the local mock for HTTP 500/401. Those
      // responses are asserted by status text and are not uncaught JS errors.
      if (/Failed to load resource/.test(text)) expectedNetworkConsoleErrors.push(scope + ': ' + text);
      else runtimeErrors.push(scope + ': console ' + text);
    };
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'zh-CN', colorScheme: 'light', acceptDownloads: true });
      const page = await context.newPage();
      page.on('pageerror', e => runtimeErrors.push(vp.label + ': pageerror ' + e.message));
      page.on('console', m => captureConsole(vp.label, m));
      await test(engineName, `${vp.label} 五频道加载与无横向溢出`, async () => {
        await page.goto(BASE + '#home', { waitUntil: 'load' });
        await page.waitForSelector('#r31-app:not([hidden])', { timeout: 15000 });
        const r = await page.evaluate(async ({ channels }) => {
          document.documentElement.style.scrollBehavior = 'auto';
          const nav = document.querySelector('#r31-nav'); const mobile = document.querySelector('.r31-mobile-nav');
          const out = { title: document.title, h1: document.querySelector('h1')?.innerText || '', desktopNav: nav ? getComputedStyle(nav).display : 'missing', mobileNav: mobile ? getComputedStyle(mobile).display : 'missing', channels: [] };
          for (const id of channels) {
            location.hash = '#' + id;
            const el = document.getElementById(id);
            if (el) el.scrollIntoView({ block: 'start' });
            await new Promise(res => setTimeout(res, 35));
            out.channels.push({ id, exists: !!el, overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth, visible: !!el && el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < innerHeight });
          }
          return out;
        }, { channels: CHANNELS });
        assert(r.h1.includes('把模糊想法'), 'h1=' + r.h1);
        assert(r.desktopNav !== 'missing' && r.mobileNav !== 'missing', JSON.stringify(r));
        if (vp.width <= 720) assert(r.mobileNav !== 'none', 'mobile nav hidden: ' + JSON.stringify(r));
        else assert(r.desktopNav !== 'none', 'desktop nav hidden: ' + JSON.stringify(r));
        const bad = r.channels.filter(c => !c.exists || c.overflow > 1 || !c.visible);
        assert(bad.length === 0, JSON.stringify(bad));
        return r.channels.map(c => c.id + ':' + c.overflow).join(', ');
      });
      await context.close();
    }

    const context = await browser.newContext({ viewport: { width: 1440, height: 980 }, locale: 'zh-CN', colorScheme: 'light', acceptDownloads: true });
    await context.addInitScript(initGithubMock);
    const page = await context.newPage();
    page.on('pageerror', e => runtimeErrors.push('flow: pageerror ' + e.message));
    page.on('console', m => captureConsole('flow', m));
    await page.goto(BASE + '#home', { waitUntil: 'load' });
    await page.waitForSelector('#r31-app:not([hidden])', { timeout: 15000 });

    await test(engineName, '旧路由别名全部可达', async () => {
      const result = await page.evaluate(async ({ aliases }) => {
        document.documentElement.style.scrollBehavior = 'auto';
        const out = [];
        for (const [alias, target] of Object.entries(aliases)) {
          location.hash = '#' + alias;
          await new Promise(r => setTimeout(r, 220));
          const el = document.getElementById(target);
          const rect = el && el.getBoundingClientRect();
          out.push({ alias, target, exists: !!el, visible: !!rect && rect.bottom > 0 && rect.top < innerHeight });
        }
        return out;
      }, { aliases: ALIASES });
      const bad = result.filter(r => !r.exists || !r.visible);
      assert(bad.length === 0, JSON.stringify(bad));
      return result.length + ' aliases';
    });

    await test(engineName, '需求发现四题选择与状态标签', async () => {
      await page.goto(BASE + '#needs', { waitUntil: 'load' });
      await page.waitForSelector('#r31-app:not([hidden])', { timeout: 15000 });
      await page.fill('#r31-raw', '我想缩短新用户从问题到 Goal 的路径，但不知道应保留哪些内容。');
      await page.check('input[name="r31-baseline"][value="greenfield"]');
      await page.check('input[name="r31-user"][value="unknown"]');
      await page.check('input[name="r31-outcome"][value="ux"]');
      await page.check('input[name="r31-constraint"][value="quality"]');
      await sleep(150);
      const r = await page.evaluate(() => ({ states: Array.from(document.querySelectorAll('[data-q-state]')).map(n => n.textContent.trim()), brief: document.getElementById('r31-need-brief').innerText }));
      assert(r.states.length === 4, 'states=' + r.states.length);
      assert(r.states.filter(s => s.includes('已确认')).length === 3, JSON.stringify(r.states));
      assert(r.states.filter(s => s.includes('待确认')).length === 1, JSON.stringify(r.states));
      assert(r.brief.includes('待确认') && /greenfield|全新/.test(r.brief), 'brief missing');
      return r.states.join(' / ');
    });

    await test(engineName, '需求简报交接 Goal、确定性生成与合同校验', async () => {
      await page.click('#r31-need-to-goal');
      await page.waitForFunction(() => location.hash === '#goal', null, { timeout: 5000 });
      const fields = await page.evaluate(() => ({ title: document.getElementById('r31-goal-title').value, audience: document.getElementById('r31-goal-audience').value, baseline: document.getElementById('r31-goal-baseline').value }));
      assert(fields.title.includes('我想缩短'), 'title=' + fields.title);
      assert(fields.audience === '待确认', 'audience=' + fields.audience);
      assert(fields.baseline === 'greenfield', 'baseline=' + fields.baseline);
      const goal = JSON.parse(await page.textContent('#r31-goal-json'));
      const schema = validateGoalSchema(goal); const contract = validateGoalContract(goal);
      assert(schema.ok, JSON.stringify(schema.errors)); assert(contract.ok, JSON.stringify(contract.errors));
      assert(goal.status === 'DRAFT', 'status=' + goal.status);
      await page.click('#r31-goal-demo'); await sleep(100);
      const first = await page.textContent('#r31-goal-json');
      await page.click('#r31-goal-demo'); await sleep(100);
      const second = await page.textContent('#r31-goal-json');
      assert(first === second, 'non-deterministic');
      const g2 = JSON.parse(second); const v2 = validateGoalContract(g2); assert(v2.ok, JSON.stringify(v2.errors));
      return 'DRAFT; schema ok; deterministic; missing=' + goal.missing.length;
    });

    await test(engineName, 'Goal JSON 与 Markdown 下载', async () => {
      const preview = await page.textContent('#r31-goal-json');
      for (const [sel, name] of [['#r31-goal-download-json', 'ade-goal-draft.json'], ['#r31-goal-download-md', 'ade-goal-draft.md']]) {
        const [download] = await Promise.all([page.waitForEvent('download', { timeout: 7000 }), page.click(sel)]);
        assert(download.suggestedFilename() === name, 'filename=' + download.suggestedFilename());
        const file = await download.path();
        const disk = fs.readFileSync(file, 'utf8');
        if (name.endsWith('.json')) { assert(disk === preview, 'JSON differs'); const v = validateGoalContract(JSON.parse(disk)); assert(v.ok, 'download JSON invalid'); }
        else assert(disk.includes('DRAFT') && disk.length > 100, 'Markdown too short');
      }
      return '2 files';
    });

    await test(engineName, '搜索键盘打开、结果、Escape 归还焦点', async () => {
      await page.evaluate(() => document.body.focus());
      await page.keyboard.press('Meta+K'); await sleep(250);
      let r = await page.evaluate(() => ({ hidden: document.getElementById('r31-search-overlay').hidden, active: document.activeElement && document.activeElement.id }));
      assert(!r.hidden, 'overlay not opened'); assert(r.active === 'r31-search-input', 'active=' + r.active);
      await page.fill('#r31-search-input', '假通过'); await sleep(250);
      const count = await page.locator('#r31-search-results .r31-result').count();
      assert(count > 0, 'no results');
      await page.keyboard.press('Escape'); await sleep(150);
      r = await page.evaluate(() => ({ hidden: document.getElementById('r31-search-overlay').hidden, active: document.activeElement && document.activeElement.id }));
      assert(r.hidden, 'not closed'); assert(r.active === 'r31-search-btn', 'focus=' + r.active);
      return count + ' results';
    });

    await test(engineName, 'AI 连接成功、验证失败清凭据、撤销', async () => {
      await page.goto(BASE + '#connect', { waitUntil: 'load' });
      await page.waitForSelector('#r31-app:not([hidden])', { timeout: 15000 });
      await page.fill('#r31-ai-endpoint', MOCK_ENDPOINT); await page.fill('#r31-ai-model', 'mock-a'); await page.fill('#r31-ai-key', 'fake-test-key-not-a-real-secret');
      await page.check('#r31-ai-consent'); await page.click('#r31-ai-connect');
      await page.waitForFunction(() => document.getElementById('r31-ai-status').textContent.startsWith('已验证'), null, { timeout: 7000 });
      const ok = await page.evaluate(() => ({ mode: document.getElementById('r31-app').dataset.mode, key: sessionStorage.getItem('ade_r31_ai_key') || '' }));
      assert(ok.key === 'fake-test-key-not-a-real-secret', 'not stored');
      await page.click('#r31-ai-revoke'); await sleep(120);
      let r = await page.evaluate(() => ({ mode: document.getElementById('r31-app').dataset.mode, key: document.getElementById('r31-ai-key').value, stored: sessionStorage.getItem('ade_r31_ai_key') || '' }));
      assert(r.mode === 'basic' && r.key === '' && r.stored === '', JSON.stringify(r));
      mock.models = 500;
      await page.fill('#r31-ai-endpoint', MOCK_ENDPOINT); await page.fill('#r31-ai-model', 'mock-a'); await page.fill('#r31-ai-key', 'fake-test-key-not-a-real-secret'); await page.check('#r31-ai-consent'); await page.click('#r31-ai-connect');
      await page.waitForFunction(() => document.getElementById('r31-ai-status').textContent.includes('连接失败：HTTP 500'), null, { timeout: 7000 });
      r = await page.evaluate(() => ({ mode: document.getElementById('r31-app').dataset.mode, key: document.getElementById('r31-ai-key').value, consent: document.getElementById('r31-ai-consent').checked, storedKey: sessionStorage.getItem('ade_r31_ai_key') || '', storedConsent: sessionStorage.getItem('ade_r31_ai_consent') || '', goal: document.getElementById('r31-goal-json').textContent.length }));
      assert(r.mode === 'basic' && r.key === '' && r.consent === false && r.storedKey === '' && r.storedConsent === '', JSON.stringify(r));
      mock.models = 200;
      return 'success -> revoke -> 500 cleared; mode basic';
    });

    await test(engineName, 'GitHub 只读连接与 SHA 带入 Goal', async () => {
      await page.goto(BASE + '#connect', { waitUntil: 'load' });
      await page.waitForSelector('#r31-app:not([hidden])', { timeout: 15000 });
      await page.fill('#r31-gh-repo', 'pwl1987/ade-handbook'); await page.fill('#r31-gh-ref', 'design/v5.4-r3.1'); await page.fill('#r31-gh-token', 'fake-github-token-not-real');
      await page.check('#r31-gh-consent'); await page.click('#r31-gh-connect');
      await page.waitForFunction(() => document.getElementById('r31-gh-status').textContent.startsWith('已验证'), null, { timeout: 7000 });
      const r = await page.evaluate(() => ({ mode: document.getElementById('r31-app').dataset.mode, calls: window.__ghCalls, conn: JSON.parse(sessionStorage.getItem('ade_r31_gh_conn') || '{}') }));
      assert(r.mode === 'github', 'mode=' + r.mode);
      assert(r.calls.length === 2 && r.calls.every(c => c.method === 'GET'), JSON.stringify(r.calls));
      assert(r.conn.sha === MOCK_SHA, 'sha=' + r.conn.sha);
      await page.click('#r31-gh-to-goal'); await sleep(300);
      const goal = JSON.parse(await page.textContent('#r31-goal-json'));
      assert(goal.baseline.sha === MOCK_SHA, 'goal sha missing');
      return '2 GET; mode github; SHA propagated';
    });

    await test(engineName, '无 JavaScript 旧内容回退仍可读', async () => {
      const nojs = await browser.newContext({ viewport: { width: 1440, height: 980 }, locale: 'zh-CN', javaScriptEnabled: false });
      const p = await nojs.newPage();
      await p.goto(BASE + '?nojs=' + Date.now(), { waitUntil: 'load' });
      const r = await p.evaluate(() => ({ appHidden: document.getElementById('r31-app').hidden, legacyText: (document.querySelector('.r31-legacy') || document.body).innerText.length, hasUi10: document.body.innerText.toLowerCase().includes('ui-10') }));
      await nojs.close();
      assert(r.appHidden === true, 'app not hidden'); assert(r.legacyText > 5000, 'legacyText=' + r.legacyText); assert(r.hasUi10, 'ui-10 missing');
      return JSON.stringify(r);
    });

    await test(engineName, '全流程未出现未捕获运行时错误', async () => {
      assert(runtimeErrors.length === 0, runtimeErrors.slice(0, 5).join(' | '));
      return '0 runtime errors; expected network console=' + expectedNetworkConsoleErrors.length;
    });
    await context.close();
    return { engine: engineName, status: 'RUN', launched: true, version: await browser.version(), expectedNetworkConsoleErrors };
  } finally {
    await browser.close().catch(() => {});
  }
}

const engineResults = [];
for (const name of ENGINE_NAMES) {
  const type = pw[name];
  if (!type) {
    const reason = 'unknown Playwright engine: ' + name;
    record(name, 'engine launch', 'NOT_RUN', reason);
    engineResults.push({ engine: name, status: 'NOT_RUN', launched: false, reason });
    continue;
  }
  engineResults.push(await runEngine(name, type));
}
await new Promise(r => mockServer.close(r));
const failed = checks.filter(c => c.status === 'FAIL');
const notRun = checks.filter(c => c.status === 'NOT_RUN');
const summary = {
  total: checks.length,
  passed: checks.filter(c => c.status === 'PASS').length,
  failed: failed.length,
  notRun: notRun.length
};
let gitSha = null;
try { gitSha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch {}
const report = {
  generatedAt: new Date().toISOString(),
  gitSha,
  node: process.version,
  baseUrl: BASE,
  note: 'Playwright headless engines; real local HTTP build; local mock AI and in-page mock GitHub; not system Safari, not real third-party or manual acceptance',
  viewports: VIEWPORTS,
  engineResults,
  checks,
  summary
};
console.log(JSON.stringify({ summary, engineResults, failed: failed.map(c => ({ engine: c.engine, name: c.name, detail: c.detail })) }, null, 2));
if (process.env.ADE_CROSS_REPORT) {
  const reportPath = path.resolve(process.env.ADE_CROSS_REPORT);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  console.log('report: ' + reportPath);
}
process.exitCode = failed.length ? 1 : 0;
