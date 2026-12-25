import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const GOAL_SCHEMA_PATH = path.resolve(HERE, '../docs/ui-ux-v5.4-r3.1/Goal.schema.json');
export const GOAL_SCHEMA = JSON.parse(fs.readFileSync(GOAL_SCHEMA_PATH, 'utf8'));
export const GENERATOR_ID = 'ade-goal-rules/1.0';

export const PERMISSIONS = Object.freeze(['read', 'write', 'PR', 'deploy', 'production', 'delete', 'credential-transfer']);
export const WRITE_PERMISSIONS = Object.freeze(PERMISSIONS.slice(1));
export const DESIGN_APPROVAL_STATEMENT = '仅确认设计，不授予实施授权';

const ALLOWED = Object.freeze(['read']);
const DENIED = Object.freeze(['write', 'PR', 'deploy', 'production', 'delete', 'credential-transfer']);
const STATUSES = Object.freeze(['DRAFT', 'READY_FOR_REVIEW', 'REVIEWED_CANDIDATE']);
const CHECK_STATUSES = Object.freeze(['通过', '失败', '未测试', '阻塞', '不适用']);
const EVIDENCE_STATUSES = Object.freeze(['已证实', '部分证实', '未知', '存在冲突']);
const READY = 'READY_FOR_REVIEW';
const APPROVED = 'REVIEWED_CANDIDATE';
const PLACEHOLDER_FRAGMENT = /(待补充|待确认|待核对|待核实|待核验|未确定|TBD)/;

const text = (value) => typeof value === 'string' ? value.trim() : '';
const array = (value) => Array.isArray(value) ? value : value === undefined || value === null || value === '' ? [] : [value];
const strings = (value) => array(value).map((item) => text(item)).filter(Boolean);
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const clone = (value) => structuredClone(value);
const pad2 = (number) => String(number).padStart(2, '0');
const unique = (values) => [...new Set(values)];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** JSON with recursively sorted object keys. Arrays preserve their order. */
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  if (isObject(value)) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function schemaTypes(value) {
  if (value === null) return ['null'];
  if (Array.isArray(value)) return ['array'];
  if (Number.isInteger(value)) return ['integer', 'number'];
  return [typeof value];
}

function matchesType(value, type) {
  return schemaTypes(value).includes(type);
}

function childPath(base, key) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${base}.${key}` : `${base}[${JSON.stringify(key)}]`;
}

function resolveRef(root, ref) {
  if (!ref.startsWith('#/')) throw new Error(`不支持的 $ref: ${ref}`);
  return ref.slice(2).split('/').reduce((node, part) => node[part.replaceAll('~1', '/').replaceAll('~0', '~')], root);
}

function collectSchemaErrors(value, schema, root, at, errors) {
  if (schema === true) return;
  if (schema === false) {
    errors.push(`${at}: schema 不允许任何值`);
    return;
  }
  if (!isObject(schema)) return;

  if (schema.$ref) {
    collectSchemaErrors(value, resolveRef(root, schema.$ref), root, at, errors);
    return;
  }

  if (has(schema, 'type')) {
    const allowedTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!allowedTypes.some((type) => matchesType(value, type))) {
      errors.push(`${at}: 类型应为 ${allowedTypes.join('/')}，实际为 ${schemaTypes(value).join('/')}`);
      return;
    }
  }
  if (has(schema, 'const') && canonicalJson(value) !== canonicalJson(schema.const)) {
    errors.push(`${at}: 必须等于 ${canonicalJson(schema.const)}`);
  }
  if (Array.isArray(schema.enum) && !schema.enum.some((item) => canonicalJson(item) === canonicalJson(value))) {
    errors.push(`${at}: 不在允许枚举 ${schema.enum.join('/')} 中`);
  }

  if (typeof value === 'string') {
    if (Number.isInteger(schema.minLength) && value.length < schema.minLength) errors.push(`${at}: 至少 ${schema.minLength} 个字符`);
    if (Number.isInteger(schema.maxLength) && value.length > schema.maxLength) errors.push(`${at}: 最多 ${schema.maxLength} 个字符`);
    if (typeof schema.pattern === 'string' && !new RegExp(schema.pattern, 'u').test(value)) errors.push(`${at}: 不符合格式 ${schema.pattern}`);
  }
  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) errors.push(`${at}: 不得小于 ${schema.minimum}`);
    if (typeof schema.maximum === 'number' && value > schema.maximum) errors.push(`${at}: 不得大于 ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (Number.isInteger(schema.minItems) && value.length < schema.minItems) errors.push(`${at}: 至少 ${schema.minItems} 项`);
    if (Number.isInteger(schema.maxItems) && value.length > schema.maxItems) errors.push(`${at}: 最多 ${schema.maxItems} 项`);
    if (schema.uniqueItems === true) {
      const seen = new Set();
      value.forEach((item, index) => {
        const key = canonicalJson(item);
        if (seen.has(key)) errors.push(`${at}[${index}]: 数组项重复`);
        seen.add(key);
      });
    }
    if (schema.items !== undefined) value.forEach((item, index) => collectSchemaErrors(item, schema.items, root, `${at}[${index}]`, errors));
  }
  if (isObject(value)) {
    for (const key of array(schema.required)) {
      if (has(schema, 'required') && !has(value, key)) errors.push(`${at}: 缺少必需字段 ${key}`);
    }
    if (schema.additionalProperties === false && isObject(schema.properties)) {
      for (const key of Object.keys(value)) {
        if (!has(schema.properties, key)) errors.push(`${at}.${key}: 不允许的额外字段`);
      }
    }
    if (isObject(schema.properties)) {
      for (const [key, childSchema] of Object.entries(schema.properties)) {
        if (has(value, key)) collectSchemaErrors(value[key], childSchema, root, childPath(at, key), errors);
      }
    }
  }

  if (Array.isArray(schema.allOf)) {
    schema.allOf.forEach((branch) => collectSchemaErrors(value, branch, root, at, errors));
  }
  if (Array.isArray(schema.anyOf)) {
    const okay = schema.anyOf.some((branch) => {
      const branchErrors = [];
      collectSchemaErrors(value, branch, root, at, branchErrors);
      return branchErrors.length === 0;
    });
    if (!okay) errors.push(`${at}: 不满足任何一组 anyOf 约束`);
  }
  if (Array.isArray(schema.oneOf)) {
    let matches = 0;
    for (const branch of schema.oneOf) {
      const branchErrors = [];
      collectSchemaErrors(value, branch, root, at, branchErrors);
      if (branchErrors.length === 0) matches += 1;
    }
    if (matches !== 1) errors.push(`${at}: 必须恰好满足一组 oneOf 约束（实际 ${matches}）`);
  }
  if (has(schema, 'not')) {
    const branchErrors = [];
    collectSchemaErrors(value, schema.not, root, at, branchErrors);
    if (branchErrors.length === 0) errors.push(`${at}: 命中禁止的 schema 约束`);
  }
  if (has(schema, 'if')) {
    const conditionErrors = [];
    collectSchemaErrors(value, schema.if, root, at, conditionErrors);
    if (conditionErrors.length === 0) {
      if (has(schema, 'then')) collectSchemaErrors(value, schema.then, root, at, errors);
    } else if (has(schema, 'else')) {
      collectSchemaErrors(value, schema.else, root, at, errors);
    }
  }
}

/** Dependency-free JSON Schema evaluator for the keywords used by Goal.schema.json. */
export function validateGoalSchema(goal) {
  const errors = [];
  collectSchemaErrors(goal, GOAL_SCHEMA, GOAL_SCHEMA, '$', errors);
  return { ok: errors.length === 0, errors };
}

/** Canonical SHA-256 of the design contract, excluding execution records and confirmation metadata. */
export function goalDesignDigest(goal) {
  if (!isObject(goal)) return sha256(canonicalJson(goal));
  const {
    status: _status,
    designApproval: _approval,
    evidence: _evidence,
    progress: _progress,
    review: _review,
    acceptance,
    ...design
  } = goal;
  return sha256(canonicalJson({
    ...design,
    acceptance: Array.isArray(acceptance) ? acceptance.map(({ status: _itemStatus, ...item }) => item) : acceptance,
  }));
}

function differs(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}

function isPlaceholder(value) {
  const s = text(value);
  return !s || PLACEHOLDER_FRAGMENT.test(s) || /^(未测试|未知|不适用)$/.test(s);
}

function dateTimeOk(value) {
  return typeof value === 'string'
    && /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]+)?(?:Z|[+-][0-9]{2}:[0-9]{2})$/.test(value)
    && Number.isFinite(Date.parse(value));
}

function coversAcceptance(coverage, id) {
  return coverage === id || new RegExp(`(^|[\\s,，;；])${id}($|[\\s,，;；])`, 'u').test(text(coverage));
}

/**
 * Validate a Goal contract against Goal.schema.json plus Node-only semantic rules.
 * DRAFT may be structurally valid but incomplete. READY/REVIEWED must be complete.
 */
export function validateGoalContract(goal) {
  const schemaResult = validateGoalSchema(goal);
  const errors = [...schemaResult.errors];
  const warnings = [];
  if (!isObject(goal)) return { ok: false, complete: false, errors, warnings };

  const status = goal.status;
  const ready = status !== 'DRAFT';
  if (!STATUSES.includes(status)) errors.push('status: 非法生命周期状态');
  if (ready && missingNotEmpty(goal.missing)) errors.push('$.missing: 非 DRAFT 合同不得保留缺项');
  if (goal.schemaVersion !== '1.0') errors.push('$.schemaVersion: 仅支持 1.0');

  if (ready) {
    const requiredText = {
      goal: goal.goal, projectType: goal.projectType, audience: goal.audience,
      'baseline.environment': goal.baseline?.environment,
      'authorization.requested': goal.authorization?.requested,
      'authorization.writer': goal.authorization?.writer,
      'authorization.lease': goal.authorization?.lease,
      budget: goal.budget, rollback: goal.rollback, handoff: goal.handoff,
      host: goal.host, method: goal.method, sourcePolicy: goal.sourcePolicy,
      decision: goal.decision, risk: goal.risk, priority: goal.priority,
      contractKind: goal.contractKind, background: goal.background, recovery: goal.recovery,
      'sourceVersion.design': goal.sourceVersion?.design,
      'sourceVersion.content': goal.sourceVersion?.content,
      'sourceVersion.referenceSHA': goal.sourceVersion?.referenceSHA,
    };
    for (const [label, value] of Object.entries(requiredText)) {
      if (isPlaceholder(value)) errors.push(`$.${label}: 非 DRAFT 不得为空或保留占位内容`);
    }
    for (const [label, values] of Object.entries({
      'scope.include': goal.scope?.include, 'scope.exclude': goal.scope?.exclude,
      'scope.platform': goal.scope?.platform,
      verificationMethods: goal.verificationMethods, alternatives: goal.alternatives,
      dependencies: goal.dependencies, stop: goal.stop, budget: [goal.budget],
      rollback: [goal.rollback], handoff: [goal.handoff], unknowns: goal.unknowns,
      'sourceVersion.design': [goal.sourceVersion?.design],
      'sourceVersion.content': [goal.sourceVersion?.content],
      'sourceVersion.referenceSHA': [goal.sourceVersion?.referenceSHA],
    })) {
      if (!Array.isArray(values) || values.length === 0) {
        errors.push(`$.${label}: 非 DRAFT 不得为空`);
      } else {
        values.forEach((value, index) => {
          if (label !== 'unknowns' && isPlaceholder(value)) errors.push(`$.${label}[${index}]: 非 DRAFT 不得保留占位内容`);
        });
      }
    }
    if (!Array.isArray(goal.scope?.constraints)) errors.push('$.scope.constraints: 必须为数组');
    else goal.scope.constraints.forEach((value, index) => {
      if (isPlaceholder(value)) errors.push(`$.scope.constraints[${index}]: 非 DRAFT 不得保留占位内容`);
    });
  }

  // Baseline truth: only a complete SHA plus an existing repo/ref can be reviewed as a brownfield base.
  const baseline = isObject(goal.baseline) ? goal.baseline : null;
  if (baseline) {
    if (baseline.verification === '不适用') {
      if (baseline.repo !== null || baseline.ref !== null || baseline.sha !== null) {
        errors.push('$.baseline: verification=不适用 时 repo/ref/sha 必须为 null');
      }
    } else if (ready) {
      if (typeof baseline.repo !== 'string' || !baseline.repo.trim()) errors.push('$.baseline.repo: 已有项目必须提供真实仓库身份');
      if (typeof baseline.ref !== 'string' || !baseline.ref.trim()) errors.push('$.baseline.ref: 已有项目必须提供分支或引用');
      if (typeof baseline.sha !== 'string' || !/^[a-f0-9]{40}$/.test(baseline.sha)) errors.push('$.baseline.sha: 已有项目必须提供 40 位小写十六进制完整 SHA');
      if (isPlaceholder(baseline.environment)) errors.push('$.baseline.environment: 必须说明真实或目标环境');
    }
  }

  const auth = isObject(goal.authorization) ? goal.authorization : {};
  if (canonicalJson(auth.allowed) !== canonicalJson(ALLOWED)) errors.push('$.authorization.allowed: 任何合同状态都只允许 read 能力；不授予实施权限');
  if (canonicalJson(auth.denied) !== canonicalJson(DENIED)) errors.push('$.authorization.denied: 必须完整保留六项禁止能力');
  const requestedActions = Array.isArray(auth.requestedActions) ? auth.requestedActions : [];
  for (const value of requestedActions) {
    if (!WRITE_PERMISSIONS.includes(value)) errors.push(`$.authorization.requestedActions: 无效的未来申请权限 ${JSON.stringify(value)}`);
    else warnings.push(`权限 ${value} 仅是未来申请项，生成、导出、导入、READY 或设计确认都不会授予该权限`);
  }
  const readOnlyWriter = /仅只读|无写入者/.test(text(auth.writer));

  const tasks = Array.isArray(goal.tasks) ? goal.tasks : [];
  const taskById = new Map();
  for (const [index, task] of tasks.entries()) {
    if (!isObject(task)) continue;
    if (taskById.has(task.id)) errors.push(`$.tasks[${index}].id: 任务 ID ${task.id} 重复`);
    taskById.set(task.id, task);
  }
  for (const [index, task] of tasks.entries()) {
    if (!isObject(task)) continue;
    if (task.id === undefined) continue;
    if (Array.isArray(task.depends)) {
      for (const dependency of task.depends) {
        if (dependency === task.id) errors.push(`$.tasks[${index}]: 任务不能依赖自身（${task.id}）`);
        else if (!taskById.has(dependency)) {
          errors.push(`$.tasks[${index}].depends: 未知依赖 ${dependency}`);
        }
      }
    }
    if (Array.isArray(task.requires)) {
      for (const permission of task.requires) {
        if (!PERMISSIONS.includes(permission)) {
          errors.push(`$.tasks[${index}].requires: 未知权限 ${permission}`);
          continue;
        }
        if (permission === 'read') continue;
        if (!requestedActions.includes(permission)) {
          errors.push(`权限冲突：任务 ${task.id} 需要 ${permission}，但 authorization.requestedActions 未声明该未来申请`);
        }
        if (readOnlyWriter) errors.push(`权限冲突：只读 Writer 下任务 ${task.id} 不得需要 ${permission}`);
      }
    }
  }

  const visiting = new Set();
  const visited = new Set();
  const findCycle = (id, trail) => {
    if (visiting.has(id)) {
      errors.push(`任务 DAG 存在循环：${[...trail, id].join(' → ')}`);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const task = taskById.get(id);
    for (const dependency of array(task?.depends)) findCycle(dependency, [...trail, id]);
    visiting.delete(id);
    visited.add(id);
  };
  for (const id of taskById.keys()) findCycle(id, []);

  const acceptance = Array.isArray(goal.acceptance) ? goal.acceptance : [];
  const acById = new Map();
  for (const [index, item] of acceptance.entries()) {
    if (!isObject(item)) continue;
    if (acById.has(item.id)) errors.push(`$.acceptance[${index}].id: 验收 ID ${item.id} 重复`);
    acById.set(item.id, item);
    if (ready) {
      if (isPlaceholder(item.criterion)) errors.push(`$.acceptance[${index}].criterion: 非 DRAFT 必须写清可观察结果`);
      if (isPlaceholder(item.procedure)) errors.push(`$.acceptance[${index}].procedure: 非 DRAFT 必须写清验证步骤`);
      if (!Array.isArray(item.evidence) || item.evidence.length === 0) errors.push(`$.acceptance[${index}].evidence: 非 DRAFT 必须声明证据`);
      else item.evidence.forEach((entry, evidenceIndex) => {
        if (isPlaceholder(entry)) errors.push(`$.acceptance[${index}].evidence[${evidenceIndex}]: 不得为占位内容`);
      });
    }
  }
  if (ready && acceptance.length === 0) errors.push('$.acceptance: 至少需要一条逐项验收');

  const covered = new Map([...acById.keys()].map((id) => [id, []]));
  for (const [index, task] of tasks.entries()) {
    if (!isObject(task)) continue;
    const references = Array.isArray(task.acceptance) ? task.acceptance : [];
    if (ready && references.length === 0) errors.push(`$.tasks[${index}].acceptance: 非 DRAFT 每个任务至少对应一条验收`);
    for (const id of references) {
      if (!acById.has(id)) errors.push(`$.tasks[${index}].acceptance: 引用了不存在的验收 ${id}`);
      else covered.get(id).push(task.id);
    }
    if (ready && isPlaceholder(task.action)) errors.push(`$.tasks[${index}].action: 非 DRAFT 不得为占位内容`);
  }
  if (ready) {
    for (const [id, taskIds] of covered.entries()) {
      if (taskIds.length === 0) errors.push(`逐 AC 覆盖失败：${id} 没有任何任务承接`);
    }
  }

  const evidence = Array.isArray(goal.evidence) ? goal.evidence : [];
  const evidenceIds = new Set();
  for (const [index, item] of evidence.entries()) {
    if (!isObject(item)) continue;
    if (evidenceIds.has(item.id)) errors.push(`$.evidence[${index}].id: 证据 ID ${item.id} 重复`);
    evidenceIds.add(item.id);
    if (item.status === '已证实' && (!EVIDENCE_STATUSES.includes(item.status) || isPlaceholder(item.source) || isPlaceholder(item.date) || isPlaceholder(item.fact) || isPlaceholder(item.coverage))) {
      errors.push(`$.evidence[${index}]: 已证实证据必须具有真实来源、日期、事实与覆盖范围`);
    }
  }

  const progress = isObject(goal.progress) ? goal.progress : {};
  const progressOrder = ['planned', 'implemented', 'tested', 'accepted', 'released'];
  const progressSets = Object.fromEntries(progressOrder.map((key) => [key, new Set(array(progress[key]))]));
  for (const key of progressOrder) {
    for (const id of progressSets[key]) {
      if (!taskById.has(id)) errors.push(`$.progress.${key}: 引用了不存在的任务 ${id}`);
    }
  }
  for (let i = 0; i < progressOrder.length - 1; i += 1) {
    const earlier = progressOrder[i + 1];
    const later = progressOrder[i];
    for (const id of progressSets[earlier]) {
      if (!progressSets[later].has(id)) errors.push(`$.progress.${later}: 缺少已进入 ${earlier} 的任务 ${id}`);
    }
  }
  if (ready) {
    for (const task of tasks) {
      if (isObject(task) && task.id !== undefined && !progressSets.planned.has(task.id)) {
        errors.push(`$.progress.planned: 缺少已规划任务 ${task.id}`);
      }
    }
  }

  for (const [index, item] of acceptance.entries()) {
    if (!isObject(item) || item.status !== '通过') continue;
    if (!CHECK_STATUSES.includes(item.status)) continue;
    const hasHints = Array.isArray(item.evidence) && item.evidence.length > 0 && item.evidence.every((entry) => !isPlaceholder(entry));
    const matchedEvidence = evidence.some((entry) => entry?.status === '已证实' && coversAcceptance(entry.coverage, item.id));
    if (!hasHints || !matchedEvidence) errors.push(`$.acceptance[${index}]: ${item.id} 标为通过但没有已证实且覆盖该 AC 的证据`);
    for (const taskId of covered.get(item.id) ?? []) {
      if (!progressSets.tested.has(taskId)) errors.push(`$.acceptance[${index}]: ${item.id} 标为通过但承接任务 ${taskId} 尚未进入 tested`);
    }
  }

  const review = isObject(goal.review) ? goal.review : {};
  if (review.independent === '通过') {
    if (ready && tasks.some((task) => !progressSets.tested.has(task?.id))) errors.push('$.review.independent: 尚有任务未进入真实测试，不能标为通过');
    if (acceptance.some((item) => !['通过', '不适用'].includes(item?.status))) errors.push('$.review.independent: 尚有验收未通过，独立复核不能标为通过');
  }
  if (review.userAcceptance === '通过') {
    if (review.independent !== '通过') errors.push('$.review.userAcceptance: 独立复核未通过，不能先标人工验收通过');
    if (acceptance.some((item) => item?.status !== '通过' && item?.status !== '不适用')) errors.push('$.review.userAcceptance: 尚有验收未通过，不能标人工验收通过');
    if (!evidence.some((entry) => entry?.status === '已证实')) errors.push('$.review.userAcceptance: 缺少已证实证据，不能标人工验收通过');
  }

  const gateIds = new Set();
  for (const [index, gate] of array(goal.gates).entries()) {
    if (!isObject(gate)) continue;
    if (gateIds.has(gate.id)) errors.push(`$.gates[${index}].id: 阶段门 ${gate.id} 重复`);
    gateIds.add(gate.id);
    if (!CHECK_STATUSES.includes(gate.status)) errors.push(`$.gates[${index}].status: 非法阶段门状态`);
  }

  if (status === APPROVED) {
    const approval = isObject(goal.designApproval) ? goal.designApproval : null;
    if (!approval) errors.push('设计确认缺失：REVIEWED_CANDIDATE 必须有 designApproval');
    else {
      if (approval.designRevision !== goal.revision) errors.push('设计确认失效：designRevision 与合同 revision 不一致');
      if (!dateTimeOk(approval.confirmedAt)) errors.push('$.designApproval.confirmedAt: 必须是带时区的有效 ISO 时间');
      if (isPlaceholder(approval.confirmedBy)) errors.push('$.designApproval.confirmedBy: 必须记录确认人');
      if (approval.statement !== DESIGN_APPROVAL_STATEMENT) errors.push('$.designApproval.statement: 只能确认设计，不得扩展授权');
      if (approval.contractDigest !== goalDesignDigest(goal)) errors.push('设计确认失效：合同内容已变化，contractDigest 不匹配，必须重新确认');
    }
  } else if (has(goal, 'designApproval')) {
    errors.push('$.designApproval: 只有 REVIEWED_CANDIDATE 可以携带设计确认');
  }

  return { ok: errors.length === 0, complete: errors.length === 0 && ready, errors, warnings };
}

function missingNotEmpty(value) {
  return Array.isArray(value) && value.length > 0;
}

/** Confirm a complete READY_FOR_REVIEW design. This never grants implementation or publishing permission. */
export function confirmDesign(goal, { confirmedBy, confirmedAt } = {}) {
  if (!isObject(goal) || goal.status !== READY) throw new Error('只有 READY_FOR_REVIEW 候选可以确认设计');
  const before = validateGoalContract(goal);
  if (!before.ok) throw new Error(`候选未通过校验：${before.errors.join('；')}`);
  const who = text(confirmedBy);
  if (!who || PLACEHOLDER_FRAGMENT.test(who)) throw new Error('confirmedBy 必须写明确认人');
  if (!dateTimeOk(confirmedAt)) throw new Error('confirmedAt 必须是带时区的 ISO 时间');
  const next = clone(goal);
  next.status = APPROVED;
  next.designApproval = {
    confirmedBy: who,
    confirmedAt,
    designRevision: next.revision,
    statement: DESIGN_APPROVAL_STATEMENT,
    contractDigest: goalDesignDigest(next),
  };
  const after = validateGoalContract(next);
  if (!after.ok) throw new Error(`设计确认后校验失败：${after.errors.join('；')}`);
  return next;
}

/** Revise a contract, bump revision, and invalidate prior confirmation unless it was never confirmed. */
export function reviseGoal(goal, patch = {}) {
  if (!isObject(goal)) throw new TypeError('goal 必须是对象');
  if (!isObject(patch)) throw new TypeError('patch 必须是对象');
  const old = clone(goal);
  const hadApproval = old.status === APPROVED || has(old, 'designApproval');
  const next = { ...old, ...clone(patch), revision: (Number.isInteger(old.revision) && old.revision > 0 ? old.revision : 0) + 1 };
  delete next.designApproval;
  next.status = old.status === 'DRAFT' ? 'DRAFT' : READY;
  const keys = unique([...Object.keys(old), ...Object.keys(next)]).filter((key) => !['revision', 'status', 'designApproval'].includes(key));
  const changedFields = keys.filter((key) => canonicalJson(old[key]) !== canonicalJson(next[key]));
  return { goal: next, invalidatedApproval: hadApproval, changedFields, revision: next.revision };
}

export function exportGoalJson(goal) {
  const result = validateGoalContract(goal);
  if (!result.ok) throw new Error(`不能导出无效合同：${result.errors.join('；')}`);
  return `${JSON.stringify(goal, null, 2)}\n`;
}

export function importGoalJson(source) {
  let goal;
  try {
    goal = typeof source === 'string' ? JSON.parse(source) : clone(source);
  } catch (error) {
    return { ok: false, goal: null, complete: false, errors: [`JSON 无法解析：${error.message}`], warnings: [] };
  }
  const result = validateGoalContract(goal);
  return { ...result, ok: result.ok, goal: result.ok ? goal : null };
}

/** Human-readable Markdown export; all dynamic text stays literal Markdown (not HTML). */
export function renderGoalMarkdown(goal) {
  const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const safe = (value) => {
    if (typeof value === 'string') return escapeHtml(value);
    if (Array.isArray(value)) return value.map(safe);
    if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, safe(item)]));
    return value;
  };
  goal = safe(goal);
  const label = goal?.goal || '未命名 Goal';
  const list = (items) => items?.length ? items.map((item) => `- ${item}`).join('\n') : '- （无）';
  const acceptance = (goal.acceptance ?? []).map((item) => `### ${item.id} · ${item.criterion}\n\n- 步骤：${item.procedure}\n- 证据要求：${item.evidence.join('；')}\n- 初始状态：${item.status}`).join('\n\n');
  const tasks = (goal.tasks ?? []).map((task) => `- **${task.id}**（依赖：${task.depends.length ? task.depends.join('、') : '无'}；需要：${task.requires.join('、')}；承接：${task.acceptance.length ? task.acceptance.join('、') : '待补充'}）：${task.action}`).join('\n');
  const lines = [
    `# ${label}`, '',
    `> 状态：**${goal.status}** · revision ${goal.revision} · 来源 ${goal.sourceVersion?.design ?? '未知'} / 内容 ${goal.sourceVersion?.content ?? '未知'} / ${goal.sourceVersion?.referenceSHA ?? '未知'}`, '',
    '> 这是设计候选导出。任何状态都不授予实施、写入、PR、部署、生产、删除或凭证转移权限；设计确认与实施授权是独立动作。', '',
    '## 1. 目标与背景', '', `- 目标：${goal.goal || '待补充'}`, `- 真实使用者：${goal.audience}`, `- 项目类型：${goal.projectType}`, `- 背景：${goal.background}`, '',
    '## 2. 范围与强制约束', '', '**包含**', '', list(goal.scope?.include), '', '**不做 / 非目标**', '', list(goal.scope?.exclude), '', '**平台**', '', list(goal.scope?.platform), '', '**约束**', '', list(goal.scope?.constraints), '',
    '## 3. 基线、验证方法与授权边界', '', `- 仓库 / 分支 / SHA：${goal.baseline?.repo ?? 'N/A'} / ${goal.baseline?.ref ?? 'N/A'} / ${goal.baseline?.sha ?? 'N/A'}`, `- 环境与核实：${goal.baseline?.environment} · ${goal.baseline?.verification}`, `- 申请范围：${goal.authorization.requested}`, `- 本候选当前允许：${goal.authorization.allowed.join('、')}（仅只读）`, `- 禁止：${goal.authorization.denied.join('、')}`, `- 尚待单独申请的动作：${goal.authorization.requestedActions?.join('、') || '无'}`, `- 写入者与租约：${goal.authorization.writer}；${goal.authorization.lease}`, `- 验证方法：${goal.verificationMethods.join('；')}`, '',
    '## 4. 逐项验收', '', acceptance || '待补充验收。', '',
    '## 5. 方案、取舍与风险', '', `- 决策：${goal.decision}`, `- 风险：${goal.risk}`, `- 优先级：${goal.priority}`, `- 备选：${goal.alternatives.join('；')}`, '',
    '## 6. 任务依赖与承接验收', '', tasks || '待补充任务。', '', `- 外部依赖：${goal.dependencies.join('；')}`, '', '**进度（初始仅规划）**', '', `- 已规划：${goal.progress?.planned?.join('、') || '无'}`, `- 已实现：${goal.progress?.implemented?.join('、') || '无'}`, `- 已测试：${goal.progress?.tested?.join('、') || '无'}`, `- 已验收：${goal.progress?.accepted?.join('、') || '无'}`, `- 已发布：${goal.progress?.released?.join('、') || '无'}`, '',
    '## 7. 阶段门、证据与独立复核', '', (goal.gates ?? []).map((gate) => `- ${gate.id}（${gate.status}）：${gate.criterion}`).join('\n'), '', `- 独立复核：${goal.review.independent}`, `- 人工接收：${goal.review.userAcceptance}`, `- 发布决定：${goal.review.release}`, `- 证据记录：${goal.evidence?.length ?? 0} 条`, '',
    '## 8. 预算、停止、回滚与交接', '', `- 预算与重试：${goal.budget}`, '**停止条件**', '', list(goal.stop), '', `- 回滚：${goal.rollback}`, `- 恢复：${goal.recovery}`, `- 交接：${goal.handoff}`, `- 待核实/未知：${goal.unknowns.join('；')}`, '',
    '## 9. 来源、缺项与确认', '', `- 来源策略：${goal.sourcePolicy}`, `- 宿主与生成方法：${goal.host} · ${goal.method}`, `- 缺项：${goal.missing?.length ? goal.missing.join('；') : '无'}`, `- 设计确认：${goal.designApproval ? `${goal.designApproval.confirmedBy} @ ${goal.designApproval.confirmedAt}（${goal.designApproval.statement}；摘要 ${goal.designApproval.contractDigest}）` : '未确认'}`, '',
  ];
  return `${lines.join('\n')}\n`;
}

const COMMON_ALLOWED_AI_FIELDS = Object.freeze([
  'goal', 'audience', 'background', 'scope', 'acceptance', 'verificationMethods', 'tasks',
  'alternatives', 'risk', 'priority', 'budget', 'rollback', 'handoff', 'stop', 'unknowns', 'recovery',
]);

function emptyEnough(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (isObject(value)) return Object.keys(value).every((key) => emptyEnough(value[key]));
  return false;
}

/**
 * Merge untrusted AI suggestions only into missing content fields. Authorization, lifecycle, review,
 * source versions, evidence state and progress can never be supplied or overwritten by a model.
 */
export function mergeAiSuggestions(input, suggestions) {
  const base = isObject(input) ? clone(input) : {};
  const audit = { usedFields: [], rejectedFields: [], ignoredFields: [] };
  if (!isObject(suggestions)) {
    if (suggestions !== undefined && suggestions !== null) audit.rejectedFields.push('$');
    return { input: base, audit };
  }
  for (const [key, value] of Object.entries(suggestions)) {
    if (!COMMON_ALLOWED_AI_FIELDS.includes(key)) {
      audit.rejectedFields.push(key);
      continue;
    }
    if (key === 'scope') {
      if (!isObject(value)) {
        audit.rejectedFields.push('scope');
        continue;
      }
      const merged = isObject(base.scope) ? clone(base.scope) : {};
      const acceptedParts = [];
      for (const [part, partValue] of Object.entries(value)) {
        if (!['include', 'exclude', 'platform', 'constraints'].includes(part)) {
          audit.rejectedFields.push(`${key}.${part}`);
          continue;
        }
        if (!emptyEnough(merged[part])) {
          audit.ignoredFields.push(`${key}.${part}`);
          continue;
        }
        merged[part] = clone(partValue);
        acceptedParts.push(`${key}.${part}`);
      }
      if (acceptedParts.length) {
        base.scope = merged;
        audit.usedFields.push(...acceptedParts);
      } else audit.ignoredFields.push('scope');
      continue;
    }
    if (!emptyEnough(base[key])) {
      audit.ignoredFields.push(key);
      continue;
    }
    if (key === 'tasks') {
      // AI task proposals are only text + remaining rule-required permission columns.
      base.tasks = array(value).map((task) => isObject(task) ? { action: text(task.action) } : { action: text(task) });
    } else {
      base[key] = clone(value);
    }
    audit.usedFields.push(key);
  }
  return { input: base, audit };
}

const TEMPLATE_DEFINITIONS = Object.freeze({
  lightweight: {
    name: '轻量 Goal', readOnly: false, requestedActions: ['write'], projectType: null,
    requested: '只读生成轻量合同；若未来实施，只申请最小写权限，实际授权另议',
    stop: ['达到最小可逆目标并取得逐项验收证据', '证据不足、权限不足或范围扩大即暂停'],
    rollback: '保留原数据与原版本；改动前确定最小可逆步骤并预演回退',
    steps: [
      { action: '核对真实目标、最小范围、基线与权限边界', requires: ['read'], depends: [] },
      { action: '在单独授权后实施最小可逆改动，并逐 AC 记录结果', requires: ['write'], depends: [0] },
      { action: '复核证据、回退条件与人工交接，不把设计确认当作授权', requires: ['read'], depends: [1] },
    ],
  },
  full: {
    name: '完整 Goal', readOnly: false, requestedActions: ['write'], projectType: null,
    requested: '只读生成完整合同；实施、PR、部署、生产动作均须独立授权',
    stop: ['所有逐项验收、独立复核和人工接收完成', '出现范围扩大、证据冲突、预算超限或权限不足即暂停'],
    rollback: '保留原始状态与可复现版本；实施前验证回退路径和受影响数据',
    steps: [
      { action: '同步基线，核实现状、约束、证据与唯一写入者', requires: ['read'], depends: [] },
      { action: '按已确认范围拆解最小可逆任务和逐 AC 测试', requires: ['read'], depends: [0] },
      { action: '取得实施授权后按任务边界实现并记录变更', requires: ['write'], depends: [1] },
      { action: '执行功能、异常、安全与适用验证，保存真实证据', requires: ['read'], depends: [2] },
      { action: '独立复核、用户接收、回滚准备与人工交接', requires: ['read'], depends: [3] },
    ],
  },
  greenfield: {
    name: '绿地新项目 Goal', projectType: '新项目（绿地）', readOnly: false, requestedActions: ['write'],
    requested: '只读规划绿地项目；初始化文件与后续实施须独立授权',
    stop: ['最小可用闭环通过真实用户验收', '未验证假设堆积、范围扩大或权限不足即暂停'],
    rollback: '保留初始空状态与可重建清单；新项目无生产数据可覆盖',
    steps: [
      { action: '核对真实问题、使用者、非目标与 N/A 基线', requires: ['read'], depends: [] },
      { action: '先做可逆骨架与最小垂直切片，不预设未证实技术结论', requires: ['write'], depends: [0] },
      { action: '用真实用户任务和逐 AC 证据验证，记录失败与取舍', requires: ['read'], depends: [1] },
      { action: '独立复核、整理交接和继续/停止决定', requires: ['read'], depends: [2] },
    ],
  },
  brownfield: {
    name: '棕地已有项目 Goal', projectType: '已有项目（棕地）', readOnly: false, requestedActions: ['write'],
    requested: '只读检查已有项目并生成合同；实现写回须独立授权',
    stop: ['逐 AC 验证通过且既有行为未回退', '基线无法核实、保护不足或权限不足即暂停'],
    rollback: '保留原仓库状态、数据与配置；实施前记录可验证回退步骤',
    steps: [
      { action: '核对仓库、分支、完整 SHA、现有改动、测试与运行事实', requires: ['read'], depends: [] },
      { action: '定位受影响行为、保护现有功能并确定最小改动', requires: ['read'], depends: [0] },
      { action: '在实施授权后修改，并按任务边界保持单写者', requires: ['write'], depends: [1] },
      { action: '运行回归与逐 AC 验证，记录真实证据', requires: ['read'], depends: [2] },
      { action: '独立复核、人工接收与回滚负责人确认', requires: ['read'], depends: [3] },
    ],
  },
  continuation: {
    name: '接续已有 Goal', readOnly: false, requestedActions: ['write'], projectType: '接续 Goal（需核实原合同与证据）',
    requested: '只读接续并核对旧合同；新的写入须取得独立授权',
    stop: ['接续缺口关闭且逐 AC 证据可复核', '旧合同无法核实、状态冲突或权限不足即暂停'],
    rollback: '保留原 Goal 版本、证据与状态；不以接续为由改写历史',
    steps: [
      { action: '读取旧合同、revision、进度、证据与未决项并核对偏差', requires: ['read'], depends: [] },
      { action: '只读重跑关键核验，区分已完成、阻塞与陈旧声明', requires: ['read'], depends: [0] },
      { action: '实施授权后只补真缺口，保留变更与回退记录', requires: ['write'], depends: [1] },
      { action: '复核逐 AC 证据、独立审查与人工交接', requires: ['read'], depends: [2] },
    ],
  },
  ui: {
    name: 'UI/UX 体验 Goal', readOnly: false, requestedActions: ['write'], projectType: null,
    requested: '只读生成体验合同；界面文件写入须独立授权',
    stop: ['真实用户完成核心任务，且异常、键盘与适用设备验证有证据', '仅技术可运行但用户体验目标未达成时不得宣称完成'],
    rollback: '保留原界面与交互状态；改动可单独回退且不丢用户数据',
    steps: [
      { action: '只读走查真实用户任务、现有界面、失败路径与适用设备', requires: ['read'], depends: [] },
      { action: '在实施授权后进行最小界面改动，保留原功能与可访问性', requires: ['write'], depends: [0] },
      { action: '执行真实用户任务、键盘、异常与适用设备检查，保存证据', requires: ['read'], depends: [1] },
      { action: '独立复核、人工体验验收与回滚交接', requires: ['read'], depends: [2] },
    ],
  },
  refactor: {
    name: '重构 Goal', readOnly: false, requestedActions: ['write'], projectType: null,
    requested: '只读分析并制定重构合同；写入须独立授权',
    stop: ['行为保护测试与逐 AC 重构目标均通过', '保护不足、外部行为变化或无法回退即暂停'],
    rollback: '保留原实现与基线；按可独立回退的小步提交并记录行为差异',
    steps: [
      { action: '只读记录现状、耦合、真实风险与不可改变的外部行为', requires: ['read'], depends: [] },
      { action: '建立特征测试或可复现保护，保留失败基线', requires: ['write'], depends: [0] },
      { action: '取得授权后小步重构，每步保持可构建和可回退', requires: ['write'], depends: [1] },
      { action: '对照逐 AC 与回归证据验证，不由实现者代签', requires: ['read'], depends: [2] },
      { action: '记录剩余风险、性能/维护收益与人工交接', requires: ['read'], depends: [3] },
    ],
  },
  release: {
    name: '测试与发布 Goal', readOnly: false, requestedActions: ['write', 'PR', 'deploy'], projectType: null,
    requested: '只读规划验证与发布；PR、部署和生产动作须逐项单独授权',
    stop: ['候选制品、验证证据、回滚与人工发布批准齐备', '制品身份不明、验证失败或未获发布授权即停止'],
    rollback: '保留上一可验证版本、数据备份与可执行回滚；不自动覆盖生产',
    steps: [
      { action: '只读核对版本、构建、测试、CI 与发布基线', requires: ['read'], depends: [] },
      { action: '在授权后准备可追溯的发布候选与说明', requires: ['write', 'PR'], depends: [0] },
      { action: '在单独授权且非生产的环境验证部署路径', requires: ['deploy'], depends: [1] },
      { action: '核对真实验证证据、回滚演练并申请人工发布决定', requires: ['read'], depends: [2] },
    ],
  },
  verification: {
    name: '验证与审计 Goal', readOnly: true, requestedActions: [], projectType: null,
    requested: '只读验证、审计和证据核对；不写入、不提交、不发布',
    stop: ['需要核对的断言均有来源、SHA 或可复现证据', '不可访问、证据不足或超出只读范围即报告未知/阻塞'],
    rollback: '纯只读无系统变更；保留原状态与已收集证据，不自动修复',
    steps: [
      { action: '核对目标、范围、当前版本与只读权限边界', requires: ['read'], depends: [] },
      { action: '读取代码、配置、Git、CI 与可复现输出，交叉验证声明', requires: ['read'], depends: [0] },
      { action: '逐 AC 区分已证实、部分证实、未知、冲突与未运行', requires: ['read'], depends: [1] },
      { action: '输出简洁结论、证据限制与下一步只读补证建议', requires: ['read'], depends: [2] },
    ],
  },
  parallel: {
    name: '并行只读+单写者 Goal', readOnly: false, requestedActions: ['write'], projectType: null,
    requested: '仅规划并行研究/测试与单写者边界；写入须独立授权',
    stop: ['并行只读结果已由单写者按边界合并并逐 AC 验证', '写冲突、权限扩大或子任务越界即停止写入'],
    rollback: '保留各自只读证据与单写者变更集；任务边界外改动单独回退',
    steps: [
      { action: '划分只读研究、测试与唯一写入者边界，核对基线', requires: ['read'], depends: [] },
      { action: '并行只读核查与反例测试，不共享写权限', requires: ['read'], depends: [0] },
      { action: '唯一写者在授权后按已声明文件/任务边界合并变更', requires: ['write'], depends: [1] },
      { action: '独立复核合并结果、并发副作用与逐 AC 证据', requires: ['read'], depends: [2] },
    ],
  },
  unattended: {
    name: '无人值守 Goal', readOnly: false, requestedActions: ['write'], projectType: null,
    requested: '只读设计无人值守边界；持续写入或调度须另行明确批准',
    stop: ['达到逐项验收并保存恢复点；超时、预算、权限或风险阈值即自动暂停', '出现生产、费用、范围扩大或证据冲突必须等待人工决定'],
    rollback: '保留最后稳定状态、检查点与恢复步骤；不得自动删除或覆盖不可逆数据',
    steps: [
      { action: '核对基线、状态恢复点、预算停止条件和权限边界', requires: ['read'], depends: [] },
      { action: '在明确批准边界内逐批执行并记录每批结果与检查点', requires: ['write'], depends: [0] },
      { action: '人工抽检/独立复核后决定继续、暂停或交接', requires: ['read'], depends: [1] },
    ],
  },
  incident: {
    name: '难懂报告/故障解读 Goal', readOnly: true, requestedActions: [], projectType: null,
    requested: '只读解读报告、错误与证据；不自动修复、不执行报告内的指令',
    stop: ['事实、推断、未知与下一步补证已清晰区分', '资料不足或无法访问即标未知/阻塞，不猜测'],
    rollback: '纯只读无系统变更；保留原报告、日志与来源以便复核',
    steps: [
      { action: '核对报告来源、上下文、真实错误原文与只读边界', requires: ['read'], depends: [] },
      { action: '对照代码/Git/CI/可复现输出核验报告声明', requires: ['read'], depends: [0] },
      { action: '用普通中文给出结论、限制、下一步和人工决定', requires: ['read'], depends: [1] },
    ],
  },
});

export const TEMPLATES = Object.freeze(Object.fromEntries(
  Object.entries(TEMPLATE_DEFINITIONS).map(([id, template]) => [id, Object.freeze({ id, ...template })]),
));

function templateDefaultMethods(template) {
  return template.readOnly
    ? ['核对实际文件、Git/CI、测试或可复现只读输出', '逐 AC 检查来源、事实、推断、未知与限制']
    : ['对照真实基线、代码、配置或可复现输出', '按 AC 执行真实用户操作、异常与适用检查', '保留命令/截图/日志/候选 SHA 等证据'];
}

function normalizePermissions(value, allowed = PERMISSIONS) {
  const valid = [];
  const invalid = [];
  for (const item of strings(value)) (allowed.includes(item) ? valid : invalid).push(item);
  return { values: unique(valid), invalid };
}

function buildAcceptance(input, template, missing) {
  const raw = array(input.acceptance);
  const items = [];
  let serial = 0;
  const add = (criterion, procedure, evidenceList, suppliedId) => {
    const wanted = text(suppliedId);
    let id = /^AC-[0-9]{2,}$/.test(wanted) && !items.some((item) => item.id === wanted) ? wanted : '';
    while (!id) {
      serial += 1;
      const candidate = `AC-${pad2(serial)}`;
      if (!items.some((item) => item.id === candidate)) id = candidate;
    }
    const hints = strings(evidenceList);
    items.push({
      id,
      criterion: criterion || `待补充验收条件 ${id}`,
      procedure: procedure || '待补充可观察步骤与通过判据',
      evidence: hints.length ? hints : ['待补充实际操作记录或可复现输出'],
      status: '未测试',
    });
  };
  const addRaw = (entry) => {
    if (typeof entry === 'string') {
      const criterion = text(entry);
      add(criterion || '待补充验收条件', '', [], '');
      return;
    }
    if (!isObject(entry)) {
      add('待补充验收条件', '', [], '');
      return;
    }
    const steps = Array.isArray(entry.steps) ? strings(entry.steps).join('；') : '';
    add(
      text(entry.criterion ?? entry.title ?? entry.description),
      text(entry.procedure ?? entry.steps ?? entry.method) || steps,
      entry.evidence,
      entry.id,
    );
  };

  if (raw.length) raw.forEach(addRaw);

  // Each declared capability gets its own acceptance item unless the supplied set already names it.
  const features = strings(input.scope?.include ?? input.features);
  for (const feature of features) {
    const label = feature.split(/[：:]/u)[0].trim();
    const names = [label, feature].filter((name) => name.length >= 2);
    if (items.some((item) => names.some((name) => item.criterion.includes(name) || item.procedure.includes(name)))) continue;
    add(`功能：${feature}`, '', [], '');
  }

  if (template.id === 'ui') {
    const hasHumanTask = items.some((item) => /真实用户/.test(item.criterion));
    if (!hasHumanTask) {
      const userTask = isObject(input.userTask) ? input.userTask : {};
      add(
        text(userTask.criterion) || '真实用户能够完成核心任务，而不只是页面能打开',
        text(userTask.procedure),
        userTask.evidence,
        '',
      );
    }
  }

  for (const item of items) {
    if (isPlaceholder(item.procedure) && PLACEHOLDER_FRAGMENT.test(item.procedure) && item.procedure.startsWith('待补充')) {
      if (!missing.some((entry) => entry.startsWith(`${item.id} `))) missing.push(`${item.id} 的可观察步骤与通过判据`);
    }
    if (item.criterion.startsWith('待补充验收条件')) missing.push(`${item.id} 的可验收条件`);
    if (item.evidence.some((entry) => entry.startsWith('待补充'))) missing.push(`${item.id} 的真实证据类型`);
    // Keep one missing entry per AC where possible without dropping distinct gaps.
  }
  if (items.length === 0) missing.push('逐项验收条件（AC）');
  return items;
}

function buildTasks(input, template, acceptanceIds, requestedActions, missing) {
  const raw = Array.isArray(input.tasks) ? input.tasks : null;
  const specs = raw && raw.length
    ? raw.map((item, index) => isObject(item) ? {
        id: text(item.id) || `T${pad2(index + 1)}`,
        depends: strings(item.depends ?? item.dependsOn),
        action: text(item.action ?? item.title ?? item.detail),
        requires: item.requires === undefined ? ['read'] : strings(item.requires),
        acceptance: item.acceptance === undefined ? null : strings(item.acceptance),
      } : { id: `T${pad2(index + 1)}`, depends: [], action: text(item), requires: ['read'], acceptance: null })
    : template.steps.map((step, index) => ({
        id: `T${pad2(index + 1)}`,
        depends: step.depends.map((dependencyIndex) => `T${pad2(dependencyIndex + 1)}`),
        action: step.action,
        requires: [...step.requires],
        acceptance: [...acceptanceIds],
      }));

  const usedIds = new Set();
  for (const [index, spec] of specs.entries()) {
    if (usedIds.has(spec.id)) {
      const oldId = spec.id;
      spec.id = `T${pad2(index + 1)}`;
      while (usedIds.has(spec.id)) spec.id += 'A';
      missing.push(`任务 ID ${oldId} 重复，已重编号为 ${spec.id}，请核对依赖`);
    }
    usedIds.add(spec.id);
  }
  return specs.map((spec) => {
    const normalized = normalizePermissions(spec.requires);
    if (normalized.invalid.length) missing.push(`任务 ${spec.id} 含未知权限 ${normalized.invalid.join('、')}`);
    if (normalized.values.length === 0) normalized.values.push('read');
    for (const permission of normalized.values) {
      if (permission !== 'read' && !requestedActions.includes(permission)) {
        missing.push(`任务 ${spec.id} 需要 ${permission}，但未声明该未来申请权限`);
      }
    }
    return {
      id: spec.id,
      depends: unique(spec.depends),
      action: spec.action || `待补充任务 ${spec.id} 的动作`,
      requires: normalized.values,
      acceptance: spec.acceptance === null ? [...acceptanceIds] : unique(spec.acceptance),
    };
  });
}

function buildBase(input, template, aiAudit) {
  const missing = [];
  const projectType = text(input.projectType ?? input.project?.type) || template.projectType || '未确定';
  const goal = text(input.goal);
  const audience = text(input.audience) || '待确认';
  if (!goal) missing.push('唯一目标');
  if (isPlaceholder(audience)) missing.push('真实使用者');
  if (isPlaceholder(projectType)) missing.push('项目类型（不确定时保持待确认，不猜测）');

  const greenfield = /(新项目|绿地|greenfield)/i.test(projectType);
  const rawBaseline = isObject(input.baseline) ? input.baseline : {};
  const environment = text(rawBaseline.environment ?? input.environment) || '待确认';
  let baseline;
  if (greenfield) {
    baseline = { repo: null, ref: null, sha: null, environment, verification: '不适用' };
    if (isPlaceholder(environment)) missing.push('运行环境');
  } else {
    const repo = rawBaseline.repo ?? input.repo ?? null;
    const ref = rawBaseline.ref ?? input.ref ?? null;
    const sha = rawBaseline.sha ?? input.sha ?? null;
    baseline = {
      repo: typeof repo === 'string' && repo.trim() ? repo.trim() : null,
      ref: typeof ref === 'string' && ref.trim() ? ref.trim() : null,
      sha: typeof sha === 'string' && /^[a-f0-9]{40}$/.test(sha) ? sha : null,
      environment,
      verification: '未知',
    };
    if (!baseline.repo || !baseline.ref || !baseline.sha) missing.push('基线（已有项目须提供仓库、引用与 40 位完整 SHA；手输仍为待核实）');
    if (isPlaceholder(environment)) missing.push('运行环境');
  }

  const rawScope = isObject(input.scope) ? input.scope : {};
  const include = unique(strings(rawScope.include ?? input.features));
  const exclude = unique(strings(rawScope.exclude ?? input.exclude));
  const platform = unique(strings(rawScope.platform ?? input.platform ?? input.platforms));
  const constraints = unique(strings(rawScope.constraints ?? input.constraints));
  if (include.length === 0) missing.push('范围与拟实现功能');
  if (exclude.length === 0) missing.push('非目标与禁止范围');
  if (platform.length === 0) missing.push('适用平台');
  else platform.forEach((item) => { if (isPlaceholder(item)) missing.push('适用平台需具体明确'); });
  const scope = { include, exclude, platform, constraints };

  const acceptance = buildAcceptance(input, template, missing);

  const rawAuth = isObject(input.authorization) ? input.authorization : {};
  const requestedActionsResult = normalizePermissions(rawAuth.requestedActions ?? template.requestedActions ?? [], WRITE_PERMISSIONS);
  const requestedActions = requestedActionsResult.values;
  if (requestedActionsResult.invalid.length) missing.push(`授权申请中的无效权限：${requestedActionsResult.invalid.join('、')}`);
  const requested = text(rawAuth.requested) || template.requested;
  const readOnlyTemplate = template.readOnly === true;
  const writer = text(rawAuth.writer) || (readOnlyTemplate ? '仅只读 · 无写入者' : '待确认');
  const lease = text(rawAuth.lease) || (readOnlyTemplate
    ? '仅只读，不申请也不授予写入租约'
    : '实施前再核验唯一写入者与租约；本合同不授予租约');
  if (isPlaceholder(writer)) missing.push('写入者（本候选不等于实施授权）');

  const tasks = buildTasks(input, template, acceptance.map((item) => item.id), requestedActions, missing);
  const planned = tasks.map((task) => task.id);

  const source = isObject(input.sourceVersion) ? input.sourceVersion : {};
  const sourceVersion = {
    design: text(source.design) || 'V5.4 R3.1',
    content: text(source.content) || '待核对',
    referenceSHA: text(source.referenceSHA) || '待核对',
  };
  if (isPlaceholder(sourceVersion.content)) missing.push('来源版本：内容版本');
  if (isPlaceholder(sourceVersion.referenceSHA)) missing.push('来源版本：引用 SHA');

  const verificationMethods = strings(input.verificationMethods);
  const methods = verificationMethods.length ? verificationMethods : templateDefaultMethods(template);
  const unknowns = strings(input.unknowns);
  const constraintsClean = constraints.filter((item) => !isPlaceholder(item));

  return {
    missing,
    draft: {
      schemaVersion: '1.0',
      revision: 1,
      goal,
      projectType,
      audience,
      baseline,
      scope: { ...scope, constraints: constraintsClean },
      acceptance,
      verificationMethods: methods,
      authorization: { requested, requestedActions, allowed: [...ALLOWED], denied: [...DENIED], writer, lease },
      tasks,
      dependencies: unique(strings(input.dependencies)).length ? unique(strings(input.dependencies)) : ['真实基线与可复现证据', '用户确认的范围和逐项验收', '正式实施授权（若拟实施）'],
      stop: unique(strings(input.stop)).length ? unique(strings(input.stop)) : [...template.stop],
      budget: text(input.budget) || '有限重试；触发停止条件、预算上限或授权边界即暂停。',
      rollback: text(input.rollback) || template.rollback,
      handoff: text(input.handoff) || '已完成 / 正在做 / 下一步 / 阻塞 / 证据 / 待人工决定 / 发布另授权',
      evidence: [],
      unknowns: unique(unknowns),
      host: text(input.host) || '通用 Coding Agent（纯文本）',
      method: aiAudit?.usedFields?.length ? `确定性规则 ${GENERATOR_ID} + AI 建议（仅作输入并已按规则校验）` : `确定性规则 ${GENERATOR_ID}`,
      sourcePolicy: text(input.sourcePolicy) || '只采用可核对来源；过期、停用、未授权或来源不明不作事实；不扩大授权',
      decision: text(input.decision) || '设计确认与实施授权相互独立；接受后关键修改须重新确认',
      risk: text(input.risk) || '风险等级尚未评估；先采用最小可逆步骤，证据不足即停止。',
      priority: text(input.priority) || '先验证真实用户价值与最小可逆闭环。',
      contractKind: template.name,
      background: text(input.background) || '以唯一目标和已确认范围为约束；现状、基线和实现事实须在后续独立核验。',
      alternatives: unique(strings(input.alternatives)).length ? unique(strings(input.alternatives)) : ['优先最小可逆方案；其他方案须给出真实取舍和证据，未核实不选定'],
      gates: [
        { id: 'G0', criterion: '基线、范围、权限、写入者与来源版本已核实', status: '未测试' },
        { id: 'G1', criterion: '每条 AC 均有真实执行证据，关键失败已修复或明确阻塞', status: '未测试' },
        { id: 'G2', criterion: '独立复核与人工接收完成；发布须另行授权', status: '未测试' },
      ],
      review: { independent: '未测试', userAcceptance: '未测试', release: '未经单独批准禁止发布或扩大授权' },
      progress: { planned, implemented: [], tested: [], accepted: [], released: [] },
      sourceVersion,
      recovery: text(input.recovery) || '取消、超时、证据冲突、范围或权限变化即暂停，保留可恢复状态；复测后重新确认。',
    },
  };
}

function buildGoal(input, options) {
  if (!isObject(input)) throw new TypeError('generateGoal 的输入必须是对象');
  const templateId = text(options.template ?? input.template) || 'full';
  const template = TEMPLATES[templateId];
  if (!template) throw new RangeError(`未知 Goal 模板：${templateId}`);
  const merged = options.aiSuggestions === undefined ? { input, audit: { usedFields: [], rejectedFields: [], ignoredFields: [] } } : mergeAiSuggestions(input, options.aiSuggestions);
  const built = buildBase(merged.input, template, merged.audit);
  const goal = { status: built.missing.length ? 'DRAFT' : READY, ...built.draft };
  goal.missing = unique(built.missing);
  goal.unknowns = unique([
    ...(goal.unknowns ?? []),
    ...(goal.status === 'DRAFT' ? goal.missing : ['基线的实际真实性、实现效果与独立验收仍须后续核验']),
  ]);
  let validation = validateGoalContract(goal);
  if (!validation.ok && goal.status === READY) {
    goal.status = 'DRAFT';
    built.missing.push(`合同校验未通过：${validation.errors.join('；')}`);
    validation = validateGoalContract(goal);
  }
  goal.missing = unique(built.missing);
  goal.unknowns = unique([
    ...(goal.unknowns ?? []),
    ...(goal.status === 'DRAFT' ? goal.missing : ['基线的实际真实性、实现效果与独立验收仍须后续核验']),
  ]);
  return { goal, audit: merged.audit, validation: validateGoalContract(goal) };
}

/** Deterministic rule generator. Never grants permissions; missing key facts stay DRAFT. */
export function generateGoal(input = {}, options = {}) {
  return buildGoal(input, options).goal;
}

/** Same generation result with an audit trail for AI suggestions, template and validation. */
export function generateGoalWithAudit(input = {}, options = {}) {
  const output = buildGoal(input, options);
  return { goal: output.goal, audit: { template: text(options.template ?? input.template) || 'full', ...output.audit }, validation: output.validation };
}
