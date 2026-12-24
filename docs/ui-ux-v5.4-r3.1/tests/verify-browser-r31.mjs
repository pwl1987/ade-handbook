import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

// R31-05 browser evidence. No Playwright dependency: use a locally installed Chrome
// through its loopback DevTools socket. No page network is permitted.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../..');
const prototype = path.resolve(__dirname, '../ADE-V5.4-R3.1-交互原型.html');
const prototypeUrl = pathToFileURL(prototype).href;
const capability = JSON.parse(fs.readFileSync(path.join(root, 'content/mode-capabilities.json'), 'utf8'));
const candidates = [
  process.env.CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const chromeBin = candidates.find((p) => fs.existsSync(p));
if (!chromeBin) {
  console.log('BLOCKED real browser: no local Chrome/Chromium/Edge found; no dependency installed.');
  process.exit(2);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ade-r31-05-browser-'));
const shotDir = process.env.R31_SCREENSHOT_DIR || '';
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
const chrome = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-background-networking', '--disable-component-update',
  '--disable-sync', '--disable-default-apps', '--disable-extensions', '--metrics-recording-only',
  '--disable-features=Translate', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let chromeStderr = '';
chrome.stderr.on('data', (data) => { chromeStderr += data; });
let ws;

try {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) await wait(50);
  if (!fs.existsSync(portFile)) throw new Error('Chrome did not expose DevTools: ' + chromeStderr.slice(-1000));
  const [port] = fs.readFileSync(portFile, 'utf8').trim().split('\n');
  let page;
  for (let i = 0; i < 100; i++) {
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    page = pages.find((p) => p.type === 'page');
    if (page) break;
    await wait(50);
  }
  if (!page?.webSocketDebuggerUrl) throw new Error('Chrome exposed no page target');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let sequence = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const request = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
      return;
    }
    for (const listener of listeners.get(message.method) ?? []) listener(message.params);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (method, listener) => {
    const list = listeners.get(method) ?? [];
    list.push(listener);
    listeners.set(method, list);
    return () => listeners.set(method, (listeners.get(method) ?? []).filter((item) => item !== listener));
  };
  const once = (method, timeoutMs = 5000) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { off(); reject(new Error('timeout waiting for ' + method)); }, timeoutMs);
    const off = on(method, (params) => { clearTimeout(timer); off(); resolve(params); });
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true, userGesture: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    }
    return result.result.value;
  };
  const click = (selector) => evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('missing click target: ' + ${JSON.stringify(selector)});
    el.click();
  })()`);
  const selectValue = (selector, value) => evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('missing select: ' + ${JSON.stringify(selector)});
    el.value = ${JSON.stringify(value)};
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const inputValue = (selector, value) => evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('missing input: ' + ${JSON.stringify(selector)});
    el.value = ${JSON.stringify(value)};
    el.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  const screenshot = async (name) => {
    if (!shotDir) return;
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(shotDir, name), Buffer.from(data, 'base64'));
  };

  const runtimeErrors = [];
  const requests = [];
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
    runtimeErrors.push(exceptionDetails.exception?.description ?? exceptionDetails.text);
  });
  on('Runtime.consoleAPICalled', ({ type, args }) => {
    if (type === 'error') runtimeErrors.push(args.map((a) => a.value ?? a.description).join(' '));
  });
  on('Log.entryAdded', ({ entry }) => {
    if (entry.level === 'error' && !/favicon/i.test(entry.text)) runtimeErrors.push(entry.text);
  });
  on('Network.requestWillBeSent', ({ request }) => requests.push(request.url));
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
  const version = await send('Browser.getVersion');
  console.log('REAL_BROWSER ' + version.product + ' / ' + version.revision);
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 980, deviceScaleFactor: 1, mobile: false });

  const load = async (hash = '') => {
    const loaded = once('Page.loadEventFired');
    const result = await send('Page.navigate', { url: prototypeUrl + hash });
    if (result.errorText) throw new Error('navigation failed: ' + result.errorText);
    await loaded;
    await wait(80);
  };
  const reloadAt = async (hash) => {
    await evaluate(`location.hash=${JSON.stringify(hash)}`);
    await wait(40);
    const loaded = once('Page.loadEventFired');
    await send('Page.reload', { ignoreCache: true });
    await loaded;
    await wait(60);
  };
  const expectState = async (which, label) => {
    const s = await evaluate(`(() => {
      const which=${JSON.stringify(which)};
      const prop=which==='AI'?'aiState':'gitState', bool=which==='AI'?'ai':'git';
      const top=document.querySelector(which==='AI'?'#ai-status':'#git-status');
      const dot=top?.querySelector('.dot');
      const stateLineText=[...document.querySelectorAll('.workspace-state')].map((e)=>e.innerText.replace(/\\s+/g,'')).join(' | '); const stateLine=stateLineText.includes(which+'：'+R[prop]);
      const foot=document.querySelector('#nav .navfoot')?.innerText ?? '';
      return { state:R[prop], connected:R[bool], top:top?.innerText.trim()??'', dot:dot?.className.trim()??'', stateLine, stateLineText, foot };
    })()`);
    const dotClass = { 未连接: 'dot', 连接中: 'dot busy', 已连接: 'dot on', 异常: 'dot err', 演示: 'dot demo' }[label];
    assert.equal(s.state, label, which + ' runtime label');
    assert.equal(s.connected, label === '已连接', which + ' boolean must mean connected only');
    assert(s.top.includes(label), which + ' top status: ' + s.top);
    assert.equal(s.dot, dotClass, which + ' dot class');
    assert.equal(s.stateLine, true, which + ' ' + label + ' state line: ' + JSON.stringify(s.stateLineText));
    assert(s.foot.includes(which + '：' + label), which + ' footer status');
    return s.state;
  };

  let passed = 0;
  const failures = [];
  const check = async (name, fn) => {
    try {
      await fn();
      passed++;
      console.log('PASS ' + name);
    } catch (error) {
      failures.push([name, error.message]);
      console.log('FAIL ' + name + ': ' + error.message);
    }
  };

  await load();

  await check('real local HTML loaded at 1440 with no external page request', async () => {
    assert(requests.length > 0);
    assert.deepEqual(requests.filter((url) => !url.startsWith('file:')), []);
    assert.deepEqual(runtimeErrors, []);
    const info = await evaluate(`(() => {
      const primary=[...document.querySelectorAll('.taskgrid .task')].filter((x)=>!x.closest('details'));
      return {
        route:st.route, hash:location.hash, width:innerWidth, routes:Object.keys(pages).length,
        primary:primary.filter((x)=>x.getClientRects().length).map((x)=>x.dataset.go),
        secondary:document.querySelectorAll('details .task').length,
        detailsOpen:document.querySelector('details').open,
        overflow:document.documentElement.scrollWidth-innerWidth,
        matrixRows:MODE_ROWS.length, runtime:RUNTIME_STATES,
      };
    })()`);
    assert.equal(info.route, 'home');
    assert.equal(info.hash, '#home');
    assert.equal(info.width, 1440);
    assert.equal(info.routes, 20);
    assert.deepEqual(info.primary, ['diagnose', 'needs', 'feedback']);
    assert.equal(info.secondary, 6);
    assert.equal(info.detailsOpen, false);
    assert(info.overflow <= 0, 'desktop horizontal overflow ' + info.overflow);
    assert.equal(info.matrixRows, 9);
    assert.deepEqual(info.runtime, ['未连接', '连接中', '已连接', '异常', '演示']);
    await screenshot('r31-05-home-1440.png');
  });

  await check('all nine rows x four modes are rendered verbatim from canonical capability data', async () => {
    const expected = capability.capabilities.map((row) => [
      row.label,
      ...['basic', 'ai', 'github', 'smart'].map((column) => row.cells[column].description),
    ]);
    assert.deepEqual(await evaluate('MODE_ROWS'), expected);
    await evaluate('go("settings")');
    const table = await evaluate(`(() => {
      const rows=[...document.querySelectorAll('.r31-table tbody tr')];
      return {rows:rows.length, cells:rows.map((r)=>[...r.querySelectorAll('th,td')].slice(0,5).map((x)=>x.innerText.trim()))};
    })()`);
    assert.equal(table.rows, 9);
    assert.deepEqual(table.cells, expected);
  });

  await check('home input recommends a real route; clicking it preserves intent and changes the page', async () => {
    await reloadAt('#home');
    await inputValue('textarea[data-r3input="intent"]', 'SQL 数据库安装失败，需要先确认版本');
    await evaluate('document.querySelector(\'button[data-r31="recommend"]\').click()');
    const rec = await evaluate(`(() => {
      const db=[...document.querySelectorAll('button[data-go="database"]')].find((x)=>x.getClientRects().length);
      return {had:!!db, text:document.querySelector('#main').innerText.includes('推荐下一步'), intent:R.intent};
    })()`);
    assert(rec.had);
    assert(rec.text);
    await click('#main button[data-go="database"]');
    const after = await evaluate('({route:st.route, h:document.querySelector("#main h1").innerText, intent:R.intent})');
    assert.equal(after.route, 'database');
    assert(after.h.includes('数据库'));
    assert.equal(after.intent, rec.intent);
  });

  await check('needs selections survive stage navigation and generate a live Goal contract', async () => {
    await reloadAt('#home');
    await click('.taskgrid .task[data-go="needs"]');
    assert.equal(await evaluate('st.route'), 'needs');
    await inputValue('textarea[data-r3input="intent"]', '开发会议记录软件，支持实时转写和自动纪要');
    await click('button[data-r3opt="kind"][data-r3val="新项目（绿地）"]');
    await click('button[data-r3opt="audience"][data-r3val="团队内部"]');
    await click('button[data-step="1"]');
    const stageOne = await evaluate('({step:R.step, intent:R.intent, kind:R.kind})');
    assert.equal(stageOne.step, 1);
    assert.equal(stageOne.intent, '开发会议记录软件，支持实时转写和自动纪要');
    assert.equal(stageOne.kind, '新项目（绿地）');
    await click('button[data-r3opt="features"][data-r3val="实时转写"]');
    await click('button[data-r3opt="features"][data-r3val="会议总结"]');
    await click('button[data-r3opt="platform"][data-r3val="Web 网页"]');
    await click('button[data-step="2"]');
    await click('button[data-r3opt="constraints"][data-r3val="数据不外发"]');
    await click('button[data-step="3"]');
    await click('button[data-r3opt="success"][data-r3val="真实用户完成任务"]');
    await screenshot('r31-05-needs-1440.png');
    await click('button[data-r3act="confirm"]');
    const goal = await evaluate(`(() => ({
      route:st.route, confirmed:R.confirmed, goal:R.intent,
      features:R.features, platform:R.platform,
      status:document.querySelector('#g-check').innerText,
      preview:document.querySelector('#goal-preview').innerText,
      check:goalObject().status,
    }))()`);
    assert.equal(goal.route, 'goal');
    assert.equal(goal.confirmed, true);
    assert.equal(goal.goal, '开发会议记录软件，支持实时转写和自动纪要');
    assert.deepEqual(goal.features, ['实时转写', '会议总结']);
    assert(goal.platform.includes('Web 网页'));
    assert(goal.preview.includes(goal.goal));
    assert(goal.preview.includes('实时转写') && goal.preview.includes('会议总结'));
    assert(goal.preview.includes('## 6. 逐项验收与证据'));
    assert(goal.status.includes('DRAFT'));
    assert.equal(goal.check, 'DRAFT');
    await screenshot('r31-05-goal-1440.png');
  });

  await check('AI and GitHub independently expose all five runtime states, failure falls back and invalidates consent', async () => {
    const aiSeen = new Set();
    const gitSeen = new Set();
    const initial = await evaluate('({intent:R.intent, features:R.features.slice(), goalScope:R.goalScope})');
    await click('#nav button[data-go="settings"]');
    assert.equal(await evaluate('st.route'), 'settings');
    await expectState('AI', '未连接');
    await expectState('GitHub', '未连接');
    aiSeen.add(await expectState('AI', '未连接'));
    gitSeen.add(await expectState('GitHub', '未连接'));

    await click('[data-r3act="connectAI"]');
    aiSeen.add(await expectState('AI', '连接中'));
    await wait(620);
    aiSeen.add(await expectState('AI', '已连接'));
    assert.equal(await evaluate('modeName()'), '智能研发顾问');
    await click('[data-r3act="preview"]');
    await click('[data-r3act="consent"]');
    assert.equal(await evaluate('R.consent'), true);
    await screenshot('r31-05-settings-ai-connected-1440.png');

    await selectValue('select[data-r3select="errorChoice"]', '429 限流');
    await click('[data-r3act="connectAI"]');
    const pending = await evaluate('({state:R.aiState, ai:R.ai, consent:R.consent, preview:R.preview, intent:R.intent, features:R.features.slice(), goalScope:R.goalScope})');
    assert.equal(pending.state, '连接中');
    assert.equal(pending.ai, false);
    assert.equal(pending.consent, false);
    assert.equal(pending.preview, false);
    await wait(620);
    aiSeen.add(await expectState('AI', '异常'));
    const failed = await evaluate('({ai:R.ai, intent:R.intent, features:R.features.slice(), goalScope:R.goalScope, text:document.querySelector("#main").innerText})');
    assert.equal(failed.ai, false);
    assert.equal(failed.intent, initial.intent);
    assert.deepEqual(failed.features, initial.features);
    assert.equal(failed.goalScope, initial.goalScope);
    assert(failed.text.includes('429 限流'));
    assert.equal(await evaluate('modeName()'), '基础研发导航');
    await screenshot('r31-05-settings-ai-error-1440.png');

    await selectValue('select[data-r3select="errorChoice"]', '连接成功');
    await click('[data-r3act="connectAI"]');
    await wait(620);
    await expectState('AI', '已连接');
    await click('[data-r3act="preview"]');
    await click('[data-r3act="consent"]');
    assert.equal(await evaluate('R.consent'), true);
    await click('[data-r3act="connectGit"]');
    gitSeen.add(await expectState('GitHub', '连接中'));
    assert.equal(await expectState('AI', '已连接'), '已连接');
    assert.equal(await evaluate('R.consent'), false, 'GitHub reconnect invalidates outbound consent');
    assert.equal(await evaluate('R.preview'), false, 'GitHub reconnect invalidates old preview');
    await wait(620);
    gitSeen.add(await expectState('GitHub', '已连接'));
    assert.equal(await evaluate('modeName()'), '智能工程顾问');
    await click('#nav button[data-go="home"]');
    await click('.taskgrid .task[data-go="diagnose"]');
    await click('[data-r3act="snapshot"]');
    assert.equal(await evaluate('R.snapshot'), true);
    const evidenceView = await evaluate(`({
      count:document.querySelectorAll('#main .r3-evidence .ev').length,
      text:document.querySelector('#main').innerText,
    })`);
    assert.equal(evidenceView.count, 4);
    assert(evidenceView.text.includes('pwl1987/ade-handbook · main'));
    assert(evidenceView.text.includes('已核查 content JSON'));
    assert(evidenceView.text.includes('未进行本轮实际网页 HTTP 验证'));
    await screenshot('r31-05-diagnose-snapshot-1440.png');
    await click('#nav button[data-go="settings"]');

    await click('button[data-r3opt="modelBudget"][data-r3val="全程关闭"]');
    aiSeen.add(await expectState('AI', '未连接'));
    gitSeen.add(await expectState('GitHub', '已连接'));
    assert.equal(await evaluate('modeName()'), '工程诊断');
    await click('[data-r3act="disconnectGit"]');
    gitSeen.add(await expectState('GitHub', '未连接'));
    await click('[data-r3act="demoGit"]');
    gitSeen.add(await expectState('GitHub', '演示'));
    assert.equal(await evaluate('R.snapshot'), false);
    await click('[data-r3act="preview"]');
    await click('[data-r3act="consent"]');
    assert.equal(await evaluate('R.consent'), false, 'GitHub demo cannot approve AI outbound consent');

    await selectValue('select[data-r3select="ghError"]', '403 权限不足');
    await click('[data-r3act="connectGit"]');
    gitSeen.add(await expectState('GitHub', '连接中'));
    await wait(620);
    gitSeen.add(await expectState('GitHub', '异常'));
    const gitFailed = await evaluate('({git:R.git, snapshot:R.snapshot, text:document.querySelector("#main").innerText})');
    assert.equal(gitFailed.git, false);
    assert.equal(gitFailed.snapshot, false);
    assert(gitFailed.text.includes('403 权限不足'));
    assert.equal(await evaluate('modeName()'), '基础研发导航');
    await click('[data-r3act="demoAI"]');
    aiSeen.add(await expectState('AI', '演示'));
    await click('[data-r3act="disconnectAI"]');
    aiSeen.add(await expectState('AI', '未连接'));
    await click('[data-r3act="demoGit"]');
    await click('[data-r3act="resetConnections"]');
    gitSeen.add(await expectState('GitHub', '未连接'));
    assert.deepEqual([...aiSeen].sort(), ['未连接', '异常', '已连接', '连接中', '演示'].sort());
    assert.deepEqual([...gitSeen].sort(), ['未连接', '异常', '已连接', '连接中', '演示'].sort());
    await screenshot('r31-05-settings-1440.png');
  });

  await check('all 95 solution IDs are reachable by typing their full title into UI search and clicking the hit', async () => {
    await reloadAt('#home');
    const failures = await evaluate(`(() => {
      const bad=[];
      for (const s of D.solutions) {
        const input=document.querySelector('#search');
        input.value=s.title;
        input.dispatchEvent(new Event('input',{bubbles:true}));
        const hit=document.querySelector('#results button[data-cmd="'+s.id+'"]');
        if(!hit){bad.push([s.id,'missing search hit']);continue}
        if(hit.textContent!==s.title){bad.push([s.id,'search label']);continue}
        hit.click();
        const heading=document.querySelector('#main h1')?.innerText ?? '';
        if(st.route!=='command'||st.sid!==s.id||heading!==s.title)bad.push([s.id,'click/navigation',st.route,st.sid,heading]);
      }
      return bad;
    })()`);
    assert.deepEqual(failures, []);
    assert.equal(await evaluate('D.solutions.length'), 95);
  });

  await check('20 routes render in Chrome and all 46 chapters, 58 terms and 95 solutions retain exact IDs', async () => {
    const result = await evaluate(`(() => {
      const bad=[];
      for(const route of Object.keys(pages)){
        go(route,false);
        if(!document.querySelector('#main .page-head'))bad.push([route,'no heading']);
        if(document.querySelector('#main').innerText.includes('undefined'))bad.push([route,'rendered undefined']);
      }
      go('library',false);
      const html=document.querySelector('#main').innerHTML;
      const missing=[];
      for(const x of D.chapters)if(!html.includes('id="'+x.id+'"'))missing.push(x.id);
      for(const x of D.glossary)if(!html.includes('id="term-'+x.id+'"'))missing.push('term-'+x.id);
      for(const x of D.solutions)if(!html.includes('data-cmd="'+x.id+'"'))missing.push(x.id);
      return {bad, missing, chapters:D.chapters.length, terms:D.glossary.length, routes:Object.keys(pages).length, solutions:D.solutions.length};
    })()`);
    assert.deepEqual(result.bad, []);
    assert.deepEqual(result.missing, []);
    assert.equal(result.routes, 20);
    assert.equal(result.chapters, 46);
    assert.equal(result.terms, 58);
    assert.equal(result.solutions, 95);
  });

  await check('valid deep links open exact chapter/term/instruction; malformed and prototype-key hashes return home', async () => {
    await reloadAt('#home');
    await evaluate('location.hash="#ch-01"');
    await wait(100);
    let link = await evaluate('({route:st.route, open:document.getElementById("ch-01")?.open, text:document.getElementById("ch-01")?.innerText??""})');
    assert.equal(link.route, 'library');
    assert.equal(link.open, true);
    assert(link.text.length > 10);
    await evaluate('location.hash="#term-0"');
    await wait(100);
    link = await evaluate('({route:st.route, exists:!!document.getElementById("term-0"), open:document.getElementById("term-0")?.open, text:document.getElementById("term-0")?.innerText??""})');
    assert.equal(link.route, 'library');
    assert.equal(link.exists, true);
    assert.equal(link.open, true);
    assert(link.text.length > 2);
    await evaluate('location.hash="#sol-plan-08"');
    await wait(100);
    link = await evaluate('({route:st.route, sid:st.sid, h:document.querySelector("#main h1")?.innerText??""})');
    assert.equal(link.route, 'command');
    assert.equal(link.sid, 'plan-08');
    assert(link.h.includes('不知道下一步'));
    for (const id of await evaluate('D.chapters.map((x)=>x.id)')) {
      await evaluate(`location.hash=${JSON.stringify('#' + id)}`);
      await wait(80);
      const chapter = await evaluate(`({route:st.route, open:document.getElementById(${JSON.stringify(id)})?.open??false, text:document.getElementById(${JSON.stringify(id)})?.innerText??''})`);
      assert.equal(chapter.route, 'library', 'chapter deep link route ' + id);
      assert.equal(chapter.open, true, 'chapter deep link not open ' + id);
      assert(chapter.text.length > 10, 'chapter deep link empty ' + id);
    }
    for (const id of await evaluate('D.glossary.map((x)=>x.id)')) {
      await evaluate(`location.hash=${JSON.stringify('#term-' + id)}`);
      await wait(80);
      const term = await evaluate(`({route:st.route, open:document.getElementById(${JSON.stringify('term-' + id)})?.open??false, text:document.getElementById(${JSON.stringify('term-' + id)})?.innerText??''})`);
      assert.equal(term.route, 'library', 'term deep link route ' + id);
      assert.equal(term.open, true, 'term deep link not open ' + id);
      assert(term.text.length > 2, 'term deep link empty ' + id);
    }
    for (const item of await evaluate('D.solutions.map((x)=>({id:x.id,title:x.title}))')) {
      await evaluate(`location.hash=${JSON.stringify('#sol-' + item.id)}`);
      await wait(80);
      const instruction = await evaluate('({route:st.route, sid:st.sid, h:document.querySelector("#main h1")?.innerText??""})');
      assert.equal(instruction.route, 'command', 'instruction deep link route ' + item.id);
      assert.equal(instruction.sid, item.id, 'instruction deep link id ' + item.id);
      assert.equal(instruction.h, item.title, 'instruction deep link title ' + item.id);
    }

    for (const hash of ['#__proto__', '#constructor', '#toString', '#does-not-exist', '#ch-999', '#term-999', '#%E0%A4%A']) {
      await evaluate('go("settings")');
      await evaluate(`location.hash=${JSON.stringify(hash)}`);
      await wait(100);
      const state = await evaluate('({route:st.route, hash:location.hash, h:document.querySelector("#main h1")?.innerText??""})');
      assert.equal(state.route, 'home', 'bad hash fallback ' + hash);
      assert.equal(state.hash, '#home', 'bad hash normalization ' + hash);
      assert(state.h.length > 0);
    }
    await evaluate('location.hash="#command/not-a-solution"');
    await wait(100);
    const fallback = await evaluate('({route:st.route, sid:st.sid, hash:location.hash, h:document.querySelector("#main h1")?.innerText??""})');
    assert.equal(fallback.route, 'command');
    assert.equal(fallback.sid, 'plan-09');
    assert.equal(fallback.hash, '#command/plan-09');
    assert(fallback.h.length > 0);
    assert.deepEqual(runtimeErrors, [], 'browser errors after hash fuzzing');
  });

  await check('390/360/320 mobile viewports have no page overflow, reveal the menu and scroll the capability table internally', async () => {
    for (const [width, height] of [[390, 844], [360, 800], [320, 700]]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
      await evaluate('go("home",false)');
      await wait(80);
      const m = await evaluate(`(() => {
        const primary=[...document.querySelectorAll('.taskgrid .task')].filter((x)=>!x.closest('details'));
        const aside=document.querySelector('.shell aside');
        return {
          innerWidth, route:st.route,
          pageOverflow:document.documentElement.scrollWidth-innerWidth,
          bodyOverflow:document.body.scrollWidth-innerWidth,
          primary:primary.filter((x)=>x.getClientRects().length).length,
          detailsOpen:document.querySelector('details').open,
          asideDisplay:getComputedStyle(aside).display,
          cardColumns:getComputedStyle(document.querySelector('.taskgrid')).gridTemplateColumns,
        };
      })()`);
      assert.equal(m.innerWidth, width);
      assert(m.pageOverflow <= 0, width + ' page horizontal overflow: ' + m.pageOverflow);
      assert(m.bodyOverflow <= 0, width + ' body horizontal overflow: ' + m.bodyOverflow);
      assert.equal(m.primary, 3);
      assert.equal(m.detailsOpen, false);
      assert.equal(m.asideDisplay, 'none');
      assert(!m.cardColumns.includes(' '), 'mobile task grid should be one column');
      await screenshot('r31-05-home-' + width + '.png');
    }
    await click('#menubtn');
    const opened = await evaluate(`(() => ({
      shown:document.querySelector('.shell aside').classList.contains('show'),
      display:getComputedStyle(document.querySelector('.shell aside')).display,
      expanded:document.querySelector('#menubtn').getAttribute('aria-expanded'),
      pageOverflow:document.documentElement.scrollWidth-innerWidth,
    }))()`);
    assert.equal(opened.shown, true);
    assert.equal(opened.display, 'block');
    assert.equal(opened.expanded, 'true');
    assert(opened.pageOverflow <= 0);
    await screenshot('r31-05-home-320-menu.png');
    await click('#nav button[data-go="settings"]');
    await wait(80);
    const settings = await evaluate(`(() => {
      const wrap=document.querySelector('.table-scroll');
      return {
        route:st.route, shown:document.querySelector('.shell aside').classList.contains('show'),
        expanded:document.querySelector('#menubtn').getAttribute('aria-expanded'),
        pageOverflow:document.documentElement.scrollWidth-innerWidth,
        bodyOverflow:document.body.scrollWidth-innerWidth,
        tableClient:wrap.clientWidth, tableScroll:wrap.scrollWidth, rows:wrap.querySelectorAll('tbody tr').length,
      };
    })()`);
    assert.equal(settings.route, 'settings');
    assert.equal(settings.shown, false);
    assert.equal(settings.expanded, 'false');
    assert(settings.pageOverflow <= 0);
    assert(settings.bodyOverflow <= 0);
    assert.equal(settings.rows, 9);
    assert(settings.tableScroll > settings.tableClient, 'mobile capability table should scroll inside its wrapper');
    await screenshot('r31-05-settings-320.png');
  });

  await check('SVG review: all 40 boards are well-formed and contain no stale 81-count or old mode-row claim', async () => {
    const svgDir = path.resolve(__dirname, '../svg');
    const svgFiles = fs.readdirSync(svgDir).filter((name) => name.endsWith('.svg')).sort().map((name) => path.join(svgDir, name));
    assert.equal(svgFiles.length, 40);
    const lint = spawnSync('xmllint', ['--noout', ...svgFiles], { encoding: 'utf8' });
    if (lint.error?.code === 'ENOENT') {
      console.log('NOT_RUN xmllint not installed');
    } else {
      assert.equal(lint.status, 0, lint.stderr.slice(0, 1000));
    }
    const forbidden = /81\s*(?:条|个)|MODE_ROWS|off\s*\/\s*ok\s*\/\s*error/;
    for (const file of svgFiles) {
      const source = fs.readFileSync(file, 'utf8');
      const text = [...source.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1]).join(' ');
      assert(!forbidden.test(text), path.basename(file) + ' has stale text');
    }
  });

  await check('no runtime errors or disallowed page requests occurred during the whole run', async () => {
    assert.deepEqual(runtimeErrors, []);
    assert.deepEqual(requests.filter((url) => !url.startsWith('file:')), []);
  });

  console.log(`SUMMARY ${passed} PASS / ${failures.length} FAIL`);
  for (const [name, message] of failures) console.log('FAILED_CHECK ' + name + ': ' + message);
  console.log(failures.length ? 'VERDICT FAIL' : 'VERDICT PASS');
  if (failures.length) process.exitCode = 1;
} catch (error) {
  console.error('BROWSER_HARNESS_ERROR ' + error.stack);
  process.exitCode = 2;
} finally {
  try { ws?.close(); } catch {}
  chrome.kill('SIGTERM');
  await Promise.race([
    new Promise((resolve) => chrome.once('exit', resolve)),
    wait(1000),
  ]);
  if (chrome.exitCode === null) chrome.kill('SIGKILL');
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
