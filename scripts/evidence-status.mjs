import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const DEFAULT_SCHEMA_PATH = fileURLToPath(new URL('../docs/ui-ux-v5.4-r3.1/R31-04-evidence-status.schema.json', import.meta.url));

export const STATUS_ENUMS = Object.freeze({
  evidence: Object.freeze(['已证实', '部分证实', '未知', '存在冲突']),
  verification: Object.freeze(['通过', '失败', '未测试', '阻塞', '不适用']),
  knowledge: Object.freeze(['候选', '已审核', '已发布', '已淘汰']),
  runtime: Object.freeze(['未连接', '连接中', '已连接', '异常', '演示'])
});
export const FACT_TYPES = Object.freeze([
  'repository-file', 'test', 'ci-run', 'github-issue', 'pull-request', 'runtime-probe', 'user-report'
]);
export const TEST_OUTCOMES = Object.freeze(['passed', 'failed', 'blocked', 'not-run']);
export const UNKNOWN_REASONS = Object.freeze(['未读', '无权限', '读取失败', '超出范围', '无法验证']);
export const CI_STATUSES = Object.freeze(['success', 'failure', 'pending', 'not-run', 'unavailable']);
export const INFERENCE_METHODS = Object.freeze(['rule', 'semantic']);

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isSha = (value) => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const isTimestamp = (value) => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
  && Number.isFinite(Date.parse(value));
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const cloneJson = (value) => JSON.parse(JSON.stringify(value));
const fail = (path, message) => { throw new Error(`evidence-status: ${path}: ${message}`); };
const ensure = (condition, path, message) => { if (!condition) fail(path, message); };

function exactKeys(object, keys, path) {
  ensure(isObject(object), path, 'must be an object');
  const actual = Object.keys(object).sort();
  const expected = [...keys].sort();
  ensure(same(actual, expected), path, `keys must be exactly ${keys.join(', ')}`);
}

function optionalKeys(object, required, optional, path) {
  ensure(isObject(object), path, 'must be an object');
  const actual = Object.keys(object);
  ensure(required.every((key) => Object.hasOwn(object, key)), path, `missing required key(s): ${required.filter((key) => !Object.hasOwn(object, key)).join(', ')}`);
  ensure(actual.every((key) => required.includes(key) || optional.includes(key)), path, `unexpected key(s): ${actual.filter((key) => !required.includes(key) && !optional.includes(key)).join(', ')}`);
}

function uniqueIds(items, path) {
  const ids = items.map((item) => item?.id);
  ensure(ids.every(isText), path, 'every item needs a non-empty id');
  ensure(new Set(ids).size === ids.length, path, 'ids must be unique');
  return ids;
}

export function loadEvidenceStatusSchema(filePath = DEFAULT_SCHEMA_PATH) {
  const schema = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  ensure(schema?.$schema === 'https://json-schema.org/draft/2020-12/schema', 'schema.$schema', 'must declare Draft 2020-12');
  ensure(schema?.type === 'object' && Array.isArray(schema.required), 'schema', 'must declare an object contract');
  ensure(same(schema.$defs?.dimensions?.properties?.evidence?.enum, STATUS_ENUMS.evidence), 'schema.$defs.dimensions.evidence', 'enum must match design evidence statuses');
  ensure(same(schema.$defs?.dimensions?.properties?.verification?.enum, STATUS_ENUMS.verification), 'schema.$defs.dimensions.verification', 'enum must match design verification statuses');
  ensure(same(schema.$defs?.dimensions?.properties?.knowledge?.enum, STATUS_ENUMS.knowledge), 'schema.$defs.dimensions.knowledge', 'enum must match design knowledge statuses');
  ensure(same(schema.$defs?.dimensions?.properties?.runtime?.enum, STATUS_ENUMS.runtime), 'schema.$defs.dimensions.runtime', 'enum must match design runtime statuses');
  return schema;
}

function validateSubject(subject) {
  const path = 'subject';
  exactKeys(subject, ['repo', 'sha', 'ref'].filter((key) => Object.hasOwn(subject ?? {}, key)), path);
  ensure(isText(subject.repo), `${path}.repo`, 'must be non-empty text');
  ensure(/^[^/\s]+\/[^/\s]+$/.test(subject.repo), `${path}.repo`, 'must identify an owner/repo');
  ensure(isSha(subject.sha), `${path}.sha`, 'must be a fixed full 40-character lowercase commit SHA');
  ensure(!Object.hasOwn(subject, 'ref') || isText(subject.ref), `${path}.ref`, 'when present must be non-empty text');
}

function validateFact(fact, path, subject) {
  optionalKeys(fact, ['id', 'type', 'fact', 'repo', 'sha', 'source', 'observedAt', 'coverage', 'status'], ['ref', 'path', 'line', 'testOutcome', 'url'], path);
  ensure(isText(fact.id), `${path}.id`, 'must be non-empty text');
  ensure(FACT_TYPES.includes(fact.type), `${path}.type`, `must be one of ${FACT_TYPES.join(', ')}`);
  ensure(isText(fact.fact), `${path}.fact`, 'must be non-empty text');
  ensure(isText(fact.repo), `${path}.repo`, 'must be non-empty text');
  ensure(fact.repo === subject.repo, `${path}.repo`, `must match subject.repo ${subject.repo}`);
  ensure(isSha(fact.sha), `${path}.sha`, 'must be a fixed full 40-character lowercase commit SHA');
  ensure(fact.sha === subject.sha, `${path}.sha`, `must match subject.sha ${subject.sha}; never relabel old evidence as current`);
  ensure(!Object.hasOwn(fact, 'ref') || isText(fact.ref), `${path}.ref`, 'when present must be non-empty text');
  ensure(isText(fact.source), `${path}.source`, 'must be non-empty text');
  ensure(!Object.hasOwn(fact, 'url') || /^https:\/\//.test(fact.url), `${path}.url`, 'when present must be an https URL');
  ensure(isTimestamp(fact.observedAt), `${path}.observedAt`, 'must be an ISO-8601 timestamp with offset or Z');
  ensure(isText(fact.coverage), `${path}.coverage`, 'must state observed coverage');
  ensure(STATUS_ENUMS.evidence.includes(fact.status), `${path}.status`, `must be one of ${STATUS_ENUMS.evidence.join(', ')}`);
  ensure(!Object.hasOwn(fact, 'path') || isText(fact.path), `${path}.path`, 'when present must be non-empty text');
  if (Object.hasOwn(fact, 'line')) {
    ensure(Object.hasOwn(fact, 'path'), `${path}.line`, 'requires path');
    ensure(Number.isInteger(fact.line) && fact.line >= 1, `${path}.line`, 'must be a positive integer');
  }
  if (fact.type === 'test') {
    ensure(TEST_OUTCOMES.includes(fact.testOutcome), `${path}.testOutcome`, `test facts require one of ${TEST_OUTCOMES.join(', ')}`);
  } else {
    ensure(!Object.hasOwn(fact, 'testOutcome'), `${path}.testOutcome`, 'is allowed only on test facts');
  }
}

function validateEvidenceRefs(ids, factIds, path) {
  ensure(Array.isArray(ids), path, 'must be an array');
  ensure(ids.every(isText), path, 'must contain non-empty fact ids');
  ensure(new Set(ids).size === ids.length, path, 'must not contain duplicate ids');
  const unknown = ids.filter((id) => !factIds.has(id));
  ensure(unknown.length === 0, path, `dangling evidence reference(s): ${unknown.join(', ')}`);
}

function validateCoverage(coverage) {
  const path = 'coverage';
  exactKeys(coverage, ['read', 'unread'], path);
  ensure(Array.isArray(coverage.read) && coverage.read.every(isText), `${path}.read`, 'must be an array of non-empty coverage strings');
  ensure(new Set(coverage.read).size === coverage.read.length, `${path}.read`, 'must not contain duplicates');
  ensure(Array.isArray(coverage.unread), `${path}.unread`, 'must be an array');
  for (const [index, entry] of coverage.unread.entries()) {
    const itemPath = `${path}.unread[${index}]`;
    exactKeys(entry, ['scope', 'reason'], itemPath);
    ensure(isText(entry.scope), `${itemPath}.scope`, 'must name the unread range');
    ensure(UNKNOWN_REASONS.includes(entry.reason), `${itemPath}.reason`, `must be one of ${UNKNOWN_REASONS.join(', ')}`);
  }
}

function validateCi(ci, subject) {
  const path = 'ci';
  exactKeys(ci, ['provider', 'repo', 'sha', 'runId', 'status', 'observedAt', 'url'], path);
  ensure(isText(ci.provider), `${path}.provider`, 'must be non-empty text');
  ensure(isText(ci.repo) && ci.repo === subject.repo, `${path}.repo`, `must match subject.repo ${subject.repo}`);
  ensure(isSha(ci.sha) && ci.sha === subject.sha, `${path}.sha`, `must match subject.sha ${subject.sha}`);
  ensure(CI_STATUSES.includes(ci.status), `${path}.status`, `must be one of ${CI_STATUSES.join(', ')}`);
  const observed = ['success', 'failure', 'pending'].includes(ci.status);
  ensure(ci.runId === null || (Number.isInteger(ci.runId) && ci.runId >= 1), `${path}.runId`, 'must be a positive integer or null when no run exists');
  ensure(!observed || ci.runId !== null, `${path}.runId`, 'observed CI status requires a positive runId');
  ensure(!observed || /^https:\/\/[^/\s]+\/.+\/runs\/\d+$/.test(ci.url || ''), `${path}.url`, 'observed CI status requires a run URL tied to runId');
  ensure(observed || ci.url === null, `${path}.url`, 'not-run/unavailable CI status must use url null');
  if (observed) ensure(ci.url.endsWith(`/runs/${ci.runId}`), `${path}.url`, 'run URL must end in /runs/<runId>');
  ensure(isTimestamp(ci.observedAt), `${path}.observedAt`, 'must be an ISO-8601 timestamp with offset or Z');
}

export function validateEvidenceProtocol(bundle) {
  exactKeys(bundle, ['schemaVersion', 'kind', 'subject', 'dimensions', 'coverage', 'ci', 'facts', 'inferences', 'unknowns', 'recommendations'], 'bundle');
  ensure(bundle.schemaVersion === '1.0', 'schemaVersion', 'must be 1.0');
  ensure(bundle.kind === 'evidence-status-protocol', 'kind', 'must be evidence-status-protocol');
  validateSubject(bundle.subject);
  const subject = bundle.subject;

  const dims = bundle.dimensions;
  exactKeys(dims, ['evidence', 'verification', 'knowledge', 'runtime'], 'dimensions');
  for (const name of ['evidence', 'verification', 'knowledge', 'runtime']) {
    ensure(STATUS_ENUMS[name].includes(dims[name]), `dimensions.${name}`, `must be one of ${STATUS_ENUMS[name].join(', ')}`);
  }
  validateCoverage(bundle.coverage);
  validateCi(bundle.ci, subject);

  for (const key of ['facts', 'inferences', 'unknowns', 'recommendations']) {
    ensure(Array.isArray(bundle[key]), key, 'must be an array');
  }
  bundle.facts.forEach((fact, index) => validateFact(fact, `facts[${index}]`, subject));
  const allIds = [
    ...uniqueIds(bundle.facts, 'facts'),
    ...uniqueIds(bundle.inferences, 'inferences'),
    ...uniqueIds(bundle.unknowns, 'unknowns'),
    ...uniqueIds(bundle.recommendations, 'recommendations')
  ];
  ensure(new Set(allIds).size === allIds.length, 'ids', 'must be unique across facts, inferences, unknowns and recommendations');
  const factIds = new Set(bundle.facts.map((fact) => fact.id));

  bundle.inferences.forEach((inference, index) => {
    const path = `inferences[${index}]`;
    optionalKeys(inference, ['id', 'inference', 'method', 'basis', 'evidenceIds', 'counterEvidenceIds', 'uncertainty'], ['confidence'], path);
    ensure(isText(inference.id), `${path}.id`, 'must be non-empty text');
    ensure(isText(inference.inference), `${path}.inference`, 'must be non-empty text');
    ensure(INFERENCE_METHODS.includes(inference.method), `${path}.method`, `must be one of ${INFERENCE_METHODS.join(', ')}`);
    ensure(isText(inference.basis), `${path}.basis`, 'must state the rule or semantic basis');
    validateEvidenceRefs(inference.evidenceIds, factIds, `${path}.evidenceIds`);
    ensure(inference.evidenceIds.length >= 1, `${path}.evidenceIds`, 'must contain at least one fact id');
    validateEvidenceRefs(inference.counterEvidenceIds, factIds, `${path}.counterEvidenceIds`);
    ensure(!inference.counterEvidenceIds.some((id) => inference.evidenceIds.includes(id)), `${path}.counterEvidenceIds`, 'counter-evidence cannot also be supporting evidence');
    ensure(isText(inference.uncertainty), `${path}.uncertainty`, 'must state uncertainty or residual risk');
    ensure(!Object.hasOwn(inference, 'confidence') || (typeof inference.confidence === 'number' && Number.isFinite(inference.confidence) && inference.confidence >= 0 && inference.confidence <= 1), `${path}.confidence`, 'when present must be a finite number from 0 to 1');
  });

  bundle.unknowns.forEach((unknown, index) => {
    const path = `unknowns[${index}]`;
    optionalKeys(unknown, ['id', 'unknown', 'reason', 'coverage'], ['path'], path);
    ensure(isText(unknown.id), `${path}.id`, 'must be non-empty text');
    ensure(isText(unknown.unknown), `${path}.unknown`, 'must be non-empty text');
    ensure(UNKNOWN_REASONS.includes(unknown.reason), `${path}.reason`, `must be one of ${UNKNOWN_REASONS.join(', ')}`);
    ensure(isText(unknown.coverage), `${path}.coverage`, 'must state what remains unread or unverified');
    ensure(!Object.hasOwn(unknown, 'path') || isText(unknown.path), `${path}.path`, 'when present must be non-empty text');
  });

  bundle.recommendations.forEach((recommendation, index) => {
    const path = `recommendations[${index}]`;
    optionalKeys(recommendation, ['id', 'recommendation', 'nextStep', 'acceptance', 'evidenceIds'], ['taskId', 'solutionId'], path);
    ensure(isText(recommendation.id), `${path}.id`, 'must be non-empty text');
    ensure(isText(recommendation.recommendation), `${path}.recommendation`, 'must be non-empty text');
    ensure(isText(recommendation.nextStep), `${path}.nextStep`, 'must be non-empty text');
    ensure(isText(recommendation.acceptance), `${path}.acceptance`, 'must be non-empty text');
    validateEvidenceRefs(recommendation.evidenceIds, factIds, `${path}.evidenceIds`);
    ensure(recommendation.evidenceIds.length >= 1, `${path}.evidenceIds`, 'must contain at least one fact id');
    ensure(isText(recommendation.taskId) || isText(recommendation.solutionId), path, 'must identify taskId and/or solutionId');
    for (const key of ['taskId', 'solutionId']) {
      ensure(!Object.hasOwn(recommendation, key) || isText(recommendation[key]), `${path}.${key}`, 'when present must be non-empty text');
    }
  });

  if (dims.evidence !== '未知') {
    ensure(bundle.facts.some((fact) => fact.status === dims.evidence), 'dimensions.evidence', `must be supported by at least one fact with status ${dims.evidence}`);
  }
  if (['通过', '失败'].includes(dims.verification)) {
    const expected = dims.verification === '通过' ? 'passed' : 'failed';
    ensure(
      bundle.facts.some((fact) => fact.type === 'test' && fact.status === '已证实' && fact.testOutcome === expected),
      'dimensions.verification',
      `${dims.verification} needs a confirmed test fact with testOutcome ${expected}; CI green alone never qualifies`
    );
  }
  return summarizeEvidenceStatus(bundle);
}

export function summarizeEvidenceStatus(bundle) {
  const dims = bundle.dimensions;
  const reviewed = ['已审核', '已发布'].includes(dims.knowledge);
  const measured = ['通过', '失败'].includes(dims.verification);
  return {
    protocolVersion: bundle.schemaVersion,
    subject: cloneJson(bundle.subject),
    dimensions: cloneJson(dims),
    ciStatus: bundle.ci.status,
    reviewed,
    measured,
    reviewedNotMeasured: reviewed && !measured,
    ciMeasuredSeparately: bundle.ci.status === 'success' && dims.verification === '未测试'
  };
}

export function assertEvidenceCurrent(bundle, subject) {
  exactKeys(subject, ['repo', 'sha', 'ref'].filter((key) => Object.hasOwn(subject ?? {}, key)), 'currentSubject');
  ensure(isText(subject.repo) && isSha(subject.sha), 'currentSubject', 'must provide repo and a full 40-character lowercase commit SHA');
  ensure(bundle?.subject?.repo === subject.repo && bundle?.subject?.sha === subject.sha, 'subject', `stale evidence: bundle is bound to ${bundle?.subject?.repo}@${bundle?.subject?.sha}, current subject is ${subject.repo}@${subject.sha}; old evidence cannot be relabelled as current`);
  return true;
}
