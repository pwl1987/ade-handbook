/*
 * ADE Phase-A prototype core.
 * Deterministic, local-only, dependency-free. Shared by the three contrasting
 * concepts so need discovery, the Goal draft schema, validation and export have
 * one observable contract. No network request, model call, or live credential.
 */
(function (global) {
  'use strict';

  const STORAGE_PREFIX = 'ade.phase-a.v1.';
  const GOAL_SCHEMA = 'urn:ade-handbook:schema:goal-draft:0.1.0';
  const SCHEMA_VERSION = '0.1.0';

  const CHANNELS = [
    { id: 'home', label: '我的研发导航', hint: '先决定下一步', routes: ['home', 'diagnose', 'needs', 'feedback'] },
    { id: 'flow', label: '完整研发流程', hint: '从目标到验收', routes: ['flow', 'goal', 'ui', 'maint', 'test'] },
    { id: 'commands', label: '问题与指令库', hint: '95 条可复制指令', routes: ['commands', 'command', 'favorites'] },
    { id: 'environment', label: '环境与工具中心', hint: '连接与本地能力', routes: ['environment', 'database', 'tools'] },
    { id: 'library', label: '知识百科', hint: '46 章 · 58 词', routes: ['library', 'thinking', 'atlas'] },
  ];

  const ROUTES = {
    home: { channel: 'home', title: '我的研发导航' },
    diagnose: { channel: 'home', title: '项目诊断' },
    needs: { channel: 'home', title: '需求发现' },
    feedback: { channel: 'home', title: '读懂 Agent 反馈' },
    flow: { channel: 'flow', title: '完整研发流程' },
    goal: { channel: 'flow', title: 'Goal 工作台' },
    ui: { channel: 'flow', title: 'UI / UX 设计与验收' },
    maint: { channel: 'flow', title: '整理与重构' },
    test: { channel: 'flow', title: '测试与发布' },
    commands: { channel: 'commands', title: '问题与指令库' },
    command: { channel: 'commands', title: '指令详情' },
    favorites: { channel: 'commands', title: '收藏与最近使用' },
    environment: { channel: 'environment', title: '环境与工具中心' },
    database: { channel: 'environment', title: '数据库配置助手' },
    tools: { channel: 'environment', title: 'Skill 与宿主' },
    library: { channel: 'library', title: '知识百科' },
    thinking: { channel: 'library', title: '思维工具箱' },
    atlas: { channel: 'library', title: '工程实践图谱' },
  };

  const SCENARIOS = [
    { id: 'start', ref: 'plan-08', title: '不知道下一步做什么', desc: '先对齐项目现状与真实目标，再推荐一个可执行的下一步。', cta: '做项目诊断', route: 'diagnose' },
    { id: 'needs', ref: 'plan-09', title: '需求还说不清', desc: '从问题、使用者和场景反推需求，允许回答“不知道”。', cta: '开始需求发现', route: 'needs' },
    { id: 'feature', ref: 'plan-10', title: '想验证一个功能想法', desc: '用功能地图与用户旅程判断该做什么、先不做什么。', cta: '梳理功能取舍', route: 'needs' },
    { id: 'goal', ref: 'plan-06', title: '要生成可执行的 Goal', desc: '把已确认的目标变成边界清楚、带验收项的研发草案。', cta: '打开 Goal 工作台', route: 'goal' },
    { id: 'ui', ref: 'ui-06', title: '要设计或评估 UI', desc: '先确定页面职责，再用候选、人工审定和真实运行证据推进。', cta: '进入设计路径', route: 'ui' },
    { id: 'feedback', ref: 'agent-09', title: 'Agent 做完了，看不懂', desc: '把报告、测试与运行证据翻译成普通话，并核对可信度。', cta: '读懂反馈', route: 'feedback' },
    { id: 'test', ref: 'qa-02', title: '不确定功能真的能用', desc: '用真实浏览器、键盘和完整用户旅程验证，不只看接口 200。', cta: '查看验证路径', route: 'test' },
  ];

  const NEED_QUESTIONS = [
    {
      id: 'baseline',
      title: '项目从哪里开始？',
      help: '决定先只读诊断，还是可以直接进入规格。',
      options: [
        { value: 'greenfield', label: '全新项目', desc: '从想法或空仓库开始' },
        { value: 'brownfield', label: '已有项目', desc: '在真实代码与用户上增量改变' },
        { value: 'migration', label: '旧系统迁移', desc: '保留关键行为，渐进替换' },
        { value: 'unknown', label: '不确定，请推荐', desc: '先只读诊断，不先写文件' },
      ],
    },
    {
      id: 'user',
      title: '谁最先使用它？',
      help: '只影响范围与验收语言，不替你认定用户。',
      options: [
        { value: 'self', label: '个人自用', desc: '首先服务你自己的高频任务' },
        { value: 'team', label: '内部团队', desc: '同事之间协作使用' },
        { value: 'public', label: '外部用户', desc: '面向客户或公众发布' },
        { value: 'unknown', label: '还不确定', desc: '先访谈，不把猜测当事实' },
      ],
    },
    {
      id: 'outcome',
      title: '最想先改善哪一件事？',
      help: '一次只选一个首要结果，避免把愿望清单当目标。',
      options: [
        { value: 'clarity', label: '把目标与需求说清', desc: '减少方向偏差与反复返工' },
        { value: 'delivery', label: '更快交付可用结果', desc: '用小切片打通真实运行回路' },
        { value: 'ux', label: '改善关键界面体验', desc: '降低操作步骤、提升一致性与可理解性' },
        { value: 'quality', label: '补齐质量与验收证据', desc: '关键路径可重复验证，不虚报通过' },
        { value: 'unknown', label: '不确定，请推荐', desc: '先做诊断，再决定优先项' },
      ],
    },
    {
      id: 'constraint',
      title: '这次最不能牺牲什么？',
      help: '只选一条硬约束；其他偏好留到后面再权衡。',
      options: [
        { value: 'speed', label: '尽快验证', desc: '先做最小可逆切片，不提前搭大框架' },
        { value: 'quality', label: '证据与质量', desc: '每个结论都要有可核对的验证' },
        { value: 'stability', label: '稳定与兼容', desc: '不破坏现有行为，不扩大权限与范围' },
        { value: 'unknown', label: '还不确定', desc: '先保留选择，不编造约束' },
      ],
    },
  ];

  const LABELS = {
    baseline: { greenfield: '全新项目（绿地）', brownfield: '已有项目（棕地）', migration: '旧系统迁移', unknown: '待确认，需先只读诊断' },
    user: { self: '个人自用', team: '内部团队', public: '外部用户', unknown: '待确认' },
    outcome: { clarity: '把目标与需求说清', delivery: '更快交付可用结果', ux: '改善关键界面体验', quality: '补齐质量与验收证据', unknown: '待确认' },
    constraint: { speed: '尽快验证，最小可逆切片', quality: '证据与质量优先', stability: '稳定、兼容、不扩大范围', unknown: '待确认' },
  };

  const FOCUS_TITLE = {
    clarity: '澄清需求并形成可验收的最小目标',
    delivery: '缩短交付回路并减少返工',
    ux: '改善关键界面的体验与一致性',
    quality: '建立可重复的质量与回归证据',
    unknown: '待命名目标',
  };

  function asText(value) {
    return value == null ? '' : String(value).replace(/\r\n/g, '\n').trim();
  }

  function oneLine(value) {
    return asText(value).replace(/\s+/g, ' ');
  }

  function lines(value) {
    if (Array.isArray(value)) return value.map((item) => oneLine(item)).filter(Boolean);
    return asText(value).split('\n').map((line) => line.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean);
  }

  function has(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function normalizeAnswers(answers) {
    const source = answers && typeof answers === 'object' ? answers : {};
    const out = {};
    const confirmedFields = [];
    const unknownFields = [];
    const missingFields = [];
    for (const q of NEED_QUESTIONS) {
      const allowed = q.options.map((o) => o.value);
      const value = allowed.includes(source[q.id]) ? source[q.id] : '';
      if (!value) {
        missingFields.push(q.id);
        out[q.id] = '';
      } else {
        out[q.id] = value;
        if (value === 'unknown') unknownFields.push(q.id);
        else confirmedFields.push(q.id);
      }
    }
    return { answers: out, confirmedFields, unknownFields, missingFields };
  }

  function computeNeedBrief(answers, rawGoal) {
    const normalized = normalizeAnswers(answers);
    const a = normalized.answers;
    const goal = oneLine(rawGoal);
    const baseline = a.baseline || 'unknown';
    const user = a.user || 'unknown';
    const outcome = a.outcome || 'unknown';
    const constraint = a.constraint || 'unknown';
    const unknowns = [];
    const assumptions = [];
    let title = goal ? goal.split(/[。.!！?？\n]/)[0].slice(0, 30) : FOCUS_TITLE[outcome];
    if (!title) title = '待命名目标';
    if (!goal) unknowns.push('原始目标未填写；当前标题是基于选择生成的暂定名，需用户确认。');
    if (!normalized.confirmedFields.includes('baseline')) unknowns.push('项目基线未确认：先只读检查仓库，不先写文件。');
    if (!normalized.confirmedFields.includes('user')) unknowns.push('主要使用者未确认：先访谈，不把猜测当事实。');
    if (!normalized.confirmedFields.includes('outcome')) unknowns.push('首要改善目标未确认：先诊断，不直接排期。');
    if (!normalized.confirmedFields.includes('constraint')) {
      unknowns.push('取舍约束未确认：保留选择，不编造硬约束。');
      assumptions.push('建议：先验证最小可逆切片；需用户确认后才成为约束。');
    }
    if (baseline === 'unknown') assumptions.push('建议：先只读诊断绿地/棕地/迁移与真实仓库状态。');
    if (outcome === 'unknown') assumptions.push('建议：先用需求发现确认一个首要改善项。');

    const constraints = [];
    if (constraint === 'speed') constraints.push('先验证最小可逆切片，不提前搭大框架');
    if (constraint === 'quality') constraints.push('质量优先：每个结论必须有可核对的验证证据');
    if (constraint === 'stability') constraints.push('保持现有行为兼容；不删除历史、不扩大授权范围');

    const users = user === 'self' ? ['个人自用'] : user === 'team' ? ['内部团队'] : user === 'public' ? ['外部用户'] : [];
    const scopeIn = outcome === 'clarity' ? ['确认目标用户与核心问题', '形成已确认/待确认/推断分开的需求简报']
      : outcome === 'delivery' ? ['确定最小可交付切片与验收方式', '打通实现到真实运行验证的回路']
        : outcome === 'ux' ? ['确认关键用户旅程与页面职责', '完成候选人工审定并验证已审定设计与真实产品的一致性']
          : outcome === 'quality' ? ['列出关键用户路径与失败路径', '建立可重复的自动化与人工验证证据']
            : [];

    let nextAction = '核对简报并生成 Goal 草案';
    let nextRoute = 'goal';
    if (!normalized.confirmedFields.includes('baseline')) { nextAction = '先做只读项目诊断'; nextRoute = 'diagnose'; }
    else if (!normalized.confirmedFields.includes('outcome')) { nextAction = '先用需求发现确认首要目标'; nextRoute = 'needs'; }
    else if (!normalized.confirmedFields.includes('user')) { nextAction = '先确认主要使用者与场景'; nextRoute = 'needs'; }
    else if (!normalized.confirmedFields.includes('constraint')) { nextAction = '先确认最不能牺牲的约束'; nextRoute = 'needs'; }

    const confirmedCount = normalized.confirmedFields.length;
    return {
      schemaVersion: SCHEMA_VERSION,
      rawGoal: goal,
      answers: a,
      labels: {
        baseline: LABELS.baseline[baseline],
        user: LABELS.user[user],
        outcome: LABELS.outcome[outcome],
        constraint: LABELS.constraint[constraint],
      },
      confirmedFields: normalized.confirmedFields,
      unknownFields: normalized.unknownFields,
      missingFields: normalized.missingFields,
      confirmedCount,
      totalFields: NEED_QUESTIONS.length,
      maturity: confirmedCount === NEED_QUESTIONS.length ? 'confirmed' : confirmedCount > 0 ? 'partial' : 'empty',
      title,
      baseline,
      users,
      outcome,
      constraint,
      focus: outcome,
      scopeIn,
      constraints,
      unknowns,
      assumptions,
      nextAction,
      nextRoute,
    };
  }

  function briefMarkdown(brief) {
    const b = brief || computeNeedBrief({}, '');
    const row = (qid) => {
      const q = NEED_QUESTIONS.find((item) => item.id === qid);
      const value = b.answers[qid];
      const label = value && value !== 'unknown' ? LABELS[qid][value] : value === 'unknown' ? '明确选择：待确认/请推荐' : '尚未回答';
      return `- ${q.title} **${label}**`;
    };
    return [
      '# 需求简报（本地确定性草图）',
      '',
      `> 状态：${b.maturity === 'confirmed' ? '四项已确认（仍待用户核对）' : b.maturity === 'partial' ? '部分确认' : '尚未确认'} · 已确认 ${b.confirmedCount}/${b.totalFields} · 未调用 AI、未外发数据`,
      '',
      `**原始目标：** ${b.rawGoal || '（未填写）'}`,
      '',
      '## 逐项选择',
      row('baseline'), row('user'), row('outcome'), row('constraint'),
      '',
      '## 已确认（来自你的选择）',
      b.confirmedFields.length ? b.confirmedFields.map((id) => `- ${NEED_QUESTIONS.find((q) => q.id === id).title} ${LABELS[id][b.answers[id]]}`).join('\n') : '- 暂无',
      '',
      '## 待确认（不当作事实）',
      ...(b.unknowns.length ? b.unknowns.map((x) => `- ${x}`) : ['- 当前无待确认项；真实项目事实仍需独立核验']),
      '',
      '## 建议（非已确认事实）',
      ...(b.assumptions.length ? b.assumptions.map((x) => `- ${x}`) : ['- 先核对简报，再生成 Goal 草案']),
      '',
      `**建议下一步：** ${b.nextAction}`,
      '',
    ].join('\n');
  }

  function stableStringify(value) {
    if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
    if (value && typeof value === 'object') {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value);
  }

  function fnv1a(text) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, '0');
  }

  function derivedScopeIn(outcome) {
    return outcome === 'clarity' ? ['确认目标用户与核心问题', '形成已确认/待确认/推断分开的需求简报']
      : outcome === 'delivery' ? ['确定最小可交付切片与验收方式', '打通实现到真实运行验证的回路']
        : outcome === 'ux' ? ['确认关键用户旅程与页面职责', '完成候选人工审定并验证已审定设计与真实产品的一致性']
          : outcome === 'quality' ? ['列出关键用户路径与失败路径', '建立可重复的自动化与人工验证证据']
            : [];
  }

  function derivedAcceptance(outcome) {
    if (outcome === 'clarity') return ['目标用户能用普通话复述问题，并获用户确认', '需求简报逐项标记已确认、待确认、推断'];
    if (outcome === 'delivery') return ['至少一个最小切片在真实运行环境可操作', '对应自动化或人工验证记录可复现'];
    if (outcome === 'ux') return ['关键用户旅程完成人工设计审定', '已审定原型与真实构建在同一浏览器、视口、字体、主题与数据下无未批准差异'];
    if (outcome === 'quality') return ['关键路径与失败路径有可重复验证记录', '未验证项明确标记 NOT_RUN 或 BLOCKED，不虚报通过'];
    return ['待确认：先明确一个可验收的最小结果'];
  }

  function derivedTasks(baseline, outcome) {
    const tasks = [];
    const add = (title, doneWhen) => tasks.push({ id: `T${tasks.length + 1}`, title, doneWhen });
    if (baseline === 'unknown') add('只读诊断项目基线（待确认）', '确认绿地/棕地/迁移类型及真实仓库状态，不先写文件');
    else if (baseline === 'greenfield') add('确认目标、最小范围与成功标准', '目标、使用者、非目标与验收项获用户确认');
    else if (baseline === 'brownfield') add('只读核验现状与改动影响范围', '记录真实 HEAD、目录、测试现状与受影响模块，区分事实与推断');
    else if (baseline === 'migration') add('盘点旧系统关键行为与兼容边界', '列出必须保留的行为、数据边界与不可逆步骤');
    if (outcome === 'clarity') add('形成可验收的需求简报', '已确认与待确认分开列出并获用户审定');
    if (outcome === 'delivery') add('交付最小垂直切片并在真实运行中验证', '切片可操作，验收记录可复现');
    if (outcome === 'ux') add('产出候选方案并完成人工审定', '用户明确选择、拒绝或组合方案；记录批准与未批准项');
    if (outcome === 'quality') add('建立可重复验证与失败路径清单', '关键路径、权限撤销、离线降级与恢复均有证据或 NOT_RUN 标记');
    if (!tasks.length) add('明确一个可验收的最小目标', '用户确认目标、范围与验收项');
    for (let i = 1; i < tasks.length; i++) tasks[i].dependsOn = [tasks[i - 1].id];
    return tasks;
  }

  function derivedVerification(outcome) {
    const automated = outcome === 'quality' ? ['可重复的自动化测试或脚本', '真实浏览器验证记录']
      : outcome === 'ux' ? ['真实浏览器桌面/移动端截图与差异记录', '确定性输出重复生成比对']
        : ['结构校验与确定性输出重复生成比对'];
    const manual = ['用户确认目标、范围与验收项', outcome === 'ux' ? '人工设计审定：明确批准、拒绝或组合' : '按验收项走查真实结果并保留证据'];
    return { automated, manual, notRun: [] };
  }

  function buildGoal(input) {
    const raw = input && typeof input === 'object' ? input : {};
    const brief = computeNeedBrief(raw.answers, raw.rawGoal);
    const title = oneLine(raw.title) || brief.title;
    const objective = asText(raw.objective) || brief.rawGoal
      || (brief.outcome !== 'unknown'
        ? `先改善：${LABELS.outcome[brief.outcome]}；主要使用者：${brief.users.join('、') || '待确认'}。以可验证结果为准，不把推断当事实。`
        : '待确认：尚未填写原始目标或首要改善目标。');
    const baseline = Object.prototype.hasOwnProperty.call(LABELS.baseline, raw.baseline) ? raw.baseline : brief.baseline;
    const users = has(raw, 'users') ? lines(raw.users) : brief.users;
    const constraints = has(raw, 'constraints') ? lines(raw.constraints) : brief.constraints;
    const scopeIn = has(raw, 'scopeIn') ? lines(raw.scopeIn) : derivedScopeIn(brief.outcome);
    const scopeOut = has(raw, 'scopeOut') && lines(raw.scopeOut).length
      ? lines(raw.scopeOut)
      : ['不部署到生产、不删除历史或数据、不扩大授权范围'];
    const acceptanceList = has(raw, 'acceptance') && lines(raw.acceptance).length
      ? lines(raw.acceptance)
      : derivedAcceptance(brief.outcome);
    const acceptance = acceptanceList.map((criterion, index) => ({
      id: `A${index + 1}`,
      criterion,
      method: '按验收项逐项提供真实证据；无证据记 NOT_RUN，环境不足记 BLOCKED',
      status: 'proposed',
    }));
    let tasks;
    if (has(raw, 'tasks') && lines(raw.tasks).length) {
      tasks = lines(raw.tasks).map((titleText, index) => ({
        id: `T${index + 1}`,
        title: titleText,
        doneWhen: '有可核对的实际证据并获用户确认',
        dependsOn: index === 0 ? [] : [`T${index}`],
      }));
    } else {
      tasks = derivedTasks(baseline, brief.outcome);
    }
    const verification = raw.verification && typeof raw.verification === 'object'
      ? {
        automated: lines(raw.verification.automated),
        manual: lines(raw.verification.manual),
        notRun: lines(raw.verification.notRun),
      }
      : derivedVerification(brief.outcome);

    const unknowns = [...brief.unknowns];
    const assumptions = [...brief.assumptions];
    if (baseline === 'unknown' && !unknowns.some((x) => x.includes('基线'))) unknowns.push('项目基线未确认：先只读诊断，不先写文件。');
    if (!users.length && !unknowns.some((x) => x.includes('使用者'))) unknowns.push('主要使用者未确认。');

    const goal = {
      $schema: GOAL_SCHEMA,
      schemaVersion: SCHEMA_VERSION,
      status: 'draft',
      title,
      objective,
      project: { baseline, rootHint: '待确认；原型不读取本机路径' },
      users,
      scope: { in: scopeIn, out: scopeOut },
      constraints,
      discovery: {
        mode: 'local-deterministic-selection',
        rawGoal: brief.rawGoal,
        answers: brief.answers,
        confirmedFields: brief.confirmedFields,
        unknownFields: brief.unknownFields,
        missingFields: brief.missingFields,
        maturity: brief.maturity,
        nextAction: brief.nextAction,
      },
      acceptance,
      tasks,
      verification,
      unknowns,
      assumptions,
      authorization: {
        issued: false,
        authorizedBy: null,
        note: '仅生成草案；不签发、不执行、不调用 AI 或外部服务。',
      },
      content: {
        catalogVersion: (global.ADE_CATALOG && global.ADE_CATALOG.meta && global.ADE_CATALOG.meta.version) || '5.3.0',
        designBaseline: 'V5.4 R3.1',
        generatedBy: 'ADECore deterministic local preview',
      },
    };
    goal.draftId = `draft-${fnv1a(stableStringify(goal))}`;
    return goal;
  }

  function validateGoal(goal) {
    const errors = [];
    if (!goal || typeof goal !== 'object') return { ok: false, errors: ['Goal 不是对象'] };
    if (goal.$schema !== GOAL_SCHEMA) errors.push('$schema 不匹配');
    if (goal.schemaVersion !== SCHEMA_VERSION) errors.push('schemaVersion 不匹配');
    if (goal.status !== 'draft') errors.push('status 必须为 draft');
    if (!goal.authorization || goal.authorization.issued !== false) errors.push('草案不得被签发');
    for (const key of ['title', 'objective', 'draftId']) if (typeof goal[key] !== 'string' || !goal[key].trim()) errors.push(`${key} 必须为非空字符串`);
    if (!goal.project || !Object.prototype.hasOwnProperty.call(LABELS.baseline, goal.project.baseline)) errors.push('project.baseline 非法');
    for (const key of ['users', 'constraints', 'unknowns', 'assumptions']) {
      if (!Array.isArray(goal[key]) || goal[key].some((item) => typeof item !== 'string')) errors.push(`${key} 必须为字符串数组`);
    }
    if (!goal.scope || !Array.isArray(goal.scope.in) || !Array.isArray(goal.scope.out)) errors.push('scope.in/out 必须为数组');
    if (!Array.isArray(goal.tasks) || goal.tasks.length === 0) errors.push('tasks 至少需要一项');
    if (!Array.isArray(goal.acceptance) || goal.acceptance.length === 0) errors.push('acceptance 至少需要一项');
    const ids = new Set();
    for (const task of goal.tasks || []) {
      if (!/^T\d+$/.test(task.id || '')) errors.push('task id 非法');
      if (ids.has(task.id)) errors.push(`重复 id: ${task.id}`);
      ids.add(task.id);
      if (!task.title || !task.doneWhen) errors.push(`${task.id} 缺少 title/doneWhen`);
      for (const dep of task.dependsOn || []) if (!goal.tasks.some((t) => t.id === dep)) errors.push(`${task.id} 依赖不存在: ${dep}`);
    }
    const aIds = new Set();
    for (const item of goal.acceptance || []) {
      if (!/^A\d+$/.test(item.id || '') || aIds.has(item.id)) errors.push('acceptance id 非法或重复');
      aIds.add(item.id);
      if (!item.criterion || !item.method) errors.push(`${item.id} 缺少 criterion/method`);
      if (item.status !== 'proposed') errors.push(`${item.id} 在草案中只能为 proposed`);
    }
    if (!goal.verification || !Array.isArray(goal.verification.automated) || !Array.isArray(goal.verification.manual) || !Array.isArray(goal.verification.notRun)) errors.push('verification 结构非法');
    if (!goal.discovery || !Object.prototype.hasOwnProperty.call(goal.discovery, 'nextAction')) errors.push('discovery 结构非法');
    return { ok: errors.length === 0, errors };
  }

  function goalToJSON(goal) {
    return JSON.stringify(goal, null, 2) + '\n';
  }

  function goalToMarkdown(goal) {
    const g = goal;
    const list = (items) => (items && items.length ? items.map((item) => `- ${item}`).join('\n') : '- 暂无（待确认）');
    const acceptance = g.acceptance.map((a) => `- **${a.id}** ${a.criterion}（${a.status}；验证：${a.method}）`).join('\n');
    const tasks = g.tasks.map((t) => `- [ ] **${t.id}** ${t.title}${t.dependsOn && t.dependsOn.length ? `（依赖 ${t.dependsOn.join('、')}）` : ''}\n  - 完成标准：${t.doneWhen}`).join('\n');
    return [
      `# ${g.title}`,
      '',
      `> 状态：DRAFT · 未签发 · 授权人：${g.authorization.authorizedBy || '无'} · 不执行`,
      `> ${g.authorization.note}`,
      `> Schema：${g.$schema} · 版本 ${g.schemaVersion} · draftId：${g.draftId}`,
      `> 生成方式：${g.content.generatedBy} · 内容目录 ${g.content.catalogVersion} · 设计基线 ${g.content.designBaseline}`,
      `> 需求发现：${g.discovery.maturity} · 已确认 ${g.discovery.confirmedFields.length}/${NEED_QUESTIONS.length} · 未调用 AI、未外发数据`,
      '',
      '## 1. 目标',
      g.objective,
      '',
      '## 2. 项目基线与使用者',
      `- 基线：${LABELS.baseline[g.project.baseline]}`,
      `- 项目根：${g.project.rootHint}`,
      `- 主要使用者：${g.users.length ? g.users.join('、') : '待确认'}`,
      '',
      '## 3. 范围',
      '### 包含',
      list(g.scope.in),
      '',
      '### 不包含（非目标）',
      list(g.scope.out),
      '',
      '## 4. 约束',
      list(g.constraints),
      '',
      '## 5. 验收项',
      acceptance,
      '',
      '## 6. 任务',
      tasks,
      '',
      '## 7. 验证方式',
      '### 自动化或可重复检查',
      list(g.verification.automated),
      '',
      '### 人工验收',
      list(g.verification.manual),
      '',
      '### 未运行（NOT_RUN）',
      list(g.verification.notRun),
      '',
      '## 8. 待确认',
      list(g.unknowns),
      '',
      '## 9. 假设与建议（非事实）',
      list(g.assumptions),
      '',
      '## 10. 来源与选择',
      `- 原始目标：${g.discovery.rawGoal || '（未填写）'}`,
      ...NEED_QUESTIONS.map((q) => `- ${q.title}：${g.discovery.answers[q.id] && g.discovery.answers[q.id] !== 'unknown' ? LABELS[q.id][g.discovery.answers[q.id]] : '待确认/未回答'}`),
      '',
      '---',
      '本草案不构成执行授权。任何签发、写入、提交、联网或发布都需要用户另行明确授权。',
      '',
    ].join('\n');
  }

  function searchCatalog(query, limit) {
    const catalog = global.ADE_CATALOG || { solutions: [], chapters: [], glossary: [] };
    const raw = asText(query).toLowerCase();
    const max = Number.isInteger(limit) && limit > 0 ? limit : 12;
    if (!raw) return [];
    const terms = raw.split(/\s+/).filter(Boolean);
    const hits = [];
    const matchScore = (haystack, base) => {
      const text = haystack.toLowerCase();
      if (!terms.every((term) => text.includes(term))) return 0;
      return base + (text === raw ? 4 : text.startsWith(raw) ? 2 : 0);
    };
    for (const s of catalog.solutions || []) {
      const titleScore = matchScore(s.title, 12);
      const tagScore = matchScore((s.tags || []).join(' '), 7);
      const bodyScore = matchScore(`${s.symptom || ''} ${s.prompt || ''} ${s.groupLabel || ''}`, 2);
      const score = Math.max(titleScore, tagScore, bodyScore);
      if (score) hits.push({ type: 'solution', kind: '解法', id: s.id, title: s.title, meta: `${s.groupLabel} · ${s.testedStatus}`, snippet: s.symptom || '', score });
    }
    for (const c of catalog.chapters || []) {
      const titleScore = matchScore(c.title, 10);
      const bodyScore = matchScore(`${c.what || ''} ${c.phaseLabel || ''} ${c.quadrantLabel || ''}`, 2);
      const score = Math.max(titleScore, bodyScore);
      if (score) hits.push({ type: 'chapter', kind: '章节', id: c.id, title: c.title, meta: `${c.quadrantLabel} · 第 ${c.topicNum} 章 · ${c.testedStatus}`, snippet: c.what || '', score });
    }
    for (const g of catalog.glossary || []) {
      const score = matchScore(`${g.name} ${g.plain || ''}`, 6);
      if (score) hits.push({ type: 'glossary', kind: '术语', id: String(g.id), title: g.name, meta: `术语 · ${g.cat}`, snippet: g.plain || '', score });
    }
    const rank = { solution: 0, chapter: 1, glossary: 2 };
    return hits.sort((a, b) => b.score - a.score || rank[a.type] - rank[b.type] || a.id.localeCompare(b.id)).slice(0, max);
  }

  function findSolution(id) {
    return ((global.ADE_CATALOG && global.ADE_CATALOG.solutions) || []).find((s) => s.id === id) || null;
  }

  function findChapter(id) {
    return ((global.ADE_CATALOG && global.ADE_CATALOG.chapters) || []).find((c) => c.id === id) || null;
  }

  function getRoute(id) {
    return Object.prototype.hasOwnProperty.call(ROUTES, id) ? id : 'home';
  }

  function getChannel(id) {
    return CHANNELS.find((c) => c.id === id) || CHANNELS[0];
  }

  function readStore(concept, key, fallback) {
    try {
      const raw = global.localStorage && global.localStorage.getItem(`${STORAGE_PREFIX}${concept}.${key}`);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStore(concept, key, value) {
    try {
      if (global.localStorage) global.localStorage.setItem(`${STORAGE_PREFIX}${concept}.${key}`, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  async function copyText(text) {
    const value = String(text == null ? '' : text);
    try {
      if (global.navigator && global.navigator.clipboard && global.isSecureContext) {
        await global.navigator.clipboard.writeText(value);
        return true;
      }
    } catch (_) { /* fall through to local fallback */ }
    try {
      const area = global.document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', 'readonly');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      global.document.body.appendChild(area);
      area.select();
      const ok = global.document.execCommand('copy');
      area.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  function downloadText(filename, text, mime) {
    try {
      const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = global.document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      global.document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch (_) {
      return false;
    }
  }

  function slug(text) {
    const base = asText(text).replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return base || 'ade-goal-draft';
  }

  global.ADECore = {
    GOAL_SCHEMA, SCHEMA_VERSION, CHANNELS, ROUTES, SCENARIOS, NEED_QUESTIONS, LABELS, FOCUS_TITLE,
    computeNeedBrief, briefMarkdown, buildGoal, validateGoal, goalToJSON, goalToMarkdown,
    stableStringify, searchCatalog, findSolution, findChapter,
    getRoute, getChannel, readStore, writeStore, copyText, downloadText, slug, lines,
  };
})(window);
