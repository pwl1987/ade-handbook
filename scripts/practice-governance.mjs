import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');
export const DEFAULT_DATA_PATH = path.join(ROOT, 'content', 'practices.json');

export const REVIEW_STATES = Object.freeze(['candidate', 'verified', 'rejected', 'retired']);
export const AVAILABILITY_STATES = Object.freeze(['active', 'stale', 'unreachable', 'retired']);
export const FRESHNESS_STATES = Object.freeze(['fresh', 'stale', 'expired', 'unreachable', 'retired']);
export const LICENSE_STATES = Object.freeze(['verified', 'declared', 'unverified', 'denied']);
export const RISK_LEVELS = Object.freeze(['low', 'medium', 'high']);
export const PRACTICE_GROUPS = Object.freeze([
  ['pstack-skill', 'meta.pstackSkills'],
  ['pstack-principle', 'meta.engineeringAtlas.principles'],
  ['pstack-playbook', 'meta.engineeringAtlas.playbooks'],
]);
export const METHOD_NAMES = Object.freeze([
  '第一性原理', '二阶思维', '逆向思维', '复利效应', '反脆弱',
  '奥卡姆剃刀', '机会成本', '贝叶斯更新', '杠杆原理', '系统反馈环',
  '边际收益', '可逆性', '证伪思维', '安全边际', '瓶颈理论',
]);
export const BASELINE_KNOWLEDGE_COUNTS = Object.freeze({
  chapter: 46, solution: 95, glossary: 58, tool: 18, pstackSkill: 36, source: 18,
  scenario: 15, guidance: 14, workflow: 8, principle: 24, playbook: 22, topic: 6, host: 4,
});
export const BASELINE_KNOWLEDGE_TOTAL = Object.values(BASELINE_KNOWLEDGE_COUNTS).reduce((a, b) => a + b, 0);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const RISK_TTL = Object.freeze({ low: 365, medium: 180, high: 90 });
const METHOD_KEYS = Object.freeze([
  'id', 'order', 'ruleId', 'name', 'summary', 'useWhen', 'avoidWhen', 'operation', 'output',
  'counterexample', 'evidence', 'stopCondition', 'solutionIds', 'chapterIds', 'principleIds',
  'riskBands', 'signals', 'sourceRefs', 'provenanceTier', 'aiDependency', 'aiNote', 'skippable', 'contentVersion',
]);
const SOURCE_KEYS = Object.freeze([
  'id', 'origin', 'sourceType', 'author', 'titles', 'catalogIndices', 'canonicalUrl', 'publishedAt',
  'firstRecordedAt', 'lastCheckedAt', 'checkBasis', 'ttlDays', 'license', 'reviewStatus', 'reviewBasis',
]);
// Candidates retain their own unverified identity and are never promoted implicitly by sharing a source URL.
const CANDIDATE_FIELDS = Object.freeze([
  'id', 'origin', 'sourceType', 'author', 'canonicalUrl', 'publishedAt', 'firstRecordedAt',
  'lastCheckedAt', 'ttlDays', 'license', 'reviewStatus', 'reviewBasis',
]);
const LICENSE_FIELDS = Object.freeze(['status', 'spdx', 'attribution', 'evidence', 'reuse', 'note']);

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const cloneJson = (value) => JSON.parse(JSON.stringify(value));
const fail = (message) => { throw new Error(`practice-governance: ${message}`); };
const ensure = (condition, message) => { if (!condition) fail(message); };
const unique = (values) => new Set(values).size === values.length;

export function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function stableSourceId(canonicalUrl) {
  ensure(isText(canonicalUrl), 'canonical URL must be non-empty to derive a stable source ID');
  return `src-${sha256(canonicalUrl).slice(0, 12)}`;
}

// These IDs live in the governance layer; original content records and keys are never rewritten.
// Tool URLs are treated as canonical until an explicit migration supplies a stronger identity.
export function stableToolId(tool) {
  ensure(isObject(tool) && isText(tool.url), 'tool canonical URL required for stable identity');
  return `tool-${sha256(tool.url).slice(0, 12)}`;
}

// Topics have no source ID. A title digest avoids treating an array index as an identity;
// a future title edit must add an alias/migration rather than silently becoming a new object.
export function stableTopicId(topic) {
  ensure(Array.isArray(topic) && isText(topic[0]), 'topic title required for stable identity');
  return `topic-${sha256(topic[0]).slice(0, 12)}`;
}

export const KNOWLEDGE_IDENTITY_POLICY = Object.freeze({
  guidance: 'existing content id (a business solution id); catalog array position is not identity',
  workflow: 'existing content id (a business solution id); stage array position is not identity',
  source: 'external source identity is src- + sha256(canonicalUrl)[:12]; duplicate rows share that identity while every catalog row remains referenced',
  tool: 'governance-layer identity is tool- + sha256(canonicalUrl)[:12]; original toolkit name and order remain unchanged',
  topic: 'no original id exists; governance-layer identity is topic- + sha256(exact title)[:12], never the array index; rename requires an explicit alias migration',
});

export function canonicalJson(value) {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') {
    ensure(Number.isFinite(value), 'canonicalJson does not accept non-finite numbers');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  ensure(isObject(value), 'canonicalJson accepts only JSON values');
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
}

export function assertDate(value, label = 'date') {
  ensure(typeof value === 'string' && DATE_RE.test(value), `${label} must be YYYY-MM-DD`);
  const parsed = Date.parse(`${value}T00:00:00Z`);
  ensure(Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value, `${label} is not a real calendar date`);
  return value;
}

export function addDays(date, days) {
  assertDate(date, 'date');
  ensure(Number.isInteger(days) && days > 0, 'days must be a positive integer');
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}

export function loadCorpus(root = ROOT) {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'content', name), 'utf8'));
  return { chapters: read('chapters.json'), solutions: read('solutions.json'), glossary: read('glossary.json'), meta: read('meta.json') };
}

export function loadPracticeGovernance(filePath = DEFAULT_DATA_PATH, corpus) {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  validatePracticeGovernance(data, corpus);
  return data;
}

function listPracticeRow(corpus, collection, originalId) {
  if (collection === 'meta.pstackSkills') return corpus.meta.pstackSkills.find((row) => row[0] === originalId);
  const list = collection === 'meta.engineeringAtlas.principles' ? corpus.meta.engineeringAtlas.principles : corpus.meta.engineeringAtlas.playbooks;
  return list.find((row) => row[0] === originalId);
}

function checkTextArray(value, label) {
  ensure(Array.isArray(value) && value.length > 0 && value.every(isText), `${label} must be a non-empty text array`);
}

export function validatePracticeGovernance(data, corpus) {
  ensure(isObject(data), 'root must be an object');
  ensure(data.schemaVersion === '1.0', 'schemaVersion must be 1.0');
  ensure(data.kind === 'practice-governance-r31', 'kind must be practice-governance-r31');
  ensure(isText(data.description), 'description must be non-empty');
  ensure(isObject(data.provenance) && isText(data.provenance.contract) && isText(data.provenance.design), 'provenance must name contract and design');
  ensure(isText(data.provenance.status) && isText(data.provenance.limitation), 'provenance status and limitation must be explicit');
  assertDate(data.provenance.authoredAt, 'provenance.authoredAt');
  ensure(isObject(data.identityPolicy) && same(Object.keys(data.identityPolicy).sort(), ['guidance', 'source', 'tool', 'topic', 'workflow']), 'identityPolicy must record guidance/workflow/source/tool/topic identity rules');
  ensure(Object.values(data.identityPolicy).every(isText), 'identityPolicy entries must be text');

  ensure(isObject(data.policy), 'policy must be an object');
  assertDate(data.policy.asOfDate, 'policy.asOfDate');
  ensure(same(data.policy.reviewStates, REVIEW_STATES), 'policy.reviewStates must preserve the four states');
  ensure(same(data.policy.sourceAvailabilityStates, AVAILABILITY_STATES), 'policy.sourceAvailabilityStates must preserve the availability states');
  ensure(same(data.policy.effectiveFreshnessStates, FRESHNESS_STATES), 'policy.effectiveFreshnessStates must preserve freshness states');
  ensure(same(data.policy.licenseStatuses, LICENSE_STATES), 'policy.licenseStatuses must preserve the four license states');
  ensure(isObject(data.policy.ttlPolicy) && same(data.policy.ttlPolicy.daysByRisk, RISK_TTL), 'policy.ttlPolicy.daysByRisk must be 365/180/90');
  ensure(isObject(data.policy.ai) && data.policy.ai.required === false, 'AI must remain optional');
  ensure(isText(data.policy.recommendationRule) && isText(data.policy.licenseSeparation) && isText(data.policy.freshnessSeparation), 'policy separation rules must be explicit');
  ensure(data.policy.defaultRecommendationLimit === 3, 'default recommendation limit must be three');

  ensure(Array.isArray(data.sources), 'sources must be an array');
  const sourceIds = [];
  for (const [index, source] of data.sources.entries()) {
    ensure(isObject(source) && same(Object.keys(source).sort(), [...SOURCE_KEYS].sort()), `sources[${index}] has unexpected or missing keys`);
    ensure(isText(source.id) && /^[a-z0-9][a-z0-9-]{2,63}$/.test(source.id), `sources[${index}].id is invalid`);
    ensure(sourceIds.push(source.id) && true, 'unreachable');
    ensure(['external-baseline', 'ade-original'].includes(source.origin), `${source.id}: origin is invalid`);
    ensure(isText(source.sourceType) && isText(source.author), `${source.id}: type/author required`);
    checkTextArray(source.titles, `${source.id}.titles`);
    ensure(Array.isArray(source.catalogIndices) && source.catalogIndices.every(Number.isInteger), `${source.id}: catalogIndices must be integers`);
    ensure(isText(source.canonicalUrl), `${source.id}: canonicalUrl required`);
    for (const key of ['firstRecordedAt', 'lastCheckedAt']) assertDate(source[key], `${source.id}.${key}`);
    if (source.publishedAt !== null) assertDate(source.publishedAt, `${source.id}.publishedAt`);
    ensure(isText(source.checkBasis) && isText(source.reviewBasis), `${source.id}: check/review basis required`);
    ensure(Number.isInteger(source.ttlDays) && source.ttlDays > 0, `${source.id}.ttlDays must be a positive integer`);
    ensure(REVIEW_STATES.includes(source.reviewStatus), `${source.id}.reviewStatus is invalid`);
    ensure(isObject(source.license) && same(Object.keys(source.license).sort(), [...LICENSE_FIELDS].sort()), `${source.id}.license keys invalid`);
    ensure(LICENSE_STATES.includes(source.license.status), `${source.id}.license.status is invalid`);
    ensure(source.license.spdx === null || isText(source.license.spdx), `${source.id}.license.spdx invalid`);
    ensure(source.license.attribution === null || isText(source.license.attribution), `${source.id}.license.attribution invalid`);
    ensure(source.license.evidence === null || isText(source.license.evidence), `${source.id}.license.evidence invalid`);
    ensure(isText(source.license.reuse), `${source.id}.license.reuse required`);
    ensure(isObject(source.license.note) || typeof source.license.note === 'string', `${source.id}.license.note required`);
  }
  ensure(unique(sourceIds), 'source IDs must be unique');
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  ensure(data.sources.filter((source) => source.origin === 'external-baseline').length === 17, 'exactly 17 canonical URL-derived external sources are expected (18 rows, one duplicate URL)');
  ensure(data.sources.filter((source) => source.origin === 'ade-original').length === 1, 'exactly one internal ADE source is expected');

  ensure(Array.isArray(data.researchSourceRefs) && data.researchSourceRefs.length === 18, 'researchSourceRefs must retain all 18 original source rows');
  const catalogIndices = [];
  for (const [index, ref] of data.researchSourceRefs.entries()) {
    ensure(isObject(ref) && same(Object.keys(ref).sort(), ['id', 'index']), 'researchSourceRefs entries must contain index,id only');
    ensure(ref.index === index + 1, 'researchSourceRefs indexes must be 1..18 in order');
    ensure(sourceById.has(ref.id), `researchSourceRefs[${index}] points to unknown source`);
    catalogIndices.push(ref.index);
    const source = sourceById.get(ref.id);
    if (corpus) {
      ensure(source.origin === 'external-baseline' && source.canonicalUrl === corpus.meta.researchSources[index][1], 'researchSourceRefs must match source URLs, not row order alone');
      ensure(stableSourceId(corpus.meta.researchSources[index][1]) === ref.id, 'production source ID must be sha256(canonicalUrl), not positional');
    }
  }
  ensure(unique(data.sources.flatMap((source) => source.catalogIndices)), 'catalogIndices must not duplicate source rows');
  ensure(same(data.sources.filter((source) => source.origin === 'external-baseline').flatMap((source) => source.catalogIndices).sort((a, b) => a - b), catalogIndices), 'all 18 source rows must map to one canonical source each');

  ensure(Array.isArray(data.sourceCandidates) && data.sourceCandidates.length >= 1, 'candidate sources must be retained separately');
  const candidateIds = [];
  const candidateUrls = [];
  for (const [index, candidate] of data.sourceCandidates.entries()) {
    ensure(isObject(candidate) && same(Object.keys(candidate).sort(), [...CANDIDATE_FIELDS].sort()), `sourceCandidates[${index}] has unexpected or missing keys`);
    ensure(isText(candidate.id) && !sourceById.has(candidate.id) && !candidateIds.includes(candidate.id), `sourceCandidates[${index}].id must be unique and separate`);
    candidateIds.push(candidate.id);
    ensure(candidate.origin === 'external-candidate', 'candidate origin must stay explicit');
    ensure(candidate.reviewStatus === 'candidate', 'candidate sources must remain candidate until an explicit review');
    ensure(isText(candidate.sourceType) && isText(candidate.author) && isText(candidate.canonicalUrl) && isText(candidate.reviewBasis), 'candidate source metadata incomplete');
    ensure(candidate.publishedAt === null || (isText(candidate.publishedAt) && true), 'candidate publishedAt invalid');
    if (candidate.publishedAt !== null) assertDate(candidate.publishedAt, 'candidate.publishedAt');
    assertDate(candidate.firstRecordedAt, 'candidate.firstRecordedAt');
    ensure(candidate.lastCheckedAt === null || typeof candidate.lastCheckedAt === 'string', 'candidate lastCheckedAt invalid');
    if (candidate.lastCheckedAt !== null) assertDate(candidate.lastCheckedAt, 'candidate.lastCheckedAt');
    ensure(Number.isInteger(candidate.ttlDays) && candidate.ttlDays > 0, 'candidate ttlDays invalid');
    ensure(isObject(candidate.license) && same(Object.keys(candidate.license).sort(), [...LICENSE_FIELDS].sort()) && LICENSE_STATES.includes(candidate.license.status), 'candidate license state invalid');
    ensure(isText(candidate.license.reuse) && typeof candidate.license.note === 'string', 'candidate license fields invalid');
    candidateUrls.push(candidate.canonicalUrl);
  }
  ensure(unique(candidateIds), 'candidate source IDs must be unique');
  ensure(unique(candidateUrls), 'candidate canonical URLs must not be duplicated in the candidate list');

  ensure(isObject(data.thinkingMethodReview) && data.thinkingMethodReview.status === 'verified' && isText(data.thinkingMethodReview.note), 'thinkingMethodReview must state baseline scope');
  ensure(Array.isArray(data.thinkingMethodReview.evidenceRefs) && data.thinkingMethodReview.evidenceRefs.length > 0, 'thinkingMethodReview evidence required');
  ensure(Array.isArray(data.thinkingMethods) && data.thinkingMethods.length === 15, 'exactly 15 thinking methods required');
  const methodIds = [];
  for (const [index, method] of data.thinkingMethods.entries()) {
    ensure(isObject(method) && same(Object.keys(method).sort(), [...METHOD_KEYS].sort()), `thinkingMethods[${index}] has unexpected or missing keys`);
    ensure(method.order === index + 1 && method.name === METHOD_NAMES[index], `thinkingMethods[${index}] must preserve design order/name`);
    ensure(method.ruleId === `R31-TM-${String(index + 1).padStart(2, '0')}`, `thinkingMethods[${index}] ruleId mismatch`);
    ensure(isText(method.id) && /^method-[a-z0-9-]+$/.test(method.id) && methodIds.push(method.id), 'method id invalid/duplicate');
    for (const key of ['summary', 'counterexample', 'evidence', 'stopCondition', 'aiNote']) ensure(isText(method[key]), `${method.id}.${key} required`);
    for (const key of ['useWhen', 'avoidWhen', 'operation', 'output']) checkTextArray(method[key], `${method.id}.${key}`);
    for (const key of ['solutionIds', 'chapterIds', 'principleIds', 'sourceRefs']) ensure(Array.isArray(method[key]) && method[key].length > 0 && method[key].every(isText) && unique(method[key]), `${method.id}.${key} must be unique non-empty text references`);
    ensure(Array.isArray(method.riskBands) && method.riskBands.length > 0 && method.riskBands.every((risk) => RISK_LEVELS.includes(risk)) && unique(method.riskBands), `${method.id}.riskBands invalid`);
    ensure(Array.isArray(method.signals) && method.signals.length > 0 && method.signals.every((signal) => /^[a-z][a-z0-9-]+$/.test(signal)) && unique(method.signals), `${method.id}.signals invalid`);
    ensure(method.aiDependency === 'optional' && method.skippable === true, `${method.id} must be AI-optional and skippable`);
    ensure(method.provenanceTier === 'ade-authored-synthesis' && method.contentVersion === '1.0.0', `${method.id} provenance/version invalid`);
    ensure(method.sourceRefs.every((id) => sourceById.has(id)), `${method.id}: unknown source ref`);
    if (corpus) {
      const solutionSet = new Set(corpus.solutions.map((solution) => solution.id));
      const chapterSet = new Set(corpus.chapters.map((chapter) => chapter.id));
      const principleSet = new Set(corpus.meta.engineeringAtlas.principles.map((row) => row[0]));
      ensure(method.solutionIds.every((id) => solutionSet.has(id)), `${method.id}: unknown solution ID`);
      ensure(method.chapterIds.every((id) => chapterSet.has(id)), `${method.id}: unknown chapter ID`);
      ensure(method.principleIds.every((id) => principleSet.has(id)), `${method.id}: unknown pstack principle ID`);
    }
  }
  ensure(unique(methodIds), 'method IDs must be unique');

  ensure(Array.isArray(data.practiceGroups) && data.practiceGroups.length === 3, 'exactly three pstack practice groups required');
  const practiceIds = [...methodIds];
  for (const [index, group] of data.practiceGroups.entries()) {
    ensure(isObject(group) && same(Object.keys(group).sort(), ['collection', 'items', 'provenanceTier', 'recordKind', 'review', 'sourceId', 'sourceVersion']), `practiceGroups[${index}] keys invalid`);
    const [expectedKind, expectedCollection] = PRACTICE_GROUPS[index];
    ensure(group.recordKind === expectedKind && group.collection === expectedCollection, `practiceGroups[${index}] must be ${expectedKind}/${expectedCollection}`);
    ensure(group.provenanceTier === 'legacy-published-reference' && isText(group.sourceVersion), `${group.recordKind}: provenance/version invalid`);
    ensure(sourceById.has(group.sourceId), `${group.recordKind}: unknown source`);
    const review = group.review;
    ensure(isObject(review) && REVIEW_STATES.includes(review.status) && isText(review.reviewedAt) && isText(review.reviewedBy), 'group review invalid');
    checkTextArray(review.evidenceRefs, 'review evidence');
    for (const key of ['reviewedAt']) assertDate(review[key], `${group.recordKind}.review.${key}`);
    ensure(isText(review.note), 'group review note required');
    ensure(Array.isArray(group.items) && group.items.length > 0, `${group.recordKind}: items required`);
    const originalIds = [];
    for (const item of group.items) {
      ensure(isObject(item) && same(Object.keys(item).sort(), ['id', 'originalId', 'solutionId']), `${group.recordKind}: item must contain id,originalId,solutionId only`);
      ensure(isText(item.originalId) && item.id === `${group.recordKind}:${item.originalId}`, `${group.recordKind}: unstable practice ID`);
      ensure(isText(item.solutionId), `${item.id}: solutionId required`);
      ensure(originalIds.push(item.originalId) && practiceIds.push(item.id), 'unreachable');
    }
    ensure(unique(originalIds), `${group.recordKind}: duplicate originalId`);
    if (corpus) {
      const source = group.collection === 'meta.pstackSkills' ? corpus.meta.pstackSkills : group.collection === 'meta.engineeringAtlas.principles' ? corpus.meta.engineeringAtlas.principles : corpus.meta.engineeringAtlas.playbooks;
      const sourceIdsInOrder = source.map((row) => row[0]);
      const sourceSolutions = new Map(source.map((row) => [row[0], row[2]]));
      ensure(same(originalIds, sourceIdsInOrder), `${group.recordKind}: original IDs/order drifted from content/meta.json`);
      ensure(group.items.every((item) => sourceSolutions.get(item.originalId) === item.solutionId), `${group.recordKind}: solution mapping drifted from content/meta.json`);
      ensure(sourceSolutions.get(group.items[0].originalId) && true, 'unreachable');
      const solutionSet = new Set(corpus.solutions.map((solution) => solution.id));
      ensure(group.items.every((item) => solutionSet.has(item.solutionId)), `${group.recordKind}: unknown solution ID`);
      const pstackSource = stableSourceId(corpus.meta.researchSources[1][1]);
      ensure(group.sourceId === pstackSource, `${group.recordKind}: pstack group must cite canonical pstack source`);
    }
  }
  ensure(unique(practiceIds), 'practice IDs must be unique across methods and pstack groups');
}

function recordKey(kind, id) { return `${kind}:${id}`; }

export function indexKnowledge(corpus) {
  ensure(isObject(corpus) && Array.isArray(corpus.chapters) && Array.isArray(corpus.solutions) && Array.isArray(corpus.glossary) && isObject(corpus.meta), 'complete corpus required');
  const { meta } = corpus;
  const records = [];
  const keys = [];
  const counts = Object.fromEntries(Object.keys(BASELINE_KNOWLEDGE_COUNTS).map((kind) => [kind, 0]));
  const push = (kind, id, ref, solutionIds = [], occurrence = 0) => {
    const key = recordKey(kind, occurrence ? `${id}#row-${occurrence}` : id);
    ensure(!keys.includes(key), `duplicate original knowledge key: ${key}`);
    keys.push(key);
    counts[kind] += 1;
    records.push({ key, kind, id, ref, ...(solutionIds.length ? { solutionIds } : {}) });
  };
  for (const chapter of corpus.chapters) push('chapter', chapter.id, `content/chapters.json#${chapter.id}`);
  for (const solution of corpus.solutions) push('solution', solution.id, `content/solutions.json#${solution.id}`);
  for (const term of corpus.glossary) push('glossary', term.id, `content/glossary.json#${term.id}`, term.relatedSolutions || []);
  for (const tool of meta.toolkit) push('tool', stableToolId(tool), `content/meta.json#/toolkit/${tool.name}`, tool.ids || []);
  for (const row of meta.pstackSkills) push('pstackSkill', row[0], `content/meta.json#/pstackSkills/${row[0]}`, [row[2]]);
  const sourceOccurrences = new Map();
  for (const [index, row] of meta.researchSources.entries()) {
    const id = stableSourceId(row[1]);
    const occurrence = (sourceOccurrences.get(id) || 0) + 1;
    sourceOccurrences.set(id, occurrence);
    push('source', id, `content/meta.json#/researchSources/${index}`, [], occurrence);
  }
  for (const scenario of meta.scenarios) push('scenario', scenario.id, `content/meta.json#/scenarios/${scenario.id}`, scenario.solutionIds || []);
  for (const guidance of meta.guidance) push('guidance', guidance.id, `content/meta.json#/guidance/${guidance.id}`);
  for (const workflow of meta.workflow) push('workflow', workflow.id, `content/meta.json#/workflow/${workflow.id}`);
  for (const [index, topic] of meta.engineeringAtlas.topics.entries()) push('topic', stableTopicId(topic), `content/meta.json#/engineeringAtlas/topics/${index}`, topic[2] || []);
  for (const row of meta.engineeringAtlas.principles) push('principle', row[0], `content/meta.json#/engineeringAtlas/principles/${row[0]}`, [row[2]]);
  for (const row of meta.engineeringAtlas.playbooks) push('playbook', row[0], `content/meta.json#/engineeringAtlas/playbooks/${row[0]}`, [row[2]]);
  for (const host of meta.hosts) push('host', host.id, `content/meta.json#/hosts/${host.id}`);
  ensure(same(counts, BASELINE_KNOWLEDGE_COUNTS) && records.length === BASELINE_KNOWLEDGE_TOTAL, 'original knowledge counts diverged from the frozen 364-object baseline');
  return {
    total: records.length,
    counts,
    records,
    digest: sha256(canonicalJson(corpus)),
    recordsDigest: sha256(canonicalJson(records.map(({ key, kind, id }) => [key, kind, id]))),
  };
}

export function sourceFreshness(source, asOf) {
  assertDate(asOf, 'asOf');
  ensure(isObject(source) && isText(source.id), 'source required');
  assertDate(source.lastCheckedAt, `${source.id}.lastCheckedAt`);
  ensure(asOf >= source.lastCheckedAt, `${source.id}: asOf precedes lastCheckedAt`);
  if (source.availability && source.availability !== 'active') return source.availability;
  const expiresAt = addDays(source.lastCheckedAt, source.ttlDays);
  return asOf > expiresAt ? 'expired' : 'fresh';
}

export function sourceAssessment(source, asOf) {
  const freshness = sourceFreshness(source, asOf);
  const expiresAt = addDays(source.lastCheckedAt, source.ttlDays);
  return {
    id: source.id,
    freshness,
    expiresAt,
    lastCheckedAt: source.lastCheckedAt,
    ttlDays: source.ttlDays,
    availability: source.availability,
    licenseStatus: source.license.status,
    licenseReuse: source.license.reuse,
    reviewStatus: source.reviewStatus,
  };
}

export function createPracticeState(data, corpus, options = {}) {
  validatePracticeGovernance(data, corpus);
  const knowledge = indexKnowledge(corpus);
  const asOf = assertDate(options.asOf ?? data.policy.asOfDate, 'asOf');
  const sources = {};
  for (const source of data.sources) sources[source.id] = { ...cloneJson(source), availability: 'active' };
  const practices = {};
  const review = data.thinkingMethodReview;
  for (const method of data.thinkingMethods) {
    practices[method.id] = {
      id: method.id,
      kind: 'thinking-method',
      title: method.name,
      sourceRefs: [...method.sourceRefs],
      recordVersion: method.contentVersion,
      contentHash: sha256(canonicalJson(method)),
      reviewStatus: review.status,
      reviewedAt: review.reviewedAt,
      reviewedBy: review.reviewedBy,
      reviewReason: 'baseline rule authoring record; see reviewScope',
      reviewScope: review.note,
      evidenceRefs: [...review.evidenceRefs],
      supersededBy: null,
      definition: cloneJson(method),
    };
  }
  for (const group of data.practiceGroups) {
    for (const item of group.items) {
      const row = listPracticeRow(corpus, group.collection, item.originalId);
      practices[item.id] = {
        id: item.id,
        kind: group.recordKind,
        originalRef: { collection: group.collection, id: item.originalId },
        sourceRefs: [group.sourceId],
        recordVersion: `${group.sourceVersion}:r1`,
        contentHash: sha256(canonicalJson(row)),
        reviewStatus: group.review.status,
        reviewedAt: group.review.reviewedAt,
        reviewedBy: group.review.reviewedBy,
        reviewReason: 'baseline group publication record; see reviewScope',
        reviewScope: group.review.note,
        evidenceRefs: [...group.review.evidenceRefs],
        supersededBy: null,
        // Existing pstack rows expose only a solution reference. Keep absent mappings absent instead of inferring chapters or principles.
        links: { solutionIds: [row[2]], chapterIds: [], principleIds: [] },
      };
    }
  }
  const snapshot = { revision: 1, at: asOf, action: 'baseline', actor: 'system-bootstrap', reason: 'initial registry from content/practices.json', sources: cloneJson(sources), practices: cloneJson(practices) };
  return {
    schemaVersion: '1.0',
    kind: 'practice-governance-state',
    revision: 1,
    asOf,
    policy: cloneJson(data.policy),
    knowledge: { total: knowledge.total, counts: knowledge.counts, digest: knowledge.digest, recordsDigest: knowledge.recordsDigest },
    sources,
    practices,
    history: [{ revision: 1, at: asOf, action: 'baseline', actor: 'system-bootstrap', reason: 'initial registry from content/practices.json', target: 'registry' }],
    snapshots: [snapshot],
  };
}

function assertState(state) {
  ensure(isObject(state) && state.kind === 'practice-governance-state', 'practice state required');
  ensure(Number.isInteger(state.revision) && state.revision > 0, 'state revision invalid');
  ensure(Array.isArray(state.history) && Array.isArray(state.snapshots), 'state history/snapshots invalid');
  ensure(isObject(state.sources) && isObject(state.practices), 'state sources/practices invalid');
}

function assertChange(change, keys, label) {
  ensure(isObject(change) && same(Object.keys(change).sort(), [...keys].sort()), `${label} keys invalid`);
  ensure(isText(change.actor) && isText(change.reason), `${label}: actor and reason are required`);
  assertDate(change.at, `${label}.at`);
}

function commit(previous, { actor, reason, at, action, target, details = {}, mutate }) {
  const next = cloneJson(previous);
  mutate(next);
  next.revision = previous.revision + 1;
  next.asOf = at;
  next.history.push({ revision: next.revision, at, action, actor, reason, target, ...(Object.keys(details).length ? { details } : {}) });
  next.snapshots.push({ revision: next.revision, at, action, actor, reason, sources: cloneJson(next.sources), practices: cloneJson(next.practices) });
  return next;
}

export function setSourceAvailability(state, change) {
  assertState(state);
  assertChange(change, ['sourceId', 'availability', 'actor', 'reason', 'at'], 'setSourceAvailability');
  ensure(state.sources[change.sourceId], `unknown source: ${change.sourceId}`);
  ensure(AVAILABILITY_STATES.includes(change.availability), 'availability invalid');
  ensure(change.at >= state.asOf, 'change date cannot precede current state date');
  return commit(state, {
    actor: change.actor, reason: change.reason, at: change.at, action: 'source-availability', target: change.sourceId,
    details: { from: state.sources[change.sourceId].availability, to: change.availability },
    mutate: (next) => { next.sources[change.sourceId].availability = change.availability; },
  });
}

export function setSourceLicenseStatus(state, change) {
  assertState(state);
  assertChange(change, ['sourceId', 'status', 'actor', 'reason', 'at'], 'setSourceLicenseStatus');
  ensure(state.sources[change.sourceId], `unknown source: ${change.sourceId}`);
  ensure(LICENSE_STATES.includes(change.status), 'license status invalid');
  ensure(change.at >= state.asOf, 'change date cannot precede current state date');
  return commit(state, {
    actor: change.actor, reason: change.reason, at: change.at, action: 'source-license', target: change.sourceId,
    details: { from: state.sources[change.sourceId].license.status, to: change.status, reviewUnchanged: state.sources[change.sourceId].reviewStatus },
    mutate: (next) => {
      next.sources[change.sourceId].license.status = change.status;
      next.sources[change.sourceId].license.reuse = change.status === 'denied' || change.status === 'unverified' ? 'link-only' : next.sources[change.sourceId].license.reuse;
    },
  });
}

function replacementCycle(record, replacementId, practices) {
  let cursor = replacementId;
  const seen = new Set([record.id]);
  while (cursor) {
    ensure(practices[cursor], `unknown replacement practice: ${cursor}`);
    ensure(!seen.has(cursor), 'replacement relationship must not contain a self/cycle');
    seen.add(cursor);
    cursor = practices[cursor].supersededBy || null;
  }
}

export function setReplacement(state, change) {
  assertState(state);
  assertChange(change, ['practiceId', 'replacementId', 'actor', 'reason', 'at'], 'setReplacement');
  const record = state.practices[change.practiceId];
  ensure(record, `unknown practice: ${change.practiceId}`);
  if (change.replacementId !== null) {
    ensure(isText(change.replacementId) && change.replacementId !== change.practiceId, 'replacement must be another practice');
    replacementCycle(record, change.replacementId, state.practices);
  }
  ensure(change.at >= state.asOf, 'change date cannot precede current state date');
  return commit(state, {
    actor: change.actor, reason: change.reason, at: change.at, action: 'replacement', target: change.practiceId,
    details: { from: record.supersededBy, to: change.replacementId },
    mutate: (next) => {
      next.practices[change.practiceId].supersededBy = change.replacementId;
      next.practices[change.practiceId].replacementSetAt = change.at;
      next.practices[change.practiceId].replacementSetBy = change.actor;
      next.practices[change.practiceId].replacementReason = change.reason;
    },
  });
}

const REVIEW_DECISIONS = Object.freeze({
  verify: { from: ['candidate'], to: 'verified' },
  reject: { from: ['candidate', 'verified'], to: 'rejected' },
  retire: { from: ['candidate', 'verified', 'rejected'], to: 'retired' },
  reopen: { from: ['rejected', 'retired'], to: 'candidate' },
});

export function reviewPractice(state, change) {
  assertState(state);
  const allowedKeys = change?.replacementId === undefined
    ? ['practiceId', 'decision', 'actor', 'reason', 'evidenceRefs', 'at']
    : ['practiceId', 'decision', 'actor', 'reason', 'evidenceRefs', 'at', 'replacementId'];
  assertChange(change, allowedKeys, 'reviewPractice');
  const record = state.practices[change.practiceId];
  ensure(record, `unknown practice: ${change.practiceId}`);
  const transition = REVIEW_DECISIONS[change.decision];
  ensure(transition, 'review decision invalid');
  ensure(transition.from.includes(record.reviewStatus), `cannot ${change.decision} from review status ${record.reviewStatus}`);
  checkTextArray(change.evidenceRefs, 'reviewPractice.evidenceRefs');
  ensure(change.at >= state.asOf, 'change date cannot precede current state date');
  let replacementId = record.supersededBy || null;
  if (change.replacementId !== undefined) {
    if (change.replacementId !== null) {
      ensure(change.decision === 'retire', 'only retirement may assign a replacement in reviewPractice');
      ensure(isText(change.replacementId) && change.replacementId !== record.id, 'replacement must be another practice');
      ensure(state.practices[change.replacementId], `unknown replacement practice: ${change.replacementId}`);
      replacementCycle(record, change.replacementId, state.practices);
    }
    replacementId = change.replacementId;
  }
  if (change.decision === 'reopen') replacementId = null;
  const details = { from: record.reviewStatus, to: transition.to, evidenceRefs: [...change.evidenceRefs] };
  if (change.decision === 'retire') details.replacementId = replacementId;
  return commit(state, {
    actor: change.actor, reason: change.reason, at: change.at, action: `review-${change.decision}`, target: record.id, details,
    mutate: (next) => {
      const target = next.practices[record.id];
      target.reviewStatus = transition.to;
      target.reviewedAt = change.at;
      target.reviewedBy = change.actor;
      target.reviewReason = change.reason;
      target.evidenceRefs = [...change.evidenceRefs];
      target.lastReviewAction = change.decision;
      if (change.decision === 'retire') {
        target.supersededBy = replacementId;
        target.retiredAt = change.at;
      }
      if (change.decision === 'reopen') {
        target.supersededBy = null;
        target.reopenedAt = change.at;
      }
    },
  });
}

export function rollbackPracticeState(state, change) {
  assertState(state);
  assertChange(change, ['toRevision', 'actor', 'reason', 'at'], 'rollbackPracticeState');
  ensure(Number.isInteger(change.toRevision) && change.toRevision >= 1, 'rollback target revision invalid');
  ensure(change.toRevision < state.revision, 'rollback target must be an earlier revision');
  const snapshot = state.snapshots.find((entry) => entry.revision === change.toRevision);
  ensure(snapshot, `snapshot not found: revision ${change.toRevision}`);
  ensure(change.at >= state.asOf, 'change date cannot precede current state date');
  const next = cloneJson(state);
  next.sources = cloneJson(snapshot.sources);
  next.practices = cloneJson(snapshot.practices);
  next.revision = state.revision + 1;
  next.asOf = change.at;
  next.history.push({ revision: next.revision, at: change.at, action: 'rollback', actor: change.actor, reason: change.reason, target: 'registry', details: { fromRevision: state.revision, toRevision: change.toRevision } });
  next.snapshots.push({ revision: next.revision, at: change.at, action: 'rollback', actor: change.actor, reason: change.reason, restoredFromRevision: change.toRevision, sources: cloneJson(next.sources), practices: cloneJson(next.practices) });
  return next;
}

const FRESHNESS_PRIORITY = Object.freeze(['fresh', 'stale', 'unreachable', 'expired', 'retired']);

export function evaluatePractice(state, practiceId, options = {}) {
  assertState(state);
  const record = state.practices[practiceId];
  ensure(record, `unknown practice: ${practiceId}`);
  const asOf = assertDate(options.asOf ?? state.asOf, 'asOf');
  const sourceStates = record.sourceRefs.map((sourceId) => {
    ensure(state.sources[sourceId], `${practiceId}: source ${sourceId} missing from state`);
    return sourceAssessment(state.sources[sourceId], asOf);
  });
  const reasons = [];
  if (record.reviewStatus !== 'verified') reasons.push(`review:${record.reviewStatus}`);
  if (record.supersededBy) reasons.push(`superseded:${record.supersededBy}`);
  for (const source of sourceStates) {
    if (source.reviewStatus !== 'verified') reasons.push(`source-review:${source.id}:${source.reviewStatus}`);
    if (source.freshness !== 'fresh') reasons.push(`source:${source.id}:${source.freshness}`);
    if (!['verified', 'declared'].includes(source.licenseStatus)) reasons.push(`license:${source.id}:${source.licenseStatus}`);
  }
  let freshness = 'fresh';
  for (const source of sourceStates) {
    if (FRESHNESS_PRIORITY.indexOf(source.freshness) > FRESHNESS_PRIORITY.indexOf(freshness)) freshness = source.freshness;
  }
  return {
    id: record.id,
    kind: record.kind,
    reviewStatus: record.reviewStatus,
    recordVersion: record.recordVersion,
    supersededBy: record.supersededBy || null,
    recommendable: reasons.length === 0,
    reasons,
    freshness,
    sources: sourceStates,
    links: record.definition
      ? { solutionIds: [...record.definition.solutionIds], chapterIds: [...record.definition.chapterIds], principleIds: [...record.definition.principleIds] }
      : cloneJson(record.links || { solutionIds: [], chapterIds: [], principleIds: [] }),
  };
}

export function getPracticeImpact(state, targetId, options = {}) {
  assertState(state);
  const asOf = assertDate(options.asOf ?? state.asOf, 'asOf');
  let targetType;
  let affected;
  if (state.practices[targetId]) {
    targetType = 'practice';
    affected = [state.practices[targetId]];
  } else if (state.sources[targetId]) {
    targetType = 'source';
    affected = Object.values(state.practices).filter((record) => record.sourceRefs.includes(targetId));
  } else {
    fail(`impact target not found: ${targetId}`);
  }
  affected.sort((a, b) => a.id.localeCompare(b.id));
  const affectedPracticeIds = affected.map((record) => record.id);
  const sourceIds = [...new Set(affected.flatMap((record) => record.sourceRefs))].sort();
  const solutionIds = [];
  const chapterIds = [];
  const principleIds = [];
  for (const record of affected) {
    const links = record.definition
      ? record.definition
      : record.links || { solutionIds: [], chapterIds: [], principleIds: [] };
    for (const value of links.solutionIds || []) if (!solutionIds.includes(value)) solutionIds.push(value);
    for (const value of links.chapterIds || []) if (!chapterIds.includes(value)) chapterIds.push(value);
    for (const value of links.principleIds || []) if (!principleIds.includes(value)) principleIds.push(value);
  }
  return {
    targetId,
    targetType,
    asOf,
    affectedPracticeIds,
    currentlyRecommendableIds: affectedPracticeIds.filter((id) => evaluatePractice(state, id, { asOf }).recommendable),
    replacedPracticeIds: targetType === 'practice' ? Object.values(state.practices).filter((record) => record.supersededBy === targetId).map((record) => record.id).sort() : [],
    sourceIds,
    solutionIds: solutionIds.sort(),
    chapterIds: chapterIds.sort(),
    principleIds: principleIds.sort(),
  };
}

export function recommendThinkingMethods(state, context = {}, options = {}) {
  assertState(state);
  const asOf = assertDate(options.asOf ?? state.asOf, 'asOf');
  ensure(isObject(context), 'recommendation context must be an object');
  const risk = context.risk ?? 'medium';
  const signals = context.signals ?? [];
  ensure(RISK_LEVELS.includes(risk), 'context.risk must be low, medium or high');
  ensure(Array.isArray(signals) && signals.every(isText), 'context.signals must be strings');
  const limit = options.limit ?? state.policy.defaultRecommendationLimit;
  ensure(Number.isInteger(limit) && limit >= 1 && limit <= 3, 'recommendation limit must be 1..3');
  const skippedIds = options.skippedIds ?? [];
  ensure(Array.isArray(skippedIds) && skippedIds.every(isText) && unique(skippedIds), 'skippedIds must be unique strings');
  const methods = Object.values(state.practices).filter((record) => record.kind === 'thinking-method').sort((a, b) => a.definition.order - b.definition.order);
  ensure(skippedIds.every((id) => methods.some((record) => record.id === id)), 'skippedIds contains an unknown method');
  const ranked = [];
  for (const record of methods) {
    if (skippedIds.includes(record.id)) continue;
    const method = record.definition;
    const assessment = evaluatePractice(state, record.id, { asOf });
    if (!assessment.recommendable) continue;
    const riskMatch = method.riskBands.includes(risk);
    const matchedSignals = method.signals.filter((signal) => signals.includes(signal));
    if (!riskMatch && matchedSignals.length === 0) continue;
    ranked.push({
      methodId: record.id,
      ruleId: method.ruleId,
      name: method.name,
      riskMatch,
      matchedSignals,
      score: (riskMatch ? 3 : 0) + matchedSignals.length * 4,
      order: method.order,
    });
  }
  ranked.sort((a, b) => b.score - a.score || a.order - b.order);
  const selected = ranked.slice(0, limit).map(({ order, ...item }) => item);
  const availableIds = methods.filter((record) => skippedIds.includes(record.id) || evaluatePractice(state, record.id, { asOf }).recommendable).map((record) => record.id);
  return {
    context: { risk, signals: [...signals] },
    asOf,
    limit,
    primary: selected[0] || null,
    alternatives: selected.slice(1),
    recommendedIds: selected.map((item) => item.methodId),
    skippedIds: methods.filter((record) => skippedIds.includes(record.id)).map((record) => record.id),
    eligibleCount: methods.filter((record) => evaluatePractice(state, record.id, { asOf }).recommendable).length,
    availableIds,
    aiRequired: false,
    selectionBasis: 'deterministic: eligible baseline methods only; score = risk match (3) + each requested signal match (4); ties keep design order',
  };
}

export function formatThinkingMethod(state, methodId, options = {}) {
  assertState(state);
  const record = state.practices[methodId];
  ensure(record && record.kind === 'thinking-method' && record.definition, `unknown thinking method: ${methodId}`);
  const method = record.definition;
  const assessment = evaluatePractice(state, methodId, { asOf: options.asOf ?? state.asOf });
  return [
    `【${method.name}】${method.ruleId} · ${method.id}`,
    `规则状态：${assessment.recommendable ? '可进入默认推荐' : `不进入默认推荐（${assessment.reasons.join('；')}）`}`,
    `用途：${method.summary}`,
    `适用：${method.useWhen.join('；')}`,
    `不适用：${method.avoidWhen.join('；')}`,
    `普通指令：${method.operation.join(' → ')}`,
    `预期输出：${method.output.join('；')}`,
    `典型反例：${method.counterexample}`,
    `证据与判断：${method.evidence}`,
    `停止条件：${method.stopCondition}`,
    `关联解法：${method.solutionIds.join('、')}`,
    `关联章节：${method.chapterIds.join('、')}`,
    `可选 AI：${method.aiDependency === 'optional' ? '非必需；' : ''}${method.aiNote}`,
    `可跳过：${method.skippable ? '是，不采用不会阻止其他规则或普通指令' : '否'}`,
  ].join('\n');
}

export function summarizePracticeState(state, options = {}) {
  assertState(state);
  const asOf = assertDate(options.asOf ?? state.asOf, 'asOf');
  const assessments = Object.values(state.practices).map((record) => evaluatePractice(state, record.id, { asOf }));
  const byKind = {};
  for (const item of assessments) {
    if (!byKind[item.kind]) byKind[item.kind] = { total: 0, recommendable: 0 };
    byKind[item.kind].total += 1;
    if (item.recommendable) byKind[item.kind].recommendable += 1;
  }
  return {
    revision: state.revision,
    asOf,
    total: assessments.length,
    recommendable: assessments.filter((item) => item.recommendable).length,
    byKind,
    sourceCount: Object.keys(state.sources).length,
    historyCount: state.history.length,
  };
}
