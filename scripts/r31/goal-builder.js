/* ADE R3.1 确定性 Goal 候选生成器（浏览器与 Node 共用；不授予任何实施权限）。 */
(function (global) {
  'use strict';

  function text(value) {
    return value == null ? '' : String(value).replace(/\r\n/g, '\n').trim();
  }

  function lines(value) {
    if (Array.isArray(value)) return value.map(text).filter(Boolean);
    return text(value).split('\n').map(function (item) {
      return item.replace(/^\s*[-*•]\s*/, '').trim();
    }).filter(Boolean);
  }

  function unique(items) {
    var out = [];
    items.forEach(function (item) { if (item && out.indexOf(item) < 0) out.push(item); });
    return out;
  }

  function projectTypeLabel(value) {
    return ({ greenfield: '全新项目', brownfield: '已有项目', migration: '旧系统迁移', unknown: '待确认' })[value] || text(value) || '待确认';
  }

  function buildGoalDraft(input, context) {
    var source = input || {};
    var meta = context || {};
    var goalText = text(source.goal || source.title);
    var audience = text(source.audience);
    var include = lines(source.include);
    var exclude = lines(source.exclude);
    var constraints = lines(source.constraints);
    var acceptanceLines = lines(source.acceptance);
    var taskLines = lines(source.tasks);
    var unknownLines = lines(source.unknowns);
    var projectType = text(source.projectType) || 'unknown';
    var platform = lines(source.platform);

    var acceptance = acceptanceLines.map(function (criterion, index) {
      return {
        id: 'AC-' + String(index + 1).padStart(2, '0'),
        criterion: criterion,
        procedure: '待补充可观察步骤与通过判据',
        evidence: ['待补充实际操作记录或可复现输出'],
        status: '未测试'
      };
    });

    var tasks = taskLines.map(function (action, index) {
      var task = {
        id: 'T' + String(index + 1).padStart(2, '0'),
        depends: index > 0 ? ['T' + String(index).padStart(2, '0')] : [],
        action: action,
        requires: ['read'],
        acceptance: acceptance.length ? acceptance.map(function (item) { return item.id; }) : []
      };
      return task;
    });

    var missing = [];
    if (!goalText) missing.push('目标');
    if (!audience) missing.push('目标受众');
    if (!include.length) missing.push('范围内事项');
    if (!acceptance.length) missing.push('验收标准');
    if (!taskLines.length) missing.push('任务分解');
    if (!constraints.length) missing.push('约束条件');
    if (!platform.length) missing.push('适用平台');
    missing.push('写入者（本候选不等于实施授权）');
    missing.push('独立复核与用户接收');
    missing.push('发布授权（须另行申请）');
    missing = unique(missing);

    var unknowns = unique(unknownLines.concat([
      '来源版本：内容版本',
      '来源版本：引用 SHA',
      '独立复核与用户接收'
    ]));

    var goal = {
      schemaVersion: '1.0',
      revision: 1,
      status: 'DRAFT',
      missing: missing,
      goal: goalText,
      projectType: projectType,
      audience: audience || '待确认',
      baseline: {
        repo: text(source.repo) || null,
        ref: text(source.ref) || null,
        sha: /^[a-f0-9]{40}$/.test(text(source.sha)) ? text(source.sha) : null,
        environment: '静态 GitHub Pages / 浏览器本地',
        verification: '未知'
      },
      scope: {
        include: include,
        exclude: exclude,
        platform: platform,
        constraints: constraints
      },
      acceptance: acceptance,
      verificationMethods: [
        '对照真实基线、代码、配置或可复现输出',
        '按 AC 执行真实用户操作、异常与适用检查',
        '保留命令/截图/日志/候选 SHA 等证据'
      ],
      authorization: {
        requested: '只读生成完整合同；实施、PR、部署、生产动作均须独立授权',
        requestedActions: ['write'],
        allowed: ['read'],
        denied: ['write', 'PR', 'deploy', 'production', 'delete', 'credential-transfer'],
        writer: '待确认',
        lease: '实施前再核验唯一写入者与租约；本合同不授予租约'
      },
      tasks: tasks,
      dependencies: [
        '真实基线与可复现证据',
        '用户确认的范围和逐项验收',
        '正式实施授权（若拟实施）'
      ],
      stop: [
        '所有逐项验收、独立复核和人工接收完成',
        '出现范围扩大、证据冲突、预算超限或权限不足即暂停'
      ],
      budget: '有限重试；触发停止条件、预算上限或授权边界即暂停。',
      rollback: '保留原始状态与可复现版本；实施前验证回退路径和受影响数据',
      handoff: '已完成 / 正在做 / 下一步 / 阻塞 / 证据 / 待人工决定 / 发布另授权',
      evidence: [],
      unknowns: unknowns,
      host: '通用 Coding Agent（纯文本）',
      method: '确定性规则 ade-goal-rules/1.0',
      sourcePolicy: '只采用可核对来源；过期、停用、未授权或来源不明不作事实；不扩大授权',
      decision: '设计确认与实施授权相互独立；接受后关键修改须重新确认',
      risk: '风险等级尚未评估；先采用最小可逆步骤，证据不足即停止。',
      priority: '先验证真实用户价值与最小可逆闭环。',
      contractKind: '完整 Goal',
      background: '以唯一目标和已确认范围为约束；现状、基线和实现事实须在后续独立核验。',
      alternatives: ['优先最小可逆方案；其他方案须给出真实取舍和证据，未核实不选定'],
      gates: [
        { id: 'G0', criterion: '基线、范围、权限、写入者与来源版本已核实', status: '未测试' },
        { id: 'G1', criterion: '每条 AC 均有真实执行证据，关键失败已修复或明确阻塞', status: '未测试' },
        { id: 'G2', criterion: '独立复核与人工接收完成；发布须另行授权', status: '未测试' }
      ],
      review: {
        independent: '未测试',
        userAcceptance: '未测试',
        release: '未经单独批准禁止发布或扩大授权'
      },
      progress: {
        planned: tasks.map(function (item) { return item.id; }),
        implemented: [],
        tested: [],
        accepted: [],
        released: []
      },
      sourceVersion: {
        design: 'V5.4 R3.1',
        content: text(meta.contentVersion) || '待核对',
        referenceSHA: text(meta.referenceSHA) || '待核对'
      },
      recovery: '取消、超时、证据冲突、范围或权限变化即暂停，保留可恢复状态；复测后重新确认。'
    };

    if (!goalText) goal.background = '目标尚未填写；本候选保持 DRAFT，不能进入实施。';
    return goal;
  }

  function validateDraft(goal) {
    var errors = [];
    if (!goal || typeof goal !== 'object') return { ok: false, errors: ['Goal 不是对象'] };
    var required = ['schemaVersion', 'revision', 'status', 'missing', 'goal', 'projectType', 'audience', 'baseline', 'scope', 'acceptance', 'verificationMethods', 'authorization', 'tasks', 'dependencies', 'stop', 'budget', 'rollback', 'handoff', 'evidence', 'unknowns', 'host', 'method', 'sourcePolicy', 'decision', 'risk', 'priority', 'contractKind', 'background', 'alternatives', 'gates', 'review', 'progress', 'sourceVersion', 'recovery'];
    required.forEach(function (key) { if (!(key in goal)) errors.push('缺少字段：' + key); });
    if (goal.schemaVersion !== '1.0') errors.push('schemaVersion 必须为 1.0');
    if (goal.status !== 'DRAFT') errors.push('浏览器端只生成 DRAFT 候选');
    if (goal.authorization && goal.authorization.allowed && goal.authorization.allowed.join(',') !== 'read') errors.push('授权必须只读');
    if (goal.acceptance) goal.acceptance.forEach(function (item) {
      if (!/^AC-\d{2,}$/.test(item.id || '')) errors.push('验收编号不合法：' + item.id);
    });
    if (goal.tasks) goal.tasks.forEach(function (item) {
      if (!/^T\d{2,}$/.test(item.id || '')) errors.push('任务编号不合法：' + item.id);
    });
    return { ok: errors.length === 0, errors: errors };
  }

  function renderGoalMarkdown(goal) {
    var out = [];
    out.push('# ' + (goal.goal || '未命名 Goal') + '（DRAFT 候选）');
    out.push('');
    out.push('> 状态：' + goal.status + '；仅只读生成候选，不授予实施、PR、部署、生产或外发权限。');
    out.push('');
    out.push('## 目标');
    out.push(goal.goal || '（待填写）');
    out.push('');
    out.push('## 基线');
    out.push('- 项目类型：' + projectTypeLabel(goal.projectType));
    out.push('- 受众：' + goal.audience);
    out.push('- 仓库：' + (goal.baseline.repo || '未提供'));
    out.push('- 引用：' + (goal.baseline.ref || '未提供'));
    out.push('- SHA：' + (goal.baseline.sha || '未提供'));
    out.push('- 验证状态：' + goal.baseline.verification);
    out.push('');
    out.push('## 范围');
    out.push('### 包含');
    (goal.scope.include.length ? goal.scope.include : ['（待填写）']).forEach(function (item) { out.push('- ' + item); });
    out.push('### 不包含');
    (goal.scope.exclude.length ? goal.scope.exclude : ['（未填写）']).forEach(function (item) { out.push('- ' + item); });
    out.push('### 约束');
    (goal.scope.constraints.length ? goal.scope.constraints : ['（待填写）']).forEach(function (item) { out.push('- ' + item); });
    out.push('');
    out.push('## 验收标准');
    if (goal.acceptance.length) goal.acceptance.forEach(function (item) {
      out.push('- **' + item.id + '** ' + item.criterion + ' — ' + item.status + '；证据：' + item.evidence.join('；'));
    }); else out.push('- （待填写）');
    out.push('');
    out.push('## 任务');
    if (goal.tasks.length) goal.tasks.forEach(function (item) {
      out.push('- **' + item.id + '** ' + item.action + (item.depends.length ? '（依赖 ' + item.depends.join('、') + '）' : ''));
    }); else out.push('- （待填写）');
    out.push('');
    out.push('## 授权边界');
    out.push('- 允许：' + goal.authorization.allowed.join('、'));
    out.push('- 拒绝：' + goal.authorization.denied.join('、'));
    out.push('- 说明：' + goal.authorization.lease);
    out.push('');
    out.push('## 缺项（DRAFT）');
    (goal.missing.length ? goal.missing : ['无']).forEach(function (item) { out.push('- ' + item); });
    out.push('');
    out.push('## 未知与证据');
    out.push('- 未知：' + (goal.unknowns.length ? goal.unknowns.join('；') : '无'));
    out.push('- 证据：' + (goal.evidence.length ? goal.evidence.join('；') : '尚无；不得虚报通过'));
    out.push('');
    out.push('## 停止、回退与交接');
    out.push('- 停止：' + goal.stop.join('；'));
    out.push('- 回退：' + goal.rollback);
    out.push('- 交接：' + goal.handoff);
    out.push('');
    out.push('来源版本：' + goal.sourceVersion.design + ' / ' + goal.sourceVersion.content + ' / ' + goal.sourceVersion.referenceSHA);
    out.push('');
    return out.join('\n');
  }

  global.ADE_R31_GOAL = {
    buildGoalDraft: buildGoalDraft,
    validateDraft: validateDraft,
    renderGoalMarkdown: renderGoalMarkdown,
    projectTypeLabel: projectTypeLabel
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
