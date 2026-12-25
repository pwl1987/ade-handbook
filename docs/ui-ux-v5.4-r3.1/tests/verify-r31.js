const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '../ADE-V5.4-R3.1-交互原型.html'), 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const capabilityContract = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../content/mode-capabilities.json'), 'utf8'));

// A small deterministic DOM/timer harness. It is NOT a browser and does not prove CSS layout or real network behavior.
const nodes = {};
const listeners = {};
const classList = { toggle() { return false; }, remove() {}, add() {} };
const mk = () => ({
  innerHTML: '', value: '', textContent: '', classList, style: { setProperty() {} },
  selectionStart: 0, setSelectionRange() {}, setAttribute() {}, addEventListener() {},
  focus() {}, append() {}, remove() {}, click() {}, scrollIntoView() {},
});
const location = { hash: '' };
const document = {
  querySelector(s) { return nodes[s] ??= mk(); },
  getElementById(s) { return nodes[s] ??= mk(); },
  documentElement: mk(), body: mk(),
  createElement() { return mk(); },
  addEventListener(type, fn) { (listeners[type] ??= []).push(fn); },
};
const timerQueue = [];
let nextTimerId = 0;
const ctx = {
  document,
  window: { scrollTo() {}, addEventListener() {} },
  location,
  history: { replaceState(_state, _title, url) { location.hash = String(url); } },
  localStorage: { getItem: () => null, setItem() {} },
  console,
  clearTimeout(id) { const i = timerQueue.findIndex((t) => t.id === id); if (i >= 0) timerQueue.splice(i, 1); },
  setTimeout(fn, ms = 0) { const id = ++nextTimerId; timerQueue.push({ id, fn, ms }); return id; },
  navigator: {},
  URL: { createObjectURL() { return 'blob:mock'; }, revokeObjectURL() {} },
  Blob,
};
vm.createContext(ctx);
vm.runInContext(js, ctx);
const run = (source) => vm.runInContext(source, ctx);
const plain = (value) => JSON.parse(JSON.stringify(value));
const main = () => nodes['#main'].innerHTML;
const initialR = JSON.stringify(run('R'));
const initialR31 = JSON.stringify(run('R31'));

function clearTimers() { timerQueue.length = 0; }
function flushTimers() {
  let count = 0;
  while (timerQueue.length) {
    if (++count > 500) throw new Error('timer flush did not settle');
    timerQueue.shift().fn();
  }
}
function resetAll() {
  clearTimers();
  run(`Object.assign(R, ${initialR})`);
  run(`Object.assign(R31, ${initialR31})`);
}
function click(dataset = {}) {
  const b = {
    dataset, id: '',
    hasAttribute(k) {
      if (k === 'data-step') return 'step' in dataset;
      if (k === 'data-more') return 'more' in dataset;
      return false;
    },
  };
  for (const listener of listeners.click ?? []) listener({ target: { closest: (selector) => selector === 'button' ? b : null } });
}
function input(dataset, value, id = 'mock-r3-input', tagName = 'TEXTAREA') {
  const target = { dataset, value, id, tagName, selectionStart: value.length };
  for (const listener of listeners.input ?? []) listener({ target });
}

// 1. The embedded matrix is derived verbatim from the single canonical capability definition.
const columns = ['basic', 'ai', 'github', 'smart'];
const expectedRows = capabilityContract.capabilities.map((row) => [
  row.label,
  ...columns.map((column) => row.cells[column].description),
]);
assert.deepStrictEqual(plain(run('MODE_ROWS')), expectedRows);
assert.equal(expectedRows.length, 9);
assert.deepStrictEqual(plain(run('RUNTIME_STATES')), ['未连接', '连接中', '已连接', '异常', '演示']);
run('st.route="settings";render()');
for (const mode of ['基础研发导航', '工程诊断', '智能研发顾问', '智能工程顾问']) assert(main().includes(mode), 'missing work mode ' + mode);

// 2. Route, term and content-ID reachability (retains the original 20-route and exact-content assertions).
const routes = run('Object.keys(pages)');
assert.equal(routes.length, 20);
for (const route of routes) {
  run('go(' + JSON.stringify(route) + ',false)');
  assert.equal(run('st.route'), route, 'go() must accept registered route ' + route);
  assert(main().includes('page-head'), route);
  assert(!main().includes('undefined'), route + ' contains undefined');
  assert(nodes['#ai-status'].innerHTML.includes(run('R.aiState')), route + ' AI status not mirrored');
  assert(nodes['#git-status'].innerHTML.includes(run('R.gitState')), route + ' GitHub status not mirrored');
}
for (const sid of run('D.solutions.map(s=>s.id)')) {
  run('st.sid=' + JSON.stringify(sid) + ';st.route="command";render()');
  assert(main().includes(run('E(S[st.sid].title)')), sid);
}
run('st.route="library";st.quad="全部";st.routeFilter="全部";st.termQ="";render()');
for (const id of run('D.chapters.map(x=>x.id)')) assert(main().includes('id="' + id + '"'), id);
for (const id of run('D.glossary.map(x=>x.id)')) assert(main().includes('id="term-' + id + '"'), id);

// 3. First-screen three entries, mode x stage rendering, and selection propagation.
resetAll();
run('st.route="home";render()');
const homeHtml = main();
const primary = homeHtml.split('<details')[0];
assert.equal((primary.match(/class="task"/g) || []).length, 3, 'home must expose exactly three high-frequency task entries before details');
assert(primary.includes('原始目标（可选'));
assert(!homeHtml.includes('<details open'), 'more scenarios start collapsed');
const more = homeHtml.split('<details')[1].split('</details>')[0];
assert.equal((more.match(/class="task"/g) || []).length, 6, 'additional entries stay behind progressive disclosure');
for (const [entry, snippet] of [['diagnose', '项目诊断'], ['needs', '需求发现'], ['feedback', '读懂 Agent 反馈']]) {
  run('st.route="home";R31.more=false;render()');
  assert(primary.includes('class="task" data-go="' + entry + '"'), 'missing high-frequency entry ' + entry);
  click({ go: entry });
  assert.equal(run('st.route'), entry);
  assert(main().includes(snippet), 'entry did not render page ' + entry);
}
run('R31.more=true;st.route="home";render()');
assert(main().includes('<details open'), 'more scenarios can be disclosed');
run('R31.more=false;render()');
for (const ai of [false, true]) for (const gh of [false, true]) {
  run('R.ai=' + ai + ';R.git=' + gh + ';st.route="home";render()');
  assert(main().includes(run('modeName()')));
  for (let step = 0; step < 4; step++) {
    run('R.step=' + step + ';st.route="needs";render()');
    assert(main().includes(run('stageNames[R.step]')));
  }
}
resetAll();
run('st.route="needs";R.step=0;render()');
input({ r3input: 'intent' }, '测试会议软件');
assert.equal(run('R.intent'), '测试会议软件');
click({ r3opt: 'kind', r3val: '新项目（绿地）' });
click({ r3opt: 'audience', r3val: '团队内部' });
click({ step: '1' });
assert.equal(run('R.step'), 1);
const featureChoices = plain(run('inferred()'));
assert(featureChoices.length >= 1, 'no inferred features');
const chosenFeature = featureChoices[0];
click({ r3opt: 'features', r3val: chosenFeature, multi: '1' });
click({ r3opt: 'platform', r3val: 'Web 网页', multi: '1' });
assert(run('R.features.includes(' + JSON.stringify(chosenFeature) + ')'));
assert(run('R.platform.includes("Web 网页")') && !run('R.platform.includes("未确定")'));
click({ r3act: 'next' });
assert.equal(run('R.step'), 2);
click({ r3opt: 'constraints', r3val: '数据不外发', multi: '1' });
click({ r3act: 'next' });
assert.equal(run('R.step'), 3);
click({ r3opt: 'success', r3val: '真实用户完成任务', multi: '1' });
click({ r3act: 'confirm' });
assert.equal(run('R.confirmed'), true);
assert.equal(run('st.route'), 'goal');
let linkedGoal = plain(run('goalObject()'));
assert.equal(linkedGoal.goal, '测试会议软件');
assert.equal(linkedGoal.projectType, '新项目（绿地）');
assert.equal(linkedGoal.audience, '团队内部');
assert(linkedGoal.scope.include.includes(chosenFeature));
assert(linkedGoal.scope.platform.includes('Web 网页'));
assert(linkedGoal.acceptance.some((item) => item.criterion === '真实用户完成任务'));
if (featureChoices.length > 1) {
  const secondFeature = featureChoices[1];
  run('st.route="needs";R.step=1;render()');
  click({ r3opt: 'features', r3val: secondFeature, multi: '1' });
  assert.equal(run('R.confirmed'), false, 'changing a requirement must invalidate confirmation');
  linkedGoal = plain(run('goalObject()'));
  assert(linkedGoal.scope.include.includes(chosenFeature) && linkedGoal.scope.include.includes(secondFeature));
}
resetAll();

// 4. Both connections expose all five runtime states; failure falls back without discarding selections.
function assertState(which, label) {
  const prop = which === 'AI' ? 'aiState' : 'gitState';
  const connected = which === 'AI' ? 'ai' : 'git';
  const dom = which === 'AI' ? nodes['#ai-status'].innerHTML : nodes['#git-status'].innerHTML;
  const footer = nodes['#nav .navfoot'].innerHTML;
  const dotClass = { 未连接: 'dot ', 连接中: 'dot busy', 已连接: 'dot on', 异常: 'dot err', 演示: 'dot demo' }[label];
  assert.equal(run('R.' + prop), label, which + ' state should be ' + label);
  assert.equal(run('R.' + connected), label === '已连接', which + ' boolean must only mean connected');
  assert(main().includes(which + '：' + label), which + ' stateLine/settings label missing: ' + label);
  assert(dom.includes(label), which + ' header label missing: ' + label);
  assert(footer.includes(which + '：' + label), which + ' footer label missing: ' + label);
  assert(dom.includes('class="' + dotClass + '"'), which + ' dot style missing: ' + label);
}

resetAll();
run('st.route="settings";render()');
assertState('AI', '未连接');
assertState('GitHub', '未连接');
assert(main().includes('data-r3act="connectAI"') && main().includes('data-r3act="demoAI"'));
assert(main().includes('data-r3act="connectGit"') && main().includes('data-r3act="demoGit"'));

// AI: 未连接 -> 连接中 -> 已连接 -> 未连接 -> 连接中 -> 异常 -> 未连接 -> 演示.
click({ r3act: 'connectAI' });
assertState('AI', '连接中');
assert(timerQueue.length > 0);
flushTimers();
assertState('AI', '已连接');
assert.equal(run('modeName()'), '智能研发顾问');
click({ r3act: 'preview' });
click({ r3act: 'consent' });
assert.equal(run('R.consent'), true);
clearTimers();
run('R.intent="保留目标";R.features=["实时转写"];R.errorChoice="429 限流"');
click({ r3act: 'connectAI' });
assertState('AI', '连接中');
assert.equal(run('R.intent'), '保留目标');
assert.equal(run('R.features[0]'), '实时转写');
assert.equal(run('R.consent'), false);
assert.equal(run('R.preview'), false);
flushTimers();
assertState('AI', '异常');
assert(main().includes('429 限流'));
assert.equal(run('modeName()'), '基础研发导航');
assert.equal(run('R.intent'), '保留目标');
assert.equal(run('R.features[0]'), '实时转写');
click({ r3act: 'disconnectAI' });
assertState('AI', '未连接');
click({ r3act: 'demoAI' });
assertState('AI', '演示');
click({ r3act: 'connectAI' }); // demo state is not connected; reconnecting starts a fresh attempt
assertState('AI', '连接中');
flushTimers();
// errorChoice is still 429 from the failure above, so this attempt returns to 异常, not 已连接.
assertState('AI', '异常');
click({ r3act: 'demoAI' });
assertState('AI', '演示');
click({ r3act: 'preview' });
click({ r3act: 'consent' });
assert.equal(run('R.consent'), false, 'demo AI must not obtain outbound consent');
resetAll();
run('st.route="settings";render()');
run('R.aiType="关闭 AI"');
click({ r3act: 'connectAI' });
assertState('AI', '未连接');
clearTimers();

// GitHub: 未连接 -> 连接中 -> 已连接 -> 未连接 -> 连接中 -> 异常 -> 未连接 -> 演示.
resetAll();
run('st.route="settings";render()');
click({ r3act: 'connectGit' });
assertState('GitHub', '连接中');
flushTimers();
assertState('GitHub', '已连接');
assert.equal(run('modeName()'), '工程诊断');
click({ r3act: 'snapshot' });
assert.equal(run('R.snapshot'), true);
clearTimers();
run('R.ghError="403 权限不足"');
click({ r3act: 'connectGit' });
assertState('GitHub', '连接中');
assert.equal(run('R.snapshot'), false);
assert.equal(run('R.git'), false);
flushTimers();
assertState('GitHub', '异常');
assert(main().includes('403 权限不足'));
assert.equal(run('R.snapshot'), false);
assert.equal(run('modeName()'), '基础研发导航');
click({ r3act: 'disconnectGit' });
assertState('GitHub', '未连接');
click({ r3act: 'demoGit' });
assertState('GitHub', '演示');
assert.equal(run('R.snapshot'), false);
click({ r3act: 'disconnectGit' });
assertState('GitHub', '未连接');

// Pending attempts are cancelled by reset and by changing the connection type.
resetAll();
run('st.route="settings";render()');
click({ r3act: 'connectAI' });
click({ r3act: 'connectGit' });
assertState('AI', '连接中');
assertState('GitHub', '连接中');
click({ r3act: 'resetConnections' });
assertState('AI', '未连接');
assertState('GitHub', '未连接');
flushTimers();
assertState('AI', '未连接');
assertState('GitHub', '未连接');
clearTimers();
click({ r3act: 'connectAI' });
assertState('AI', '连接中');
click({ r3opt: 'aiType', r3val: '本地兼容服务' });
assertState('AI', '未连接');
flushTimers();
assertState('AI', '未连接');
resetAll();

// 5. Goal preview now carries the R31-03 authorization/task fields; same fixture workflow as before.
run('R.intent="测试会议软件";R.kind="新项目（绿地）";R.features=["实时转写"];R.success=["真实用户完成任务"];R.confirmed=true;st.route="goal";render()');
assert(main().includes('测试会议软件'));
assert(main().includes('实时转写'));
assert.equal(run('goalObject().status'), 'DRAFT');
assert.deepStrictEqual(plain(run('goalObject().authorization.requestedActions')), []);
assert.deepStrictEqual(plain(run('goalObject().tasks[0].requires')), ['read']);
assert(plain(run('goalObject().tasks.every(t => t.acceptance.length > 0)')));
fs.writeFileSync(path.join(__dirname, 'draft-fixture.json'), run('JSON.stringify(goalObject(),null,2)') + '\n');
run('R.audience="团队内部";R.platform=["Web 网页"];R31.baselineKind="新项目 · 尚无仓库";R31.writer="仅只读 · 无写入者";R31.acceptDetail="上传录音后显示纪要，失败可重试";R.ai=false;R.git=false');
assert.equal(run('goalObject().status'), 'READY_FOR_REVIEW');
assert.equal(run('goalObject().revision'), 1);
assert.equal(run('goalObject().authorization.requestedActions.length'), 0);
assert(run('goalObject().tasks.every(t => t.acceptance.length === goalObject().acceptance.length)'));
assert(run('!configExport().includes("测试会议软件")'));
click({ r31: 'approve' });
assert.equal(run('goalObject().status'), 'REVIEWED_CANDIDATE');
assert.equal(run('goalObject().authorization.allowed.join()'), 'read');
click({ r3act: 'disconnectAI' });
assert(!run('R.ai'));
run('R.errorChoice="429 限流"');
click({ r3act: 'connectAI' });
flushTimers();
assert(!run('R.ai'));
assert.equal(run('R.aiState'), '异常');
clearTimers();
run('R.errorChoice="连接成功";R.aiType="个人受控网关"');
click({ r3act: 'connectAI' });
flushTimers();
assert(run('R.ai'));
clearTimers();
run('R.git=false');
click({ r3act: 'preview' });
click({ r3act: 'consent' });
assert(run('R.consent'));
click({ r3act: 'consent' });
assert(!run('R.consent'));
clearTimers();
run('R.ghError="403 权限不足"');
click({ r3act: 'connectGit' });
flushTimers();
assert(!run('R.git'));
assert.equal(run('R.gitState'), '异常');
clearTimers();
run('R.ghError="连接成功"');
click({ r3act: 'connectGit' });
flushTimers();
assert(run('R.git'));
click({ r3act: 'snapshot' });
assert(run('R.snapshot'));
click({ r3act: 'preview' });
click({ r3act: 'consent' });
assert(run('R.consent'));
click({ r3act: 'disconnectGit' });
assert(!run('R.consent'));
clearTimers();
click({ r3act: 'practiceFetch' });
assert(run('R.practiceFetched'));
click({ r3act: 'reviewPractice' });
assert.equal(run('R.practiceTab'), '审核与影响');
assert.equal(run('D.solutions.length'), 95);
assert.equal(run('D.chapters.length'), 46);
assert.equal(run('D.glossary.length'), 58);
click({ r31: 'source:0' });
assert(run('R31.sourceDisabled.includes(0)'));
click({ r31: 'expire:1' });
assert(run('R31.sourceExpired.includes(1)'));
run('R.kind="已有项目（棕地）";R31.baselineKind="用户指定 SHA（待验证）";R31.sha="bad"');
assert(run('goalObject().missing.some(x=>x.includes("基线"))'));
run('R31.sha="a".repeat(40)');
assert.equal(run('goalObject().status'), 'READY_FOR_REVIEW');
run('R.features.push("自动纪要")');
assert(run('goalObject().missing.some(x=>x.includes("逐功能验收"))'));
run('R31.acDetails["实时转写"]="上传录音可见逐句文本";R31.acDetails["自动纪要"]="可见可编辑纪要"');
assert.equal(run('goalObject().status'), 'READY_FOR_REVIEW');
assert(run('goalObject().tasks.every(t => t.acceptance.length === goalObject().acceptance.length)'));
fs.writeFileSync(path.join(__dirname, 'goal-fixture.json'), run('JSON.stringify(goalObject(),null,2)') + '\n');

// 6. R31-05: disabling AI/budget cancels in-flight attempts; new GitHub attempts invalidate consent.
resetAll();
run('st.route="settings";render()');
click({ r3act: 'connectAI' });
assertState('AI', '连接中');
click({ r3opt: 'modelBudget', r3val: '全程关闭' });
assertState('AI', '未连接');
flushTimers();
assertState('AI', '未连接');
clearTimers();
resetAll();
run('st.route="settings";render()');
click({ r3act: 'connectAI' });
flushTimers();
assertState('AI', '已连接');
click({ r3act: 'preview' });
click({ r3act: 'consent' });
assert.equal(run('R.consent'), true);
click({ r3act: 'connectGit' });
assertState('AI', '已连接');
assertState('GitHub', '连接中');
assert.equal(run('R.preview'), false, 'GitHub reconnect must require a fresh preview');
assert.equal(run('R.consent'), false, 'GitHub reconnect must invalidate prior outbound consent');
flushTimers();
assertState('GitHub', '已连接');
resetAll();

// 7. R31-05: malformed or prototype-key hashes return home; unknown command hashes use the default and normalize.
for (const hash of ['#__proto__', '#constructor', '#toString', '#unknown', '#sol-missing', '#%E0%A4%A']) {
  run('st.route="settings";render()');
  run('location.hash=' + JSON.stringify(hash) + ';fromHash()');
  assert.equal(run('st.route'), 'home', 'bad hash must fall back to home: ' + hash);
  assert.equal(run('location.hash'), '#home', 'bad hash must be normalized: ' + hash);
  assert(main().includes('page-head'));
}
run('location.hash="#command/missing";fromHash()');
assert.equal(run('st.route'), 'command');
assert.equal(run('st.sid'), 'plan-09');
assert.equal(run('location.hash'), '#command/plan-09');
run('go("__proto__")');
assert.equal(run('st.route'), 'home');
assert.equal(run('location.hash'), 'home');
run('location.hash="#sol-plan-08";fromHash()');
assert.equal(run('st.route'), 'command');
assert.equal(run('st.sid'), 'plan-08');
assert(main().includes(run('E(S["plan-08"].title)')));

assert(!/\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(/.test(js));
console.log('PASS R3.1 Node 模拟 DOM：九行能力矩阵逐字、20路由、三入口与选择联动、连接五态/故障回退/取消/演示边界、Goal合同字段与回归；非真实浏览器。');
