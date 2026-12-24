#!/usr/bin/env node
/**
 * R31-06 acceptance: practice/source governance data, deterministic rules,
 * lifecycle separation, expiration, impact, replacement, rollback and skip.
 * Read-only: all legal transitions operate on in-memory clones.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ROOT,
  BASELINE_KNOWLEDGE_COUNTS,
  BASELINE_KNOWLEDGE_TOTAL,
  PRACTICE_GROUPS,
  METHOD_NAMES,
  KNOWLEDGE_IDENTITY_POLICY,
  canonicalJson,
  sha256,
  stableSourceId,
  stableToolId,
  stableTopicId,
  loadCorpus,
  loadPracticeGovernance,
  validatePracticeGovernance,
  indexKnowledge,
  sourceFreshness,
  sourceAssessment,
  createPracticeState,
  setSourceAvailability,
  setSourceLicenseStatus,
  setReplacement,
  reviewPractice,
  rollbackPracticeState,
  evaluatePractice,
  getPracticeImpact,
  recommendThinkingMethods,
  formatThinkingMethod,
  summarizePracticeState,
} from '../../../scripts/practice-governance.mjs';

let passed = 0;
const failures = [];
function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.error(`FAIL ${name}: ${error.message}`);
  }
}
function throws(fn, pattern, message) {
  assert.throws(fn, pattern, message);
}
const baseline = loadPracticeGovernance();
const corpus = loadCorpus();
const STATE_DATE = '2026-12-25';
const change = (extra = {}) => ({ actor: 'r31-06-test', reason: 'isolated verification', at: STATE_DATE, ...extra });

/* Data + identity */
check('baseline validates against all four original JSON files', () => {
  validatePracticeGovernance(baseline, corpus);
  assert.equal(baseline.thinkingMethods.length, 15);
  assert.deepEqual(baseline.practiceGroups.map((group) => group.items.length), [36, 24, 22]);
  assert.deepEqual(baseline.practiceGroups.map((group) => group.recordKind), ['pstack-skill', 'pstack-principle', 'pstack-playbook']);
  assert.equal(baseline.sources.filter((source) => source.origin === 'external-baseline').length, 17);
  assert.equal(baseline.sources.filter((source) => source.origin === 'ade-original').length, 1);
  assert.equal(baseline.researchSourceRefs.length, 18);
  assert.equal(baseline.sourceCandidates.length, 2);
  assert.equal(new Set(baseline.sources.map((source) => source.catalogIndices.flat())).size, 18);
  const shared = baseline.sources.find((source) => source.catalogIndices.length === 2);
  assert.deepEqual(shared.catalogIndices, [5, 10]);
  assert.equal(shared.titles.length, 2);
  assert.equal(shared.canonicalUrl, 'https://poteto.fyi/en/interviews/');
});

check('all 15 methods preserve design order, required rule fields and authorship scope', () => {
  baseline.thinkingMethods.forEach((method, index) => {
    assert.equal(method.order, index + 1);
    assert.equal(method.name, METHOD_NAMES[index]);
    assert.equal(method.ruleId, `R31-TM-${String(index + 1).padStart(2, '0')}`);
    assert.match(method.id, /^method-[a-z0-9-]+$/);
    for (const key of ['summary', 'counterexample', 'evidence', 'stopCondition', 'aiNote']) assert.ok(method[key].length > 0);
    for (const key of ['useWhen', 'avoidWhen', 'operation', 'output']) assert.ok(method[key].length > 0);
    for (const key of ['solutionIds', 'chapterIds', 'principleIds', 'sourceRefs']) assert.ok(method[key].length > 0);
    assert.deepEqual(method.riskBands.length > 0, true);
    assert.deepEqual(method.signals.length > 0, true);
    assert.equal(method.aiDependency, 'optional');
    assert.equal(method.skippable, true);
    assert.equal(method.provenanceTier, 'ade-authored-synthesis');
    assert.equal(method.contentVersion, '1.0.0');
  });
  assert.match(baseline.thinkingMethodReview.note, /仅作者自检/);
  assert.match(baseline.provenance.limitation, /未联网|未进行|不是|没有/);
});

check('licenses and review are separate; claims are not upgraded to real-world verification', () => {
  const pstack = baseline.sources.find((source) => source.canonicalUrl.includes('/pstack'));
  assert.equal(pstack.reviewStatus, 'verified');
  assert.equal(pstack.license.status, 'declared');
  assert.match(pstack.checkBasis, /未重新访问/);
  const externalUnverified = baseline.sources.filter((source) => source.origin === 'external-baseline' && source.license.status === 'unverified');
  assert.equal(externalUnverified.length, 14);
  assert.equal(externalUnverified.every((source) => source.license.reuse === 'link-only'), true);
  const internal = baseline.sources.find((source) => source.origin === 'ade-original');
  assert.equal(internal.id, 'ade-r31-design');
  assert.equal(internal.license.status, 'verified');
});

check('canonical JSON is stable across key order and hashes are deterministic', () => {
  assert.equal(canonicalJson({ b: 1, a: [2, { d: 4, c: 3 }] }), '{"a":[2,{"c":3,"d":4}],"b":1}');
  assert.equal(canonicalJson({ a: [2, { c: 3, d: 4 }], b: 1 }), '{"a":[2,{"c":3,"d":4}],"b":1}');
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(sha256(canonicalJson(baseline)), sha256(canonicalJson(structuredClone(baseline))));
});

check('original knowledge inventory remains 364 objects with preserved keys and order', () => {
  const index = indexKnowledge(corpus);
  assert.equal(index.total, 364);
  assert.equal(BASELINE_KNOWLEDGE_TOTAL, 364);
  assert.deepEqual(index.counts, BASELINE_KNOWLEDGE_COUNTS);
  for (const kind of ['chapter', 'solution', 'glossary', 'tool', 'pstackSkill', 'source', 'scenario', 'guidance', 'workflow', 'principle', 'playbook', 'topic', 'host']) {
    const actual = index.records.filter((record) => record.kind === kind).map((record) => record.id);
    const originals = kind === 'chapter' ? corpus.chapters.map((item) => item.id)
      : kind === 'solution' ? corpus.solutions.map((item) => item.id)
        : kind === 'glossary' ? corpus.glossary.map((item) => item.id)
          : kind === 'tool' ? corpus.meta.toolkit.map(stableToolId)
            : kind === 'pstackSkill' ? corpus.meta.pstackSkills.map((item) => item[0])
              : kind === 'scenario' ? corpus.meta.scenarios.map((item) => item.id)
                : kind === 'guidance' ? corpus.meta.guidance.map((item) => item.id)
                  : kind === 'workflow' ? corpus.meta.workflow.map((item) => item.id)
                    : kind === 'principle' ? corpus.meta.engineeringAtlas.principles.map((item) => item[0])
                      : kind === 'playbook' ? corpus.meta.engineeringAtlas.playbooks.map((item) => item[0])
                        : kind === 'host' ? corpus.meta.hosts.map((item) => item.id) : null;
    if (originals) assert.deepEqual(actual, originals, `${kind} keys/order changed`);
  }
  assert.equal(new Set(index.records.map((record) => record.key)).size, 364);
  assert.equal(index.records.some((record) => record.ref === 'content/meta.json#/guidance/0'), false);
  assert.equal(index.records.some((record) => record.ref === 'content/meta.json#/workflow/0'), false);
});

check('source/tool/topic identities are derived, stable under reordering and not positions', () => {
  for (const source of baseline.sources.filter((item) => item.origin === 'external-baseline')) {
    assert.equal(source.id, stableSourceId(source.canonicalUrl));
  }
  assert.equal(stableSourceId(corpus.meta.researchSources[4][1]), stableSourceId(corpus.meta.researchSources[9][1]));
  assert.notEqual(stableSourceId('https://example.com/a'), stableSourceId('https://example.com/b'));
  const tools = corpus.meta.toolkit;
  const reversedTools = structuredClone(tools).reverse();
  assert.deepEqual(new Map(reversedTools.map((tool) => [tool.name, stableToolId(tool)])), new Map(tools.map((tool) => [tool.name, stableToolId(tool)])));
  const topics = [...corpus.meta.engineeringAtlas.topics].reverse();
  assert.deepEqual(new Set(topics.map(stableTopicId)), new Set(corpus.meta.engineeringAtlas.topics.map(stableTopicId)));
  assert.equal(new Set(corpus.meta.engineeringAtlas.topics.map(stableTopicId)).size, 6);
  assert.equal(new Set(corpus.meta.toolkit.map(stableToolId)).size, 18);
  const index = indexKnowledge(corpus);
  for (const tool of corpus.meta.toolkit) {
    const hit = index.records.find((record) => record.kind === 'tool' && record.id === stableToolId(tool));
    assert.ok(hit);
    assert.equal(hit.ref, `content/meta.json#/toolkit/${tool.name}`);
  }
  for (const [topicIndex, topic] of corpus.meta.engineeringAtlas.topics.entries()) {
    const hit = index.records.find((record) => record.kind === 'topic' && record.id === stableTopicId(topic));
    assert.ok(hit);
    assert.equal(hit.ref, `content/meta.json#/engineeringAtlas/topics/${topicIndex}`);
  }
  for (const guidance of corpus.meta.guidance) assert.ok(index.records.some((record) => record.kind === 'guidance' && record.id === guidance.id));
  for (const workflow of corpus.meta.workflow) assert.ok(index.records.some((record) => record.kind === 'workflow' && record.id === workflow.id));
  assert.deepEqual(Object.keys(KNOWLEDGE_IDENTITY_POLICY).sort(), ['guidance', 'source', 'tool', 'topic', 'workflow']);
  assert.deepEqual(Object.keys(baseline.identityPolicy).sort(), ['guidance', 'source', 'tool', 'topic', 'workflow']);
});

/* Negative validation: reject malformed or misleading records, never infer. */
check('validator rejects missing method fields and AI/skip violations', () => {
  let bad = structuredClone(baseline);
  delete bad.thinkingMethods[0].avoidWhen;
  throws(() => validatePracticeGovernance(bad, corpus), /unexpected or missing keys/);
  bad = structuredClone(baseline);
  bad.thinkingMethods[0].aiDependency = 'required';
  throws(() => validatePracticeGovernance(bad, corpus), /AI-optional and skippable/);
  bad = structuredClone(baseline);
  bad.thinkingMethods[0].skippable = false;
  throws(() => validatePracticeGovernance(bad, corpus), /AI-optional and skippable/);
  bad = structuredClone(baseline);
  bad.thinkingMethods[0].solutionIds.push('no-such-solution');
  throws(() => validatePracticeGovernance(bad, corpus), /unknown solution ID/);
});

check('validator rejects invented links, source gaps, candidate promotion and identity-policy omission', () => {
  let bad = structuredClone(baseline);
  bad.thinkingMethods[0].chapterIds = ['no-such-chapter'];
  throws(() => validatePracticeGovernance(bad, corpus), /unknown chapter ID/);
  bad = structuredClone(baseline);
  bad.researchSourceRefs.pop();
  throws(() => validatePracticeGovernance(bad, corpus), /all 18 original source rows/);
  bad = structuredClone(baseline);
  bad.sourceCandidates[0].reviewStatus = 'verified';
  throws(() => validatePracticeGovernance(bad, corpus), /remain candidate/);
  bad = structuredClone(baseline);
  delete bad.identityPolicy.topic;
  throws(() => validatePracticeGovernance(bad, corpus), /identityPolicy/);
});

check('validator rejects reordered pstack rows, renamed IDs and duplicate source mapping', () => {
  let bad = structuredClone(baseline);
  bad.practiceGroups[0].items[0].id = 'pstack-skill:invented-new-id';
  throws(() => validatePracticeGovernance(bad, corpus), /unstable practice ID/);
  bad = structuredClone(baseline);
  bad.practiceGroups[0].items.reverse();
  throws(() => validatePracticeGovernance(bad, corpus), /original IDs\/order drifted/);
  bad = structuredClone(baseline);
  bad.researchSourceRefs[1].id = bad.researchSourceRefs[0].id;
  throws(() => validatePracticeGovernance(bad, corpus), /must match source URLs/);
});

/* Immutable baseline + state views */
const initial = createPracticeState(baseline, corpus);
check('state starts at immutable revision 1 with 97 recommendable baseline records', () => {
  assert.equal(initial.revision, 1);
  assert.equal(initial.asOf, STATE_DATE);
  assert.equal(Object.keys(initial.practices).length, 97);
  assert.equal(Object.keys(initial.sources).length, 18);
  assert.deepEqual(Object.values(initial.practices).reduce((acc, record) => { acc[record.kind] = (acc[record.kind] || 0) + 1; return acc; }, {}), { 'thinking-method': 15, 'pstack-skill': 36, 'pstack-principle': 24, 'pstack-playbook': 22 });
  assert.equal(Object.values(initial.practices).every((record) => evaluatePractice(initial, record.id).recommendable), true);
  assert.equal(Object.values(initial.practices).every((record) => record.reviewStatus === 'verified'), true);
  assert.deepEqual(summarizePracticeState(initial), {
    revision: 1, asOf: STATE_DATE, total: 97, recommendable: 97,
    byKind: { 'thinking-method': { total: 15, recommendable: 15 }, 'pstack-skill': { total: 36, recommendable: 36 }, 'pstack-principle': { total: 24, recommendable: 24 }, 'pstack-playbook': { total: 22, recommendable: 22 } },
    sourceCount: 18, historyCount: 1,
  });
  assert.equal(initial.history[0].action, 'baseline');
  assert.equal(initial.snapshots[0].revision, 1);
});

check('content hashes cover definitions; original pstack solution links are not overclaimed', () => {
  assert.equal(initial.practices['method-first-principles'].contentHash, sha256(canonicalJson(baseline.thinkingMethods[0])));
  assert.equal(initial.practices['method-first-principles'].recordVersion, '1.0.0');
  assert.equal(initial.practices['method-first-principles'].reviewScope, baseline.thinkingMethodReview.note);
  const skill = initial.practices['pstack-skill:poteto-help'];
  assert.deepEqual(skill.originalRef, { collection: 'meta.pstackSkills', id: 'poteto-help' });
  assert.deepEqual(skill.links, { solutionIds: ['plan-08'], chapterIds: [], principleIds: [] });
  assert.equal(skill.recordVersion, '5.3.0-baseline:r1');
  assert.equal(Object.values(initial.practices).filter((record) => record.kind !== 'thinking-method').every((record) => record.links.chapterIds.length === 0 && record.links.principleIds.length === 0), true);
});

/* TTL numeric boundaries */
check('freshness uses lastCheckedAt + ttlDays; boundary day is fresh and next day expires', () => {
  const internal = initial.sources['ade-r31-design'];
  const pstack = initial.sources['src-b57692b69684'];
  assert.equal(sourceFreshness(internal, '2027-06-23'), 'fresh');
  assert.equal(sourceFreshness(internal, '2027-06-24'), 'expired');
  assert.equal(sourceFreshness(pstack, '2027-06-22'), 'fresh');
  assert.equal(sourceFreshness(pstack, '2027-06-23'), 'expired');
  const assessment = sourceAssessment(internal, '2027-06-24');
  assert.equal(assessment.freshness, 'expired');
  assert.equal(assessment.expiresAt, '2027-06-23');
  assert.equal(assessment.licenseStatus, 'verified');
  assert.equal(assessment.reviewStatus, 'verified');
  throws(() => sourceFreshness(internal, '2026-12-24'), /precedes lastCheckedAt/);
  const onBoundary = summarizePracticeState(initial, { asOf: '2027-06-23' });
  assert.equal(onBoundary.byKind['thinking-method'].recommendable, 15);
  assert.equal(onBoundary.byKind['pstack-skill'].recommendable, 0);
  assert.equal(onBoundary.recommendable, 15);
});

/* Source availability and license are independent from review */
let unavailable;
check('unreachable source blocks linked methods but keeps verified review state and ID', () => {
  const before = structuredClone(initial);
  unavailable = setSourceAvailability(initial, change({ sourceId: 'ade-r31-design', availability: 'unreachable' }));
  assert.deepEqual(initial, before, 'transition mutated previous state');
  assert.equal(unavailable.revision, 2);
  assert.equal(unavailable.sources['ade-r31-design'].reviewStatus, 'verified');
  assert.equal(unavailable.sources['ade-r31-design'].license.status, 'verified');
  assert.equal(unavailable.sources['ade-r31-design'].availability, 'unreachable');
  for (const method of baseline.thinkingMethods) {
    const result = evaluatePractice(unavailable, method.id);
    assert.equal(result.recommendable, false);
    assert.equal(result.reviewStatus, 'verified');
    assert.equal(result.freshness, 'unreachable');
    assert.ok(result.reasons.includes('source:ade-r31-design:unreachable'));
    assert.equal(result.reasons.some((reason) => reason.startsWith('review:')), false);
  }
  assert.equal(Object.keys(unavailable.practices).length, 97);
  assert.equal(evaluatePractice(unavailable, 'pstack-skill:poteto-help').recommendable, true);
  assert.deepEqual(unavailable.history.at(-1).details, { from: 'active', to: 'unreachable' });
});

check('license status change blocks independently while review status stays verified', () => {
  const licenseUnverified = setSourceLicenseStatus(initial, change({ sourceId: 'ade-r31-design', status: 'unverified' }));
  assert.equal(licenseUnverified.sources['ade-r31-design'].reviewStatus, 'verified');
  assert.equal(licenseUnverified.sources['ade-r31-design'].license.status, 'unverified');
  assert.equal(licenseUnverified.sources['ade-r31-design'].license.reuse, 'link-only');
  const result = evaluatePractice(licenseUnverified, 'method-first-principles');
  assert.equal(result.recommendable, false);
  assert.equal(result.reviewStatus, 'verified');
  assert.equal(result.freshness, 'fresh');
  assert.deepEqual(result.reasons, ['license:ade-r31-design:unverified']);
  assert.equal(licenseUnverified.history.at(-1).details.reviewUnchanged, 'verified');
  const licenseDenied = setSourceLicenseStatus(initial, change({ sourceId: 'ade-r31-design', status: 'denied' }));
  assert.deepEqual(evaluatePractice(licenseDenied, 'method-first-principles').reasons, ['license:ade-r31-design:denied']);
  const declaredAllowed = setSourceLicenseStatus(initial, change({ sourceId: 'ade-r31-design', status: 'declared' }));
  assert.equal(evaluatePractice(declaredAllowed, 'method-first-principles').recommendable, true);
});

check('availability and license mutations are atomic clone-on-write', () => {
  const snapshot = structuredClone(initial);
  const next = setSourceLicenseStatus(initial, change({ sourceId: 'src-b57692b69684', status: 'denied' }));
  assert.deepEqual(initial, snapshot);
  assert.notEqual(next, initial);
  assert.equal(next.sources['src-b57692b69684'].license.status, 'denied');
  assert.equal(next.sources['src-b57692b69684'].reviewStatus, 'verified');
  assert.equal(next.sources['src-b57692b69684'].availability, 'active');
  assert.equal(next.practices['pstack-skill:poteto-help'].reviewStatus, 'verified');
  assert.equal(evaluatePractice(next, 'pstack-skill:poteto-help').recommendable, false);
});

/* Review lifecycle */
let rejected;
check('practice review lifecycle excludes rejected/candidate/retired and is reversible without changing ID', () => {
  rejected = reviewPractice(initial, change({ practiceId: 'method-occam', decision: 'reject', evidenceRefs: ['test:independent-rejection'] }));
  assert.equal(rejected.practices['method-occam'].reviewStatus, 'rejected');
  assert.equal(rejected.practices['method-occam'].evidenceRefs[0], 'test:independent-rejection');
  assert.deepEqual(evaluatePractice(rejected, 'method-occam').reasons, ['review:rejected']);
  assert.equal(Object.hasOwn(rejected.practices, 'method-occam'), true);
  assert.equal(initial.practices['method-occam'].reviewStatus, 'verified');

  const reopened = reviewPractice(rejected, change({ practiceId: 'method-occam', decision: 'reopen', evidenceRefs: ['test:reopen'] }));
  assert.equal(reopened.practices['method-occam'].reviewStatus, 'candidate');
  assert.deepEqual(evaluatePractice(reopened, 'method-occam').reasons, ['review:candidate']);
  const verified = reviewPractice(reopened, change({ practiceId: 'method-occam', decision: 'verify', evidenceRefs: ['test:reverify'] }));
  assert.equal(verified.practices['method-occam'].reviewStatus, 'verified');
  assert.equal(evaluatePractice(verified, 'method-occam').recommendable, true);

  const retired = reviewPractice(verified, change({ practiceId: 'method-occam', decision: 'retire', replacementId: 'method-marginal-returns', evidenceRefs: ['test:retire'] }));
  assert.equal(retired.practices['method-occam'].reviewStatus, 'retired');
  assert.equal(retired.practices['method-occam'].supersededBy, 'method-marginal-returns');
  assert.equal(retired.practices['method-marginal-returns'].reviewStatus, 'verified');
  const assessment = evaluatePractice(retired, 'method-occam');
  assert.equal(assessment.recommendable, false);
  assert.ok(assessment.reasons.includes('review:retired'));
  assert.ok(assessment.reasons.includes('superseded:method-marginal-returns'));
  throws(() => reviewPractice(initial, change({ practiceId: 'method-occam', decision: 'verify', evidenceRefs: ['test:bad-transition'] })), /cannot verify from review status verified/);
  throws(() => reviewPractice(initial, change({ practiceId: 'method-occam', decision: 'reject', evidenceRefs: [] })), /non-empty text array/);
  throws(() => reviewPractice(initial, change({ practiceId: 'no-method', decision: 'reject', evidenceRefs: ['test:none'] })), /unknown practice/);
});

check('replacement validates existence and cycles; retired and replacement records retain stable IDs', () => {
  const linked = setReplacement(initial, change({ practiceId: 'method-compounding', replacementId: 'method-marginal-returns' }));
  assert.equal(linked.practices['method-compounding'].supersededBy, 'method-marginal-returns');
  assert.equal(linked.practices['method-compounding'].reviewStatus, 'verified');
  assert.equal(evaluatePractice(linked, 'method-compounding').recommendable, false);
  assert.equal(evaluatePractice(linked, 'method-marginal-returns').recommendable, true);
  throws(() => setReplacement(linked, change({ practiceId: 'method-marginal-returns', replacementId: 'method-compounding' })), /cycle/);
  throws(() => setReplacement(initial, change({ practiceId: 'method-compounding', replacementId: 'method-compounding' })), /another practice/);
  throws(() => setReplacement(initial, change({ practiceId: 'method-compounding', replacementId: 'no-such-method' })), /unknown replacement practice/);
  throws(() => reviewPractice(initial, change({ practiceId: 'method-compounding', decision: 'reject', replacementId: 'method-marginal-returns', evidenceRefs: ['test:bad-replacement'] })), /only retirement/);
  const impact = getPracticeImpact(linked, 'method-marginal-returns');
  assert.deepEqual(impact.replacedPracticeIds, ['method-compounding']);
});

/* Impact analysis */
check('impact traces every affected practice, solution and source without hidden mutations', () => {
  const methods = getPracticeImpact(initial, 'ade-r31-design');
  assert.equal(methods.targetType, 'source');
  assert.equal(methods.affectedPracticeIds.length, 15);
  assert.equal(methods.currentlyRecommendableIds.length, 15);
  assert.equal(methods.solutionIds.length, 13);
  assert.equal(methods.chapterIds.length, 13);
  assert.equal(methods.principleIds.length, 13);
  assert.deepEqual(methods.affectedPracticeIds, baseline.thinkingMethods.map((method) => method.id).sort());
  assert.ok(methods.solutionIds.includes('plan-09'));
  const pstack = getPracticeImpact(initial, 'src-b57692b69684');
  assert.equal(pstack.affectedPracticeIds.length, 82);
  assert.equal(pstack.currentlyRecommendableIds.length, 82);
  assert.equal(pstack.solutionIds.length, 42);
  assert.equal(pstack.chapterIds.length, 0);
  assert.equal(pstack.sourceIds.length, 1);
  const single = getPracticeImpact(initial, 'method-first-principles');
  assert.deepEqual(single.affectedPracticeIds, ['method-first-principles']);
  assert.deepEqual(single.sourceIds, ['ade-r31-design']);
  const blocked = getPracticeImpact(unavailable, 'ade-r31-design');
  assert.equal(blocked.affectedPracticeIds.length, 15);
  assert.deepEqual(blocked.currentlyRecommendableIds, []);
  throws(() => getPracticeImpact(initial, 'does-not-exist'), /impact target not found/);
});

/* Deterministic recommendations */
check('recommendation is deterministic, ranks risk then signals, returns primary plus <=2 alternatives', () => {
  const high = recommendThinkingMethods(initial, { risk: 'high', signals: ['goal-unclear'] });
  assert.equal(high.primary.methodId, 'method-first-principles');
  assert.equal(high.primary.ruleId, 'R31-TM-01');
  assert.equal(high.primary.score, 7);
  assert.deepEqual(high.alternatives.map((item) => item.methodId), ['method-second-order-thinking', 'method-inversion']);
  assert.deepEqual(high.recommendedIds, ['method-first-principles', 'method-second-order-thinking', 'method-inversion']);
  assert.equal(high.recommendedIds.length, 3);
  assert.equal(new Set(high.recommendedIds).size, 3);
  assert.equal(high.aiRequired, false);
  assert.equal(high.recommendations, undefined);
  assert.equal(high.candidates, undefined);
  assert.equal(high.candidateMethods, undefined);

  const bottleneck = recommendThinkingMethods(initial, { risk: 'high', signals: ['delivery-wait', 'rework'] });
  assert.equal(bottleneck.primary.methodId, 'method-bottleneck');
  assert.equal(bottleneck.primary.score, 11);
  assert.equal(bottleneck.alternatives.length, 2);
  assert.equal(bottleneck.primary.riskMatch, true);
  assert.deepEqual(bottleneck.primary.matchedSignals, ['delivery-wait', 'rework']);

  const low = recommendThinkingMethods(initial, { risk: 'low', signals: [] });
  assert.equal(low.primary.methodId, 'method-compounding');
  assert.equal(low.alternatives.every((item) => item.riskMatch && item.matchedSignals.length === 0), true);
  assert.equal(low.recommendedIds.every((id) => ['method-compounding', 'method-occam', 'method-leverage'].includes(id)), true);

  const signalOnly = recommendThinkingMethods(initial, { risk: 'low', signals: ['goal-unclear'] });
  assert.equal(signalOnly.primary.methodId, 'method-first-principles');
  assert.equal(signalOnly.primary.riskMatch, false);
  assert.equal(signalOnly.primary.score, 4);
  assert.deepEqual(recommendThinkingMethods(initial, { risk: 'high', signals: ['goal-unclear'] }), high);
});

check('skip suppresses the primary and alternatives; all methods can be skipped without AI', () => {
  const skipped = recommendThinkingMethods(initial, { risk: 'high', signals: ['goal-unclear'] }, { skippedIds: ['method-first-principles'] });
  assert.equal(skipped.recommendedIds.includes('method-first-principles'), false);
  assert.deepEqual(skipped.skippedIds, ['method-first-principles']);
  assert.equal(skipped.primary.methodId, 'method-second-order-thinking');
  assert.equal(skipped.recommendedIds.length, 3);
  assert.equal(skipped.eligibleCount, 15);
  const allSkipped = recommendThinkingMethods(initial, { risk: 'high', signals: ['goal-unclear'] }, { skippedIds: baseline.thinkingMethods.map((method) => method.id) });
  assert.equal(allSkipped.primary, null);
  assert.deepEqual(allSkipped.alternatives, []);
  assert.deepEqual(allSkipped.recommendedIds, []);
  assert.equal(allSkipped.eligibleCount, 15);
  assert.equal(allSkipped.availableIds.length, 15);
  const reduced = recommendThinkingMethods(initial, {}, { limit: 2 });
  assert.equal(reduced.primary.methodId, 'method-first-principles');
  assert.equal(reduced.alternatives.length, 1);
  throws(() => recommendThinkingMethods(initial, {}, { skippedIds: ['missing-method'] }), /unknown method/);
  throws(() => recommendThinkingMethods(initial, {}, { limit: 4 }), /limit must be 1\.\.3/);
  throws(() => recommendThinkingMethods(initial, { risk: 'extreme' }), /risk must be/);
});

check('blocked methods never enter recommendations; optional AI does not gate eligibility', () => {
  const noMethods = recommendThinkingMethods(unavailable, { risk: 'high', signals: ['goal-unclear'] });
  assert.equal(noMethods.primary, null);
  assert.deepEqual(noMethods.recommendedIds, []);
  assert.equal(noMethods.eligibleCount, 0);
  assert.equal(summarizePracticeState(unavailable).byKind['thinking-method'].recommendable, 0);
  const noGroups = summarizePracticeState(setSourceAvailability(initial, change({ sourceId: 'src-b57692b69684', availability: 'stale' })));
  assert.equal(noGroups.byKind['thinking-method'].recommendable, 15);
  assert.equal(noGroups.byKind['pstack-skill'].recommendable, 0);
  assert.equal(noGroups.byKind['pstack-principle'].recommendable, 0);
  assert.equal(noGroups.byKind['pstack-playbook'].recommendable, 0);
  const licenseDenied = recommendThinkingMethods(setSourceLicenseStatus(initial, change({ sourceId: 'ade-r31-design', status: 'denied' })), { risk: 'high' });
  assert.equal(licenseDenied.primary, null);
});

check('formatted method is ordinary text with uses, non-uses, instruction, evidence, links and stop condition', () => {
  const text = formatThinkingMethod(initial, 'method-first-principles');
  assert.match(text, /^【第一性原理】R31-TM-01 · method-first-principles/);
  for (const heading of ['规则状态：可进入默认推荐', '用途：', '适用：', '不适用：', '普通指令：', '预期输出：', '典型反例：', '证据与判断：', '停止条件：', '关联解法：plan-09', '关联章节：ch-35、ch-14', '可选 AI：非必需；', '可跳过：是']) assert.ok(text.includes(heading), `missing ${heading}`);
  const blocked = formatThinkingMethod(unavailable, 'method-first-principles');
  assert.match(blocked, /规则状态：不进入默认推荐（source:ade-r31-design:unreachable）/);
  const rejectedText = formatThinkingMethod(rejected, 'method-occam');
  assert.match(rejectedText, /规则状态：不进入默认推荐（review:rejected）/);
  throws(() => formatThinkingMethod(initial, 'first-principles'), /unknown thinking method/);
});

/* Rollbacks across independent operations */
check('rollback creates a new revision, restores full previous snapshots, and preserves history', () => {
  let state = initial;
  state = setSourceAvailability(state, change({ sourceId: 'ade-r31-design', availability: 'unreachable' }));
  state = setSourceLicenseStatus(state, change({ sourceId: 'src-b57692b69684', status: 'denied' }));
  state = reviewPractice(state, change({ practiceId: 'method-occam', decision: 'reject', evidenceRefs: ['test:rollback'] }));
  state = setReplacement(state, change({ practiceId: 'method-compounding', replacementId: 'method-marginal-returns' }));
  assert.equal(state.revision, 5);
  const rolled = rollbackPracticeState(state, change({ toRevision: 1, actor: 'auditor', reason: 'restore verified baseline' }));
  assert.equal(rolled.revision, 6);
  assert.equal(rolled.history.length, 6);
  assert.equal(rolled.history.at(-1).action, 'rollback');
  assert.deepEqual(rolled.history.at(-1).details, { fromRevision: 5, toRevision: 1 });
  assert.deepEqual(rolled.sources, initial.sources);
  assert.deepEqual(rolled.practices, initial.practices);
  assert.equal(rolled.snapshots.length, 6);
  assert.equal(rolled.snapshots.at(-1).restoredFromRevision, 1);
  assert.equal(evaluatePractice(rolled, 'method-occam').recommendable, true);
  assert.equal(summarizePracticeState(rolled).recommendable, 97);
  assert.equal(state.practices['method-occam'].reviewStatus, 'rejected');
  const after = reviewPractice(rolled, change({ practiceId: 'method-occam', decision: 'reject', evidenceRefs: ['test:after-rollback'] }));
  assert.equal(after.practices['method-occam'].reviewStatus, 'rejected');
  assert.equal(after.revision, 7);
  throws(() => rollbackPracticeState(state, change({ toRevision: 5 })), /earlier revision/);
  throws(() => rollbackPracticeState(state, change({ toRevision: 99 })), /earlier revision/);
  throws(() => rollbackPracticeState(state, change({ toRevision: 0 })), /target revision invalid/);
});

check('rollback can restore an intermediate revision and does not delete later history', () => {
  const state2 = setSourceAvailability(initial, change({ sourceId: 'ade-r31-design', availability: 'unreachable' }));
  const state3 = setSourceLicenseStatus(state2, change({ sourceId: 'ade-r31-design', status: 'denied' }));
  const rollbackTo2 = rollbackPracticeState(state3, change({ toRevision: 2 }));
  assert.equal(rollbackTo2.revision, 4);
  assert.equal(rollbackTo2.sources['ade-r31-design'].availability, 'unreachable');
  assert.equal(rollbackTo2.sources['ade-r31-design'].license.status, 'verified');
  assert.equal(rollbackTo2.history.length, 4);
  assert.deepEqual(rollbackTo2.history.map((entry) => entry.action), ['baseline', 'source-availability', 'source-license', 'rollback']);
});

console.log(`\nR31-06 practical governance: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const { name, error } of failures) console.error(`\n${name}\n${error.stack}`);
  process.exit(1);
}

/* Keep this output available for evidence without writing generated artifacts. */
console.log(JSON.stringify({
  root: path.relative(ROOT, path.dirname(fileURLToPath(import.meta.url))),
  baselinePractices: Object.keys(initial.practices).length,
  baselineSources: Object.keys(initial.sources).length,
  thinkingMethods: baseline.thinkingMethods.length,
  originalKnowledge: indexKnowledge(corpus).total,
  recommendationOrder: [...new Set(baseline.thinkingMethods.map((method) => method.name))],
}, null, 2));
