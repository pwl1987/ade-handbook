/* ADE V5.4 R3.1 正式页面的客户端交互：需求简报、Goal 候选、四模式连接、搜索与降级。 */
(function () {
  'use strict';

  var DATA = window.__ADE_R31__ || {};
  var GOAL = window.ADE_R31_GOAL;
  var app = document.getElementById('r31-app');
  if (!app) return;

  app.hidden = false;
  document.documentElement.classList.add('r31-enhanced');
  document.documentElement.dataset.theme = 'light';
  try { localStorage.setItem('ade_v4_theme', 'light'); } catch (_) {}

  function $(selector, root) { return (root || document).querySelector(selector); }
  function $$(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }
  function text(value) { return value == null ? '' : String(value).replace(/\r\n/g, '\n').trim(); }
  function lines(value) {
    return text(value).split('\n').map(function (line) { return line.replace(/^\s*[-*•]\s*/, '').trim(); }).filter(Boolean);
  }
  function unique(list) {
    var out = [];
    list.forEach(function (item) { if (item && out.indexOf(item) < 0) out.push(item); });
    return out;
  }
  function readSession(key) { try { return sessionStorage.getItem(key) || ''; } catch (_) { return ''; } }
  function writeSession(key, value) {
    try { if (value) sessionStorage.setItem(key, value); else sessionStorage.removeItem(key); } catch (_) {}
  }
  function readLocal(key, fallback) {
    try { var value = localStorage.getItem(key); return value === null ? fallback : value; } catch (_) { return fallback; }
  }
  function writeLocal(key, value) { try { localStorage.setItem(key, value); } catch (_) {} }
  function readJson(value, fallback) { try { return JSON.parse(value || 'null') || fallback; } catch (_) { return fallback; } }

  var toastTimer = null;
  function announce(message, tone) {
    var node = $('#r31-toast');
    if (!node) return;
    node.textContent = message;
    node.dataset.tone = tone || 'info';
    node.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { node.classList.remove('is-visible'); }, 4200);
  }

  /* ---------- 顶栏、频道与搜索 ---------- */
  var navLinks = $$('#r31-nav a, .r31-mobile-nav a');
  function setActiveNav(id) {
    navLinks.forEach(function (link) {
      var active = link.getAttribute('data-nav') === id;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
  }
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () { setActiveNav(link.getAttribute('data-nav')); });
  });
  try {
    var watched = ['home', 'needs', 'goal', 'connect', 'r31-library'];
    var observer = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (entry) { return entry.isIntersecting; }).sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
      if (visible[0]) setActiveNav(visible[0].target.id === 'r31-library' ? 'library' : visible[0].target.id);
    }, { rootMargin: '-20% 0px -65% 0px', threshold: [0.05, 0.25, 0.5] });
    watched.forEach(function (id) { var el = document.getElementById(id); if (el) observer.observe(el); });
  } catch (_) {}

  var searchIndex = [];
  (DATA.solutions || []).forEach(function (item) {
    searchIndex.push({ type: '解法', title: item.title, body: item.symptom || '', keywords: (item.tags || []).join(' ') + ' ' + (item.groupLabel || ''), target: '#sol-' + item.id });
  });
  (DATA.chapters || []).forEach(function (item) {
    searchIndex.push({ type: '章节', title: item.title, body: item.what || '', keywords: item.quadrantLabel || '', target: '#ch-' + item.id });
  });
  (DATA.glossary || []).forEach(function (item) {
    searchIndex.push({ type: '术语', title: item.name, body: item.plain || '', keywords: item.cat || '', target: '#term-' + item.id });
  });

  function renderSearch(query) {
    var results = $('#r31-search-results');
    var q = text(query).toLowerCase();
    if (!results) return;
    if (!q) {
      results.innerHTML = '<p class="r31-search-hint">输入问题、章节或术语。当前索引 ' + searchIndex.length + ' 条，全部来自已核准的本地内容。</p>';
      return;
    }
    var terms = q.split(/\s+/).filter(Boolean);
    var hits = searchIndex.map(function (item) {
      var hay = (item.title + ' ' + item.body + ' ' + item.keywords).toLowerCase();
      var score = 0;
      terms.forEach(function (term) {
        if (item.title.toLowerCase().indexOf(term) >= 0) score += 5;
        if (hay.indexOf(term) >= 0) score += 1;
      });
      return { item: item, score: score };
    }).filter(function (hit) { return hit.score > 0; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 24);
    if (!hits.length) {
      results.innerHTML = '<p class="r31-search-empty">没有找到“' + esc(query) + '”。可换一个更短的关键词，或关闭搜索继续使用本地内容。</p>';
      return;
    }
    results.innerHTML = hits.map(function (hit) {
      var item = hit.item;
      return '<button type="button" class="r31-result" data-target="' + esc(item.target) + '"><span class="r31-result-type">' + esc(item.type) + '</span><strong>' + esc(item.title) + '</strong><span>' + esc(item.body.slice(0, 110)) + '</span></button>';
    }).join('');
    $$('.r31-result', results).forEach(function (button) {
      button.addEventListener('click', function () { goToTarget(button.getAttribute('data-target')); closeSearch(); });
    });
  }
  function openSearch() {
    var overlay = $('#r31-search-overlay');
    if (!overlay) return;
    overlay.hidden = false;
    document.body.classList.add('r31-modal-open');
    var input = $('#r31-search-input');
    renderSearch(input ? input.value : '');
    window.setTimeout(function () { if (input) input.focus(); }, 20);
  }
  function closeSearch() {
    var overlay = $('#r31-search-overlay');
    if (!overlay) return;
    overlay.hidden = true;
    document.body.classList.remove('r31-modal-open');
    var trigger = $('#r31-search-btn');
    if (trigger) trigger.focus();
  }
  function goToTarget(selector) {
    if (!selector) return;
    var target = document.querySelector(selector);
    if (!target) { announce('没有找到对应内容。', 'warn'); return; }
    try { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) { target.scrollIntoView(); }
    if (history.replaceState) history.replaceState(null, '', selector);
    target.classList.add('r31-flash');
    window.setTimeout(function () { target.classList.remove('r31-flash'); }, 1600);
  }
  var searchBtn = $('#r31-search-btn');
  if (searchBtn) searchBtn.addEventListener('click', openSearch);
  var searchClose = $('#r31-search-close');
  if (searchClose) searchClose.addEventListener('click', closeSearch);
  var searchOverlay = $('#r31-search-overlay');
  if (searchOverlay) {
    searchOverlay.addEventListener('click', function (event) { if (event.target === searchOverlay) closeSearch(); });
    var searchInput = $('#r31-search-input');
    if (searchInput) searchInput.addEventListener('input', function () { renderSearch(searchInput.value); });
  }
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Tab') {
      var openOverlay = $('#r31-search-overlay');
      if (openOverlay && !openOverlay.hidden) {
        var focusable = $$('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])', openOverlay).filter(function (node) {
          return node.offsetParent !== null;
        });
        if (focusable.length) {
          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); return; }
          if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); return; }
        }
      }
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openSearch(); return; }
    if (event.key === 'Escape') {
      var overlay = $('#r31-search-overlay');
      if (overlay && !overlay.hidden) { closeSearch(); return; }
    }
    if (event.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement && document.activeElement.tagName) || '')) {
      event.preventDefault(); openSearch();
    }
  });

  /* ---------- 需求发现：四个选择题 + 原始诉求 → 可编辑简报 ---------- */
  var needQuestions = DATA.needQuestions || [];
  function renderNeedsQuestions() {
    var host = $('#r31-needs-questions');
    if (!host || host.children.length) return;
    host.innerHTML = needQuestions.map(function (question) {
      return '<fieldset class="r31-question" data-question="' + esc(question.id) + '"><legend><span class="r31-q-num">' + esc(question.num) + '</span><span>' + esc(question.title) + '</span><span class="r31-state" data-q-state="' + esc(question.id) + '" data-state="pending">未回答</span></legend><p class="r31-help">' + esc(question.help) + '</p><div class="r31-options">' + question.options.map(function (option) {
        return '<label class="r31-option"><input type="radio" name="r31-' + esc(question.id) + '" value="' + esc(option.value) + '"><span><strong>' + esc(option.label) + '</strong><small>' + esc(option.desc) + '</small></span></label>';
      }).join('') + '</div></fieldset>';
    }).join('');
  }
  function getNeedAnswers() {
    var answers = {};
    needQuestions.forEach(function (question) {
      var checked = $('input[name="r31-' + question.id + '"]:checked');
      answers[question.id] = checked ? checked.value : '';
    });
    return answers;
  }
  function labelFor(questionId, value) {
    var question = needQuestions.filter(function (item) { return item.id === questionId; })[0];
    var option = question && question.options.filter(function (item) { return item.value === value; })[0];
    return option ? option.label : '';
  }
  function computeNeedBrief() {
    var raw = text($('#r31-raw') ? $('#r31-raw').value : '');
    var answers = getNeedAnswers();
    var filled = Object.keys(answers).filter(function (key) { return answers[key]; });
    var unknown = filled.filter(function (key) { return answers[key] === 'unknown'; });
    var confirmed = filled.filter(function (key) { return answers[key] && answers[key] !== 'unknown'; });
    var out = [];
    out.push('需求简报（DRAFT · 待确认）');
    out.push('原始诉求：' + (raw || '尚未填写'));
    out.push('项目起点：' + (labelFor('baseline', answers.baseline) || '待回答'));
    out.push('首批用户：' + (labelFor('user', answers.user) || '待回答'));
    out.push('首要结果：' + (labelFor('outcome', answers.outcome) || '待回答'));
    out.push('硬约束：' + (labelFor('constraint', answers.constraint) || '待回答'));
    out.push('已确认：' + (confirmed.length ? confirmed.length + ' 项' : '0 项') + '；待确认：' + (unknown.length ? unknown.length + ' 项' : '0 项'));
    out.push('下一步：把本简报带入 Goal 工作台，补齐范围、验收和任务；不要把它当成实施授权。');
    return { text: out.join('\n'), raw: raw, answers: answers, confirmed: confirmed.length, unknown: unknown.length, filled: filled.length };
  }
  function renderNeed() {
    needQuestions.forEach(function (question) {
      var checked = $('input[name="r31-' + question.id + '"]:checked');
      var state = $('[data-q-state="' + question.id + '"]');
      if (!state) return;
      if (!checked) { state.textContent = '未回答'; state.dataset.state = 'pending'; }
      else if (checked.value === 'unknown') { state.textContent = '待确认'; state.dataset.state = 'unknown'; }
      else { state.textContent = '已确认'; state.dataset.state = 'done'; }
    });
    var brief = computeNeedBrief();
    var output = $('#r31-need-brief');
    if (output) output.textContent = brief.text;
    var meta = $('#r31-need-meta');
    if (meta) meta.textContent = '已确认 ' + brief.confirmed + ' 项 · 待确认 ' + brief.unknown + ' 项 · 未回答 ' + (needQuestions.length - brief.filled) + ' 项';
    writeLocal('ade_r31_needs', JSON.stringify({ raw: brief.raw, answers: brief.answers }));
    return brief;
  }
  function initNeeds() {
    renderNeedsQuestions();
    var saved = readJson(readLocal('ade_r31_needs', ''), null);
    if (saved) {
      if ($('#r31-raw')) $('#r31-raw').value = saved.raw || '';
      Object.keys(saved.answers || {}).forEach(function (key) {
        var input = $('input[name="r31-' + key + '"][value="' + saved.answers[key] + '"]');
        if (input) input.checked = true;
      });
    }
    var form = $('#r31-needs-form');
    if (form) form.addEventListener('change', renderNeed);
    if ($('#r31-raw')) $('#r31-raw').addEventListener('input', renderNeed);
    var demo = $('#r31-need-demo');
    if (demo) demo.addEventListener('click', function () {
      if ($('#r31-raw')) $('#r31-raw').value = '我们的已有项目界面步骤太多，用户不知道下一步；希望把关键路径变短，同时保留全部内容和回退能力。';
      var sample = { baseline: 'brownfield', user: 'team', outcome: 'ux', constraint: 'quality' };
      Object.keys(sample).forEach(function (key) {
        var input = $('input[name="r31-' + key + '"][value="' + sample[key] + '"]');
        if (input) input.checked = true;
      });
      renderNeed(); announce('已填入示例。它是模拟数据，不是你的真实结论。', 'info');
    });
    var copy = $('#r31-need-copy');
    if (copy) copy.addEventListener('click', function () { copyText(computeNeedBrief().text, copy); });
    var toGoal = $('#r31-need-to-goal');
    if (toGoal) toGoal.addEventListener('click', function () { applyNeedToGoal(); });
    renderNeed();
  }
  function applyNeedToGoal() {
    var brief = computeNeedBrief();
    var outcome = brief.answers.outcome;
    var objectiveMap = { clarity: '把目标、范围与验收说清，减少方向偏差', delivery: '更快交付一个可用结果，打通真实运行闭环', ux: '改善关键界面的体验、步骤与一致性', quality: '建立可重复的质量与验收证据', unknown: '' };
    var acceptanceMap = {
      clarity: ['关键目标、范围和不做事项已由用户确认'],
      delivery: ['最小切片在真实运行环境中完成一次端到端交付'],
      ux: ['关键路径的操作步骤与视觉一致性有可重复证据'],
      quality: ['关键验收项均有真实运行证据，失败项已记录']
    };
    var audienceMap = { self: '个人自用', team: '内部团队', public: '外部用户', unknown: '待确认' };
    setValue('#r31-goal-title', brief.raw || objectiveMap[outcome] || '');
    setValue('#r31-goal-objective', brief.raw || objectiveMap[outcome] || '');
    setValue('#r31-goal-audience', audienceMap[brief.answers.user] || '待确认');
    setValue('#r31-goal-baseline', brief.answers.baseline || 'unknown');
    setValue('#r31-goal-scope-in', objectiveMap[outcome] || '待补充');
    setValue('#r31-goal-scope-out', '未确认的范围不纳入；不新增依赖；不发布或合并');
    setValue('#r31-goal-constraints', labelFor('constraint', brief.answers.constraint) || '保留现有内容与回退能力');
    setValue('#r31-goal-acceptance', (acceptanceMap[outcome] || ['待补充可观察验收']).join('\n'));
    setValue('#r31-goal-tasks', ['只读核对现状与边界', '实现最小可逆切片', '在真实环境验收并记录证据'].join('\n'));
    setValue('#r31-goal-unknowns', (brief.unknown ? '用户标记为待确认的选择' : '') + '\n' + '未核实的真实基线');
    renderGoal();
    goToTarget('#goal');
    announce('已带入需求简报，请在 Goal 工作台确认和修改。', 'ok');
  }
  function setValue(selector, value) { var el = $(selector); if (el) el.value = value; }

  /* ---------- Goal 工作台：单一 R3.1 schema 的确定性 DRAFT ---------- */
  var goalFields = ['#r31-goal-title', '#r31-goal-objective', '#r31-goal-audience', '#r31-goal-baseline', '#r31-goal-scope-in', '#r31-goal-scope-out', '#r31-goal-platform', '#r31-goal-constraints', '#r31-goal-acceptance', '#r31-goal-tasks', '#r31-goal-unknowns', '#r31-goal-repo', '#r31-goal-ref', '#r31-goal-sha'];
  function readGoalInput() {
    return {
      goal: $('#r31-goal-title') ? $('#r31-goal-title').value : '',
      objective: $('#r31-goal-objective') ? $('#r31-goal-objective').value : '',
      audience: $('#r31-goal-audience') ? $('#r31-goal-audience').value : '',
      projectType: $('#r31-goal-baseline') ? $('#r31-goal-baseline').value : 'unknown',
      include: $('#r31-goal-scope-in') ? $('#r31-goal-scope-in').value : '',
      exclude: $('#r31-goal-scope-out') ? $('#r31-goal-scope-out').value : '',
      platform: $('#r31-goal-platform') ? $('#r31-goal-platform').value : '',
      constraints: $('#r31-goal-constraints') ? $('#r31-goal-constraints').value : '',
      acceptance: $('#r31-goal-acceptance') ? $('#r31-goal-acceptance').value : '',
      tasks: $('#r31-goal-tasks') ? $('#r31-goal-tasks').value : '',
      unknowns: $('#r31-goal-unknowns') ? $('#r31-goal-unknowns').value : '',
      repo: $('#r31-goal-repo') ? $('#r31-goal-repo').value : '',
      ref: $('#r31-goal-ref') ? $('#r31-goal-ref').value : '',
      sha: $('#r31-goal-sha') ? $('#r31-goal-sha').value : ''
    };
  }
  function currentGoal() {
    if (!GOAL) return null;
    return GOAL.buildGoalDraft(readGoalInput(), { contentVersion: DATA.contentVersion, referenceSHA: DATA.referenceSHA });
  }
  function renderGoal() {
    if (!GOAL) return;
    var goal = currentGoal();
    var valid = GOAL.validateDraft(goal);
    var md = GOAL.renderGoalMarkdown(goal);
    var preview = $('#r31-goal-preview');
    if (preview) preview.textContent = md;
    var json = $('#r31-goal-json');
    if (json) json.textContent = JSON.stringify(goal, null, 2);
    var validNode = $('#r31-goal-valid');
    if (validNode) {
      validNode.textContent = valid.ok ? '结构检查：通过 · DRAFT（不授予实施权限）' : '结构检查：' + valid.errors.join('；');
      validNode.dataset.state = valid.ok ? 'done' : 'error';
    }
    var input = readGoalInput();
    var states = {
      brief: input.goal ? 'done' : 'pending',
      scope: (input.include && input.acceptance && input.tasks) ? 'done' : 'pending',
      export: input.goal ? 'done' : 'pending'
    };
    var labels = { brief: '已填写', scope: '已填写', export: '可导出', pending: '待确认' };
    Object.keys(states).forEach(function (key) {
      var node = $('[data-goal-state="' + key + '"]');
      if (node) { node.dataset.state = states[key]; node.textContent = states[key] === 'pending' ? labels.pending : labels[key]; }
    });
    writeLocal('ade_r31_goal_input', JSON.stringify(readGoalInput()));
    return goal;
  }
  function initGoal() {
    var saved = readJson(readLocal('ade_r31_goal_input', ''), null);
    if (saved) {
      var mapping = { '#r31-goal-title': saved.goal, '#r31-goal-objective': saved.objective, '#r31-goal-audience': saved.audience, '#r31-goal-baseline': saved.projectType, '#r31-goal-scope-in': saved.include, '#r31-goal-scope-out': saved.exclude, '#r31-goal-platform': saved.platform, '#r31-goal-constraints': saved.constraints, '#r31-goal-acceptance': saved.acceptance, '#r31-goal-tasks': saved.tasks, '#r31-goal-unknowns': saved.unknowns, '#r31-goal-repo': saved.repo, '#r31-goal-ref': saved.ref, '#r31-goal-sha': saved.sha };
      Object.keys(mapping).forEach(function (selector) { if (mapping[selector] != null) setValue(selector, mapping[selector]); });
    }
    goalFields.forEach(function (selector) { var el = $(selector); if (el) el.addEventListener('input', renderGoal); });
    var baseline = $('#r31-goal-baseline'); if (baseline) baseline.addEventListener('change', renderGoal);
    var demo = $('#r31-goal-demo');
    if (demo) demo.addEventListener('click', function () {
      setValue('#r31-goal-title', '改善 ADE 需求发现与 Goal 生成的用户体验');
      setValue('#r31-goal-objective', '在不改变静态 GitHub Pages 与无 JavaScript 回退能力的前提下，缩短从需求到可审阅 Goal 的路径，并保留每一步的人工确认。');
      setValue('#r31-goal-audience', '第一次使用 ADE 的项目负责人');
      setValue('#r31-goal-baseline', 'brownfield');
      setValue('#r31-goal-scope-in', '首页、需求发现、Goal 工作台、连接与工具\n保留全部原有内容、路由和 ID\n统一设计变量与组件');
      setValue('#r31-goal-scope-out', '不自动合并、不部署、不创建 Release\n不安装第三方技能，不引入新框架');
      setValue('#r31-goal-platform', 'Web 浏览器（桌面与移动）');
      setValue('#r31-goal-constraints', '静态 GitHub Pages\n无 JavaScript 时原内容仍可阅读\n所有外部调用需明确授权');
      setValue('#r31-goal-acceptance', '需求发现能在四步内形成可编辑简报\nGoal 导出为 R3.1 DRAFT 且不授予实施权限\n连接失败后保留草稿并回基础模式');
      setValue('#r31-goal-tasks', '核对内容真源与生成脚本\n实现统一设计变量与组件\n完成真实 HTTP 环境下的功能与视觉验证');
      setValue('#r31-goal-unknowns', '真实浏览器覆盖率与独立复核尚未完成');
      setValue('#r31-goal-repo', 'pwl1987/ade-handbook');
      setValue('#r31-goal-ref', 'design/v5.4-r3.1');
      renderGoal(); announce('已填入示例，请按真实情况修改。', 'info');
    });
    var copy = $('#r31-goal-copy');
    if (copy) copy.addEventListener('click', function () { var goal = currentGoal(); copyText(GOAL.renderGoalMarkdown(goal), copy); });
    var downloadJson = $('#r31-goal-download-json');
    if (downloadJson) downloadJson.addEventListener('click', function () { var goal = currentGoal(); download('ade-goal-draft.json', JSON.stringify(goal, null, 2), 'application/json'); });
    var downloadMd = $('#r31-goal-download-md');
    if (downloadMd) downloadMd.addEventListener('click', function () { download('ade-goal-draft.md', GOAL.renderGoalMarkdown(currentGoal()), 'text/markdown'); });
    var ai = $('#r31-goal-ai');
    if (ai) ai.addEventListener('click', goalAiSuggestion);
    renderGoal();
  }
  function download(filename, content, type) {
    window.__ADE_R31_LAST_DOWNLOAD__ = { filename: filename, content: content, type: type };
    var blob = new Blob([content], { type: type + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    announce('已开始下载 ' + filename, 'ok');
  }
  function copyText(content, button) {
    window.__ADE_R31_LAST_COPY__ = content;
    function done() { if (button) { button.dataset.copyState = 'ok'; var previous = button.textContent; button.textContent = '已复制'; window.setTimeout(function () { button.textContent = previous; }, 1500); } announce('已复制到剪贴板。', 'ok'); }
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = content; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove(); if (ok) done(); else announce('复制失败，请手动选择文本。', 'warn');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(content).then(done).catch(fallback);
    else fallback();
  }

  /* ---------- 四种连接模式、只读授权与失败降级 ---------- */
  var state = {
    ai: readJson(readSession('ade_r31_ai_conn'), { connected: false, endpoint: '', model: '', modelCount: 0 }),
    aiKey: readSession('ade_r31_ai_key'),
    aiConsent: readSession('ade_r31_ai_consent') === '1',
    github: readJson(readSession('ade_r31_gh_conn'), { connected: false, repo: '', ref: '', sha: '', defaultBranch: '' }),
    ghToken: readSession('ade_r31_gh_token'),
    ghConsent: readSession('ade_r31_gh_consent') === '1',
    offline: !navigator.onLine
  };
  var aiPref = readJson(readLocal('ade_r31_ai_pref', ''), { endpoint: '', model: '' });
  var ghPref = readJson(readLocal('ade_r31_gh_pref', ''), { repo: '', ref: '' });
  function initConnectionInputs() {
    setValue('#r31-ai-endpoint', state.ai.endpoint || aiPref.endpoint || '');
    setValue('#r31-ai-model', state.ai.model || aiPref.model || '');
    setValue('#r31-ai-key', state.aiKey || '');
    setValue('#r31-gh-repo', state.github.repo || ghPref.repo || '');
    setValue('#r31-gh-ref', state.github.ref || ghPref.ref || '');
    setValue('#r31-gh-token', state.ghToken || '');
    var aiConsent = $('#r31-ai-consent'); if (aiConsent) aiConsent.checked = state.aiConsent;
    var ghConsent = $('#r31-gh-consent'); if (ghConsent) ghConsent.checked = state.ghConsent;
  }
  function modeInfo() {
    if (state.offline) return { id: 'basic', label: '离线 · 基础模式', detail: '离线时只使用本地内容与确定性规则；目标、选择和未知项均保留。' };
    if (state.ai.connected && state.aiConsent && state.github.connected && state.ghConsent) return { id: 'smart', label: '综合模式', detail: 'AI 建议与 GitHub 只读事实同时可用；AI 建议仍需人工确认。' };
    if (state.ai.connected && state.aiConsent) return { id: 'ai', label: 'AI 模式', detail: '模型可生成建议；基础规则与全部本地内容仍可用。' };
    if (state.github.connected && state.ghConsent) return { id: 'github', label: 'GitHub 模式', detail: '可读取已授权的 GitHub 只读事实；不调用模型。' };
    if (state.ai.connected || state.github.connected) return { id: 'basic', label: '基础模式 · 外发未授权', detail: '连接已验证，但未授予外发同意；不会发送材料。' };
    return { id: 'basic', label: '基础模式', detail: '无需网络与账号：本地规则、五频道内容与 Goal 导出均可使用。' };
  }
  function renderMode() {
    var info = modeInfo();
    app.dataset.mode = info.id;
    var label = $('#r31-mode-label'); if (label) label.textContent = info.label;
    var heading = $('#r31-mode-heading'); if (heading) heading.textContent = info.label;
    var detail = $('#r31-mode-detail'); if (detail) detail.textContent = info.detail;
    var banner = $('#r31-offline');
    if (banner) banner.hidden = !state.offline;
    setModeCard('basic', '始终可用 · 本地规则');
    setModeCard('ai', state.ai.connected ? (state.aiConsent ? '已验证 · 已授权外发' : '已验证 · 未授权外发') : '未连接');
    setModeCard('github', state.github.connected ? (state.ghConsent ? '已验证 · 只读' : '已验证 · 未授权只读') : '未连接');
    setModeCard('smart', state.ai.connected && state.aiConsent && state.github.connected && state.ghConsent ? '可用' : '需 AI + GitHub');
    var aiStatus = $('#r31-ai-status');
    if (aiStatus) aiStatus.textContent = state.ai.connected ? ('已验证 · ' + (state.ai.model || '模型') + ' · ' + (state.ai.modelCount || 0) + ' 个模型') : (state.aiKey ? '未验证（密钥仅在本次会话）' : '未连接');
    var ghStatus = $('#r31-gh-status');
    if (ghStatus) ghStatus.textContent = state.github.connected ? ('已验证 · ' + state.github.repo + ' @ ' + (state.github.sha ? state.github.sha.slice(0, 12) : (state.github.ref || 'default')) + ' · 只读') : '未连接';
    var toGoal = $('#r31-gh-to-goal'); if (toGoal) toGoal.disabled = !state.github.connected;
    var aiRun = $('#r31-ai-run'); if (aiRun) aiRun.disabled = !state.ai.connected || !state.aiConsent;
    var goalAi = $('#r31-goal-ai'); if (goalAi) goalAi.disabled = !state.ai.connected || !state.aiConsent;
  }
  function setModeCard(id, textValue) {
    var node = document.querySelector('[data-mode-card="' + id + '"] .r31-mode-state');
    if (node) node.textContent = textValue;
  }
  function statusError(selector, message) { var node = $(selector); if (node) { node.textContent = message; node.dataset.tone = 'error'; } }
  function statusOk(selector, message) { var node = $(selector); if (node) { node.textContent = message; node.dataset.tone = 'ok'; } }

  function normalizeEndpoint(value) {
    var endpoint = text(value).replace(/\/+$/, '');
    if (!/^https:\/\//i.test(endpoint) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(endpoint)) throw new Error('端点必须为 https，或本机的 http://localhost / http://127.0.0.1');
    return endpoint;
  }
  function timeoutFetch(url, options, ms) {
    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, ms || 10000);
    var opts = Object.assign({}, options || {}, { signal: controller.signal });
    return fetch(url, opts).then(function (response) { window.clearTimeout(timer); return response; }, function (error) {
      window.clearTimeout(timer);
      if (error && error.name === 'AbortError') throw new Error('TIMEOUT：请求超过 ' + Math.round((ms || 10000) / 1000) + ' 秒');
      throw new Error('NETWORK_ERROR：' + (error && error.message ? error.message : '网络不可用'));
    });
  }
  function connectAi() {
    var button = $('#r31-ai-connect');
    try {
      var endpoint = normalizeEndpoint($('#r31-ai-endpoint').value);
      var model = text($('#r31-ai-model').value);
      if (!model) throw new Error('请填写模型名。');
      var key = text($('#r31-ai-key').value);
      var headers = { 'Accept': 'application/json' };
      if (key) headers.Authorization = 'Bearer ' + key;
      if (button) { button.disabled = true; button.textContent = '验证中…'; }
      statusOk('#r31-ai-status', '验证中…');
      timeoutFetch(endpoint + '/models', { method: 'GET', headers: headers }, 10000).then(function (response) {
        if (!response.ok) return response.text().then(function (body) { throw new Error('HTTP ' + response.status + '：' + body.slice(0, 120)); });
        return response.json();
      }).then(function (body) {
        var models = Array.isArray(body.data) ? body.data : [];
        state.ai = { connected: true, endpoint: endpoint, model: model, modelCount: models.length, models: models.map(function (item) { return item.id; }).slice(0, 8) };
        state.aiKey = key;
        writeSession('ade_r31_ai_conn', JSON.stringify(state.ai));
        writeSession('ade_r31_ai_key', key);
        writeLocal('ade_r31_ai_pref', JSON.stringify({ endpoint: endpoint, model: model }));
        var consent = $('#r31-ai-consent');
        state.aiConsent = !!(consent && consent.checked);
        writeSession('ade_r31_ai_consent', state.aiConsent ? '1' : '');
        renderMode(); statusOk('#r31-ai-status', '已验证 · ' + model + ' · ' + models.length + ' 个模型 · 密钥只在本次会话保存');
        announce('AI 连接已验证。未勾选外发同意时不会发送你的材料。', 'ok');
      }).catch(function (error) {
        state.ai.connected = false;
        state.aiKey = '';
        state.aiConsent = false;
        writeSession('ade_r31_ai_conn', JSON.stringify(state.ai));
        writeSession('ade_r31_ai_key', '');
        writeSession('ade_r31_ai_consent', '');
        var keyInput = $('#r31-ai-key'); if (keyInput) keyInput.value = '';
        var consentInput = $('#r31-ai-consent'); if (consentInput) consentInput.checked = false;
        renderMode(); statusError('#r31-ai-status', '连接失败：' + error.message + '。已回到基础模式，并清除本次会话的 AI 密钥与外发同意；Goal 草稿保留。');
        announce('AI 连接失败，已降级到基础模式并清除本次会话的 AI 密钥与外发同意。', 'warn');
      }).finally(function () { if (button) { button.disabled = false; button.textContent = '验证连接（只读）'; } });
    } catch (error) {
      statusError('#r31-ai-status', error.message); announce(error.message, 'warn');
    }
  }
  function callAi(messages, ms) {
    if (!state.ai.connected) return Promise.reject(new Error('AI 未连接：已回到基础模式。'));
    if (!state.aiConsent) return Promise.reject(new Error('尚未勾选外发同意：不会发送材料。'));
    var headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    if (state.aiKey) headers.Authorization = 'Bearer ' + state.aiKey;
    return timeoutFetch(state.ai.endpoint + '/chat/completions', { method: 'POST', headers: headers, body: JSON.stringify({ model: state.ai.model, messages: messages, temperature: 0.2 }) }, ms || 20000).then(function (response) {
      if (!response.ok) return response.text().then(function (body) { throw new Error('HTTP ' + response.status + '：' + body.slice(0, 160)); });
      return response.json();
    }).then(function (body) {
      var content = body && body.choices && body.choices[0] && body.choices[0].message && body.choices[0].message.content;
      if (typeof content !== 'string' || !content.trim()) throw new Error('INVALID_RESPONSE：响应中没有可用的 choices[0].message.content');
      return content.trim();
    }).catch(function (error) {
      if (/HTTP 401|HTTP 403/.test(error.message)) {
        state.ai.connected = false; state.aiKey = ''; state.aiConsent = false;
        writeSession('ade_r31_ai_conn', JSON.stringify(state.ai)); writeSession('ade_r31_ai_key', ''); writeSession('ade_r31_ai_consent', '');
        var keyInput = $('#r31-ai-key'); if (keyInput) keyInput.value = '';
        var consentInput = $('#r31-ai-consent'); if (consentInput) consentInput.checked = false;
        renderMode(); throw new Error('权限被拒绝或已撤销：已断开 AI 并清除本次会话的密钥与外发同意。');
      }
      if (/TIMEOUT|NETWORK_ERROR|HTTP 429|HTTP 5\d\d/.test(error.message)) throw new Error(error.message + '。连接状态保留或回到基础模式，草稿未清空。');
      throw error;
    });
  }
  function runAiTest() {
    var output = $('#r31-ai-output');
    if (output) { output.textContent = '请求中…'; output.dataset.tone = 'pending'; }
    callAi([{ role: 'system', content: '你是 ADE 的连接测试。只回复 OK。' }, { role: 'user', content: '连接测试' }], 15000).then(function (content) {
      if (output) { output.textContent = 'AI 响应（真实调用）：' + content.slice(0, 500); output.dataset.tone = 'ok'; }
      announce('最小测试请求成功；响应仅为测试，不是产品事实。', 'ok');
    }).catch(function (error) {
      if (output) { output.textContent = 'AI 调用失败：' + error.message + ' 基础模式仍可用。'; output.dataset.tone = 'error'; }
      announce('AI 调用失败，已保留草稿并降级。', 'warn');
    });
  }
  function goalAiSuggestion() {
    var output = $('#r31-goal-ai-output');
    if (output) { output.textContent = 'AI 建议生成中…'; output.dataset.tone = 'pending'; }
    var goal = currentGoal();
    var input = readGoalInput();
    var prompt = '请用中文给出最多 3 条可观察的验收标准或风险提醒，帮助我完善下面的研发 Goal 草案。只给建议，不要声称已修改或已通过验收，不要授予实施权限。\n目标：' + (input.goal || '（未填写）') + '\n范围：' + (input.include || '（未填写）') + '\n验收：' + (input.acceptance || '（未填写）') + '\n未知：' + (input.unknowns || '（未填写）');
    callAi([{ role: 'system', content: '你是谨慎的产品与质量顾问。输出建议，不执行任何操作。' }, { role: 'user', content: prompt }], 20000).then(function (content) {
      if (output) { output.textContent = 'AI 建议（未采纳，需人工确认，不会自动写入）：\n' + content.slice(0, 1600); output.dataset.tone = 'ok'; }
      announce('已收到 AI 建议；它尚未被采纳。', 'ok');
    }).catch(function (error) {
      if (output) { output.textContent = 'AI 建议失败：' + error.message + ' Goal 草案保留。'; output.dataset.tone = 'error'; }
      announce('AI 建议失败，Goal 草案未受影响。', 'warn');
    });
  }
  function connectGitHub() {
    var button = $('#r31-gh-connect');
    try {
      var repo = text($('#r31-gh-repo').value);
      var ref = text($('#r31-gh-ref').value);
      if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw new Error('仓库格式应为 owner/repo。');
      var consent = $('#r31-gh-consent');
      if (!consent || !consent.checked) throw new Error('请先勾选只读授权：仅以 GET 读取该仓库信息。');
      var token = text($('#r31-gh-token').value);
      var headers = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
      if (token) headers.Authorization = 'Bearer ' + token;
      if (button) { button.disabled = true; button.textContent = '读取中…'; }
      statusOk('#r31-gh-status', '读取中…');
      var repoUrl = 'https://api.github.com/repos/' + repo.split('/').map(encodeURIComponent).join('/');
      timeoutFetch(repoUrl, { method: 'GET', headers: headers }, 12000).then(function (response) {
        if (!response.ok) return response.text().then(function (body) { throw new Error('HTTP ' + response.status + '：' + body.slice(0, 120)); });
        return response.json();
      }).then(function (repoInfo) {
        var branch = ref || repoInfo.default_branch || 'main';
        return timeoutFetch(repoUrl + '/commits/' + encodeURIComponent(branch), { method: 'GET', headers: headers }, 12000).then(function (response) {
          if (!response.ok) return response.text().then(function (body) { throw new Error('HTTP ' + response.status + '：' + body.slice(0, 120)); });
          return response.json();
        }).then(function (commit) {
          state.github = { connected: true, repo: repo, ref: branch, sha: commit.sha || '', defaultBranch: repoInfo.default_branch || '', private: !!repoInfo.private, permissions: repoInfo.permissions || null };
          state.ghToken = token; state.ghConsent = true;
          writeSession('ade_r31_gh_conn', JSON.stringify(state.github)); writeSession('ade_r31_gh_token', token); writeSession('ade_r31_gh_consent', '1');
          writeLocal('ade_r31_gh_pref', JSON.stringify({ repo: repo, ref: branch }));
          renderMode(); statusOk('#r31-gh-status', '已验证 · ' + repo + ' @ ' + branch + ' · ' + (commit.sha || '').slice(0, 12) + ' · 仅 GET 只读');
          announce('GitHub 只读连接已验证，可把固定 SHA 带入 Goal 基线。', 'ok');
        });
      }).catch(function (error) {
        state.github.connected = false; writeSession('ade_r31_gh_conn', JSON.stringify(state.github));
        renderMode(); statusError('#r31-gh-status', '读取失败：' + error.message + '。已回到基础模式，不猜测仓库事实。');
        announce('GitHub 读取失败，已降级到基础模式。', 'warn');
      }).finally(function () { if (button) { button.disabled = false; button.textContent = '验证只读连接'; } });
    } catch (error) {
      statusError('#r31-gh-status', error.message); announce(error.message, 'warn');
    }
  }
  function revokeAi() {
    state.ai = { connected: false, endpoint: '', model: '', modelCount: 0 }; state.aiKey = ''; state.aiConsent = false;
    writeSession('ade_r31_ai_conn', ''); writeSession('ade_r31_ai_key', ''); writeSession('ade_r31_ai_consent', '');
    setValue('#r31-ai-key', ''); var consent = $('#r31-ai-consent'); if (consent) consent.checked = false;
    renderMode(); statusOk('#r31-ai-status', '已撤销 AI 连接与本次会话密钥；已回到基础模式。'); announce('AI 连接已撤销。', 'ok');
  }
  function revokeGh() {
    state.github = { connected: false, repo: '', ref: '', sha: '', defaultBranch: '' }; state.ghToken = ''; state.ghConsent = false;
    writeSession('ade_r31_gh_conn', ''); writeSession('ade_r31_gh_token', ''); writeSession('ade_r31_gh_consent', '');
    setValue('#r31-gh-token', ''); var consent = $('#r31-gh-consent'); if (consent) consent.checked = false;
    renderMode(); statusOk('#r31-gh-status', '已撤销 GitHub 只读授权与本次会话令牌；已回到基础模式。'); announce('GitHub 授权已撤销。', 'ok');
  }
  function initConnection() {
    initConnectionInputs();
    var aiConnect = $('#r31-ai-connect'); if (aiConnect) aiConnect.addEventListener('click', connectAi);
    var aiRun = $('#r31-ai-run'); if (aiRun) aiRun.addEventListener('click', runAiTest);
    var aiRevoke = $('#r31-ai-revoke'); if (aiRevoke) aiRevoke.addEventListener('click', revokeAi);
    var ghConnect = $('#r31-gh-connect'); if (ghConnect) ghConnect.addEventListener('click', connectGitHub);
    var ghRevoke = $('#r31-gh-revoke'); if (ghRevoke) ghRevoke.addEventListener('click', revokeGh);
    var ghToGoal = $('#r31-gh-to-goal'); if (ghToGoal) ghToGoal.addEventListener('click', function () {
      if (!state.github.connected) return;
      setValue('#r31-goal-repo', state.github.repo); setValue('#r31-goal-ref', state.github.ref); setValue('#r31-goal-sha', state.github.sha);
      renderGoal(); goToTarget('#goal'); announce('已把已核验的 GitHub 基线 SHA 带入 Goal；事实来自真实 API 响应。', 'ok');
    });
    var aiConsent = $('#r31-ai-consent'); if (aiConsent) aiConsent.addEventListener('change', function () { state.aiConsent = aiConsent.checked; writeSession('ade_r31_ai_consent', state.aiConsent ? '1' : ''); renderMode(); });
    var ghConsent = $('#r31-gh-consent'); if (ghConsent) ghConsent.addEventListener('change', function () { state.ghConsent = ghConsent.checked; writeSession('ade_r31_gh_consent', state.ghConsent ? '1' : ''); renderMode(); });
    window.addEventListener('offline', function () { state.offline = true; renderMode(); announce('已离线：只使用本地内容与基础模式。', 'warn'); });
    window.addEventListener('online', function () { state.offline = false; renderMode(); announce('网络已恢复：按当前已授权连接恢复模式。', 'ok'); });
    renderMode();
  }

  /* ---------- 阅读字号 ---------- */
  var r31FontSizes = ['normal', 'large', 'extra'];
  var r31FontLabels = { normal: '标准', large: '大号', extra: '特大' };
  function applyR31Font(size) {
    if (r31FontSizes.indexOf(size) < 0) size = 'normal';
    document.documentElement.dataset.readingSize = size;
    var button = $('#r31-font-btn');
    if (button) button.textContent = '字号：' + r31FontLabels[size];
    writeLocal('ade_reading_size', size);
  }
  var r31FontBtn = $('#r31-font-btn');
  applyR31Font(readLocal('ade_reading_size', 'normal'));
  if (r31FontBtn) r31FontBtn.addEventListener('click', function () {
    var current = document.documentElement.dataset.readingSize || 'normal';
    applyR31Font(r31FontSizes[(r31FontSizes.indexOf(current) + 1) % r31FontSizes.length]);
  });

  /* ---------- 初始化 ---------- */
  try { initNeeds(); } catch (error) { announce('需求发现初始化失败：' + error.message, 'warn'); }
  try { initGoal(); } catch (error) { announce('Goal 工作台初始化失败：' + error.message, 'warn'); }
  try { initConnection(); } catch (error) { announce('连接面板初始化失败：' + error.message, 'warn'); }
  renderSearch('');

  /* ---------- R3.1 原型 hash 路由的兼容别名（旧 #sec-* 锚点保持原样） ---------- */
  var r31RouteAliases = {
    library: 'r31-library',
    diagnose: 'sec-next',
    feedback: 'sec-verify',
    flow: 'sec-goalflow',
    ui: 'sec-ui',
    maint: 'sec-maint',
    test: 'sec-qa',
    environment: 'sec-setup',
    database: 'sec-encyclopedia',
    tools: 'sec-toolkit',
    atlas: 'sec-atlas',
    thinking: 'sec-atlas',
    favorites: 'r31-library'
  };
  function scrollToR31Target(id) {
    var target = document.getElementById(id);
    if (!target) return false;
    try { target.scrollIntoView({ behavior: 'auto', block: 'start' }); } catch (_) { target.scrollIntoView(); }
    return true;
  }
  function resolveR31Hash() {
    var raw = String(location.hash || '').replace(/^#/, '');
    if (!raw) return;
    var parts = raw.split('?');
    var route = parts[0];
    var query = new URLSearchParams(parts[1] || '');
    if (route === 'command') {
      var id = query.get('id');
      if (id && scrollToR31Target('sol-' + id)) return;
      announce('没有找到这条解法；可打开搜索继续查找。', 'warn');
      return;
    }
    if (route === 'commands') {
      var button = $('#r31-search-btn');
      if (button) button.click();
      return;
    }
    if (route === 'library') {
      var tab = query.get('tab');
      var chapter = query.get('chapter');
      var term = query.get('term');
      if (tab === 'chapters' && chapter && scrollToR31Target('ch-' + chapter)) return;
      if (tab === 'glossary' && term && scrollToR31Target('term-' + term)) return;
    }
    if (r31RouteAliases[route]) scrollToR31Target(r31RouteAliases[route]);
  }
  window.addEventListener('hashchange', resolveR31Hash);
  resolveR31Hash();
})();
