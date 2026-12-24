const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '../../..');
const SHA = 'a'.repeat(40);
const OTHER_SHA = 'b'.repeat(40);
const REPO = 'pwl1987/ade-handbook';
const RUN_URL = 'https://github.com/pwl1987/ade-handbook/actions/runs/424242';
const OBSERVED = '2026-12-24T15:50:00Z';

function baseBundle() {
  return {
    schemaVersion: '1.0',
    kind: 'evidence-status-protocol',
    subject: { repo: REPO, sha: SHA, ref: 'design/v5.4-r3.1' },
    dimensions: {
      evidence: '部分证实',
      verification: '未测试',
      knowledge: '已审核',
      runtime: '演示'
    },
    coverage: {
      read: ['docs/ui-ux-v5.4-r3.1/设计规范.md'],
      unread: [{ scope: '真实浏览器与生产接口', reason: '无权限' }]
    },
    ci: {
      provider: 'github-actions',
      repo: REPO,
      sha: SHA,
      runId: 424242,
      status: 'success',
      observedAt: OBSERVED,
      url: RUN_URL
    },
    facts: [
      {
        id: 'F1',
        type: 'repository-file',
        fact: '设计规范第 5 节保留四维枚举及固定 SHA 要求。',
        repo: REPO,
        ref: 'design/v5.4-r3.1',
        sha: SHA,
        path: 'docs/ui-ux-v5.4-r3.1/设计规范.md',
        line: 26,
        source: '设计规范原文',
        url: 'https://github.com/pwl1987/ade-handbook/blob/' + SHA + '/docs/ui-ux-v5.4-r3.1/%E8%AE%BE%E8%AE%A1%E8%A7%84%E8%8C%83.md#L26',
        observedAt: OBSERVED,
        coverage: '已读第 25–33 行；未把历史演示升级成生产实测。',
        status: '部分证实'
      },
      {
        id: 'F2',
        type: 'test',
        fact: '本地规则测试报告成功数；仅为该命令的局部结果。',
        repo: REPO,
        sha: SHA,
        source: 'node docs/ui-ux-v5.4-r3.1/tests/verify-evidence-status.js',
        observedAt: OBSERVED,
        coverage: '仅本次运行的正反例，不覆盖真实浏览器或外部 API。',
        testOutcome: 'passed',
        status: '已证实'
      },
      {
        id: 'F3',
        type: 'ci-run',
        fact: '工作流运行记录为 success；不据此写成生产或人工验收通过。',
        repo: REPO,
        sha: SHA,
        source: 'GitHub Actions 运行记录（测试夹具）',
        url: RUN_URL,
        observedAt: OBSERVED,
        coverage: '仅 CI 运行结论字段。',
        status: '已证实'
      }
    ],
    inferences: [
      {
        id: 'I1',
        inference: '规则校验可以拒绝缺口，但不能代替真实行为验收。',
        method: 'rule',
        basis: 'R31-04 要求正反例覆盖缺 evidenceIds、悬空引用、非法枚举与已审核不等于实测。',
        evidenceIds: ['F1', 'F2'],
        counterEvidenceIds: [],
        uncertainty: '未进行真实浏览器、生产接口或独立复核。',
        confidence: 0.8
      }
    ],
    unknowns: [
      {
        id: 'U1',
        unknown: '真实 GitHub API 与浏览器行为尚未读取或执行。',
        reason: '无权限',
        coverage: '本夹具未访问网络，也没有浏览器运行证据。'
      }
    ],
    recommendations: [
      {
        id: 'R1',
        recommendation: '保留状态为局部规则验收，继续在后续任务实现界面与行为验收。',
        nextStep: '在 R31-05 前先核对授权与原型约束。',
        acceptance: '每次展示状态都标明来源与范围，审核不冒充实测。',
        taskId: 'R31-05',
        evidenceIds: ['F1', 'F2']
      }
    ]
  };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function main() {
  const mod = await import(pathToFileURL(path.join(ROOT, 'scripts/evidence-status.mjs')).href);
  const {
    STATUS_ENUMS, FACT_TYPES, TEST_OUTCOMES, CI_STATUSES, UNKNOWN_REASONS,
    loadEvidenceStatusSchema, validateEvidenceProtocol, summarizeEvidenceStatus, assertEvidenceCurrent
  } = mod;
  let passed = 0;
  let failed = 0;
  function test(name, fn) {
    try {
      fn();
      passed += 1;
      console.log('PASS ' + name);
    } catch (error) {
      failed += 1;
      console.error('FAIL ' + name + ' :: ' + (error && error.stack ? error.stack : error));
    }
  }
  function rejects(name, pattern, mutate) {
    test(name, () => {
      const bundle = baseBundle();
      mutate(bundle);
      assert.throws(() => validateEvidenceProtocol(bundle), pattern);
    });
  }
  function accepts(name, mutate) {
    test(name, () => {
      const bundle = baseBundle();
      mutate(bundle);
      validateEvidenceProtocol(bundle);
    });
  }

  test('01 schema is Draft 2020-12 JSON and enum copy matches the design constants', () => {
    const schema = loadEvidenceStatusSchema();
    assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
    assert.deepEqual(schema.$defs.dimensions.properties.evidence.enum, ['已证实', '部分证实', '未知', '存在冲突']);
    assert.deepEqual(schema.$defs.dimensions.properties.verification.enum, ['通过', '失败', '未测试', '阻塞', '不适用']);
    assert.deepEqual(schema.$defs.dimensions.properties.knowledge.enum, ['候选', '已审核', '已发布', '已淘汰']);
    assert.deepEqual(schema.$defs.dimensions.properties.runtime.enum, ['未连接', '连接中', '已连接', '异常', '演示']);
    assert.equal(fs.statSync(path.join(ROOT, 'docs/ui-ux-v5.4-r3.1/R31-04-evidence-status.schema.json')).isFile(), true);
  });

  test('02 base bundle: reviewed and not measured, with independent green CI allowed', () => {
    const bundle = baseBundle();
    const summary = validateEvidenceProtocol(bundle);
    assert.deepEqual(summary, {
      protocolVersion: '1.0',
      subject: { repo: REPO, sha: SHA, ref: 'design/v5.4-r3.1' },
      dimensions: { evidence: '部分证实', verification: '未测试', knowledge: '已审核', runtime: '演示' },
      ciStatus: 'success',
      reviewed: true,
      measured: false,
      reviewedNotMeasured: true,
      ciMeasuredSeparately: true
    });
    assert.deepEqual(summarizeEvidenceStatus(bundle), summary);
  });

  test('03 validation does not mutate or coerce statuses', () => {
    const bundle = baseBundle();
    const before = clone(bundle);
    validateEvidenceProtocol(bundle);
    assert.deepEqual(bundle, before);
    assert.equal(bundle.dimensions.verification, '未测试');
    assert.equal(bundle.dimensions.knowledge, '已审核');
  });

  test('04 confirmed passed test and pending CI can coexist; CI does not decide verification', () => {
    const bundle = baseBundle();
    bundle.dimensions.verification = '通过';
    bundle.ci.status = 'pending';
    const summary = validateEvidenceProtocol(bundle);
    assert.equal(summary.measured, true);
    assert.equal(summary.reviewedNotMeasured, false);
    assert.equal(summary.ciStatus, 'pending');
  });

  test('05 confirmed failed test supports verification 失败 independently of CI success', () => {
    const bundle = baseBundle();
    bundle.facts[1].testOutcome = 'failed';
    bundle.dimensions.verification = '失败';
    const summary = validateEvidenceProtocol(bundle);
    assert.equal(summary.measured, true);
    assert.equal(summary.ciStatus, 'success');
  });

  accepts('06 semantic inference with confidence 0 is accepted', (bundle) => {
    bundle.inferences[0].method = 'semantic';
    bundle.inferences[0].confidence = 0;
  });

  accepts('07 unknown verification 阻塞/不适用 and CI not-run require no fake run', (bundle) => {
    bundle.dimensions.verification = '阻塞';
    bundle.ci = { provider: 'github-actions', repo: REPO, sha: SHA, runId: null, status: 'not-run', observedAt: OBSERVED, url: null };
  });

  test('08 not-run and unavailable CI statuses require null URL', () => {
    for (const status of ['not-run', 'unavailable']) {
      const bundle = baseBundle();
      bundle.ci = { provider: 'github-actions', repo: REPO, sha: SHA, runId: null, status, observedAt: OBSERVED, url: null };
      assert.equal(validateEvidenceProtocol(bundle).ciStatus, status);
    }
  });

  rejects('09 CI green cannot establish verification 通过 without a confirmed test fact', /confirmed test fact with testOutcome passed/, (bundle) => {
    bundle.facts = bundle.facts.filter((fact) => fact.id !== 'F2');
    bundle.inferences[0].evidenceIds = ['F1', 'F3'];
    bundle.recommendations[0].evidenceIds = ['F1', 'F3'];
    bundle.dimensions.verification = '通过';
  });
  rejects('10 unconfirmed passed test cannot establish verification 通过', /confirmed test fact with testOutcome passed/, (bundle) => {
    bundle.facts[1].status = '部分证实';
    bundle.dimensions.verification = '通过';
  });
  rejects('11 passed test cannot establish verification 失败', /testOutcome failed/, (bundle) => {
    bundle.dimensions.verification = '失败';
  });
  rejects('12 missing inference evidenceIds is rejected', /inferences\[0\]: missing required key.*evidenceIds/, (bundle) => {
    delete bundle.inferences[0].evidenceIds;
  });
  rejects('13 empty inference evidenceIds is rejected', /evidenceIds: must contain at least one fact id/, (bundle) => {
    bundle.inferences[0].evidenceIds = [];
  });
  rejects('14 dangling inference evidence reference is rejected', /dangling evidence reference\(s\): F404/, (bundle) => {
    bundle.inferences[0].evidenceIds.push('F404');
  });
  rejects('15 duplicate supporting evidence is rejected', /evidenceIds: must not contain duplicate ids/, (bundle) => {
    bundle.inferences[0].evidenceIds.push('F1');
  });
  rejects('16 dangling counter-evidence reference is rejected', /counterEvidenceIds: dangling evidence reference\(s\): F500/, (bundle) => {
    bundle.inferences[0].counterEvidenceIds = ['F500'];
  });
  rejects('17 same fact as supporting and counter evidence is rejected', /counter-evidence cannot also be supporting evidence/, (bundle) => {
    bundle.inferences[0].counterEvidenceIds = ['F1'];
  });
  rejects('18 missing recommendation evidenceIds is rejected', /recommendations\[0\]: missing required key.*evidenceIds/, (bundle) => {
    delete bundle.recommendations[0].evidenceIds;
  });
  rejects('19 empty recommendation evidenceIds is rejected', /evidenceIds: must contain at least one fact id/, (bundle) => {
    bundle.recommendations[0].evidenceIds = [];
  });
  rejects('20 dangling recommendation evidence reference is rejected', /dangling evidence reference\(s\): F999/, (bundle) => {
    bundle.recommendations[0].evidenceIds = ['F999'];
  });
  rejects('21 recommendation without taskId or solutionId is rejected', /must identify taskId and\/or solutionId/, (bundle) => {
    delete bundle.recommendations[0].taskId;
  });
  accepts('22 recommendation with solutionId only is accepted', (bundle) => {
    delete bundle.recommendations[0].taskId;
    bundle.recommendations[0].solutionId = 'SOL-001';
  });
  rejects('23 illegal verification enum is rejected', /dimensions\.verification: must be one of/, (bundle) => {
    bundle.dimensions.verification = '绿色' ;
  });
  rejects('24 illegal knowledge enum is rejected', /dimensions\.knowledge: must be one of/, (bundle) => {
    bundle.dimensions.knowledge = '实测通过';
  });
  rejects('25 illegal runtime enum is rejected', /dimensions\.runtime: must be one of/, (bundle) => {
    bundle.dimensions.runtime = 'ok';
  });
  rejects('26 illegal evidence enum is rejected', /dimensions\.evidence: must be one of/, (bundle) => {
    bundle.dimensions.evidence = 'verified';
  });
  rejects('27 illegal fact status is rejected', /facts\[0\]\.status: must be one of/, (bundle) => {
    bundle.facts[0].status = '已审核';
  });
  rejects('28 test fact missing testOutcome is rejected', /test facts require one of/, (bundle) => {
    delete bundle.facts[1].testOutcome;
  });
  rejects('29 testOutcome on non-test fact is rejected', /is allowed only on test facts/, (bundle) => {
    bundle.facts[0].testOutcome = 'passed';
  });
  rejects('30 duplicate fact ids are rejected', /facts: ids must be unique/, (bundle) => {
    bundle.facts[1].id = 'F1';
  });
  rejects('31 ids must be unique across sections', /ids: must be unique across facts/, (bundle) => {
    bundle.recommendations[0].id = 'F1';
  });
  rejects('32 abbreviated SHA is rejected', /subject\.sha: must be a fixed full 40-character/, (bundle) => {
    bundle.subject.sha = 'abc1234';
  });
  rejects('33 uppercase SHA is rejected', /subject\.sha: must be a fixed full 40-character/, (bundle) => {
    bundle.subject.sha = 'A'.repeat(40);
  });
  rejects('34 fact SHA must match the fixed subject SHA', /facts\[0\]\.sha: must match subject\.sha/, (bundle) => {
    bundle.facts[0].sha = OTHER_SHA;
  });
  rejects('35 fact repository must match the fixed subject repository', /facts\[0\]\.repo: must match subject\.repo/, (bundle) => {
    bundle.facts[0].repo = 'someone/else';
  });
  rejects('36 CI SHA must match subject SHA', /ci\.sha: must match subject\.sha/, (bundle) => {
    bundle.ci.sha = OTHER_SHA;
  });
  rejects('37 CI repository must match subject repository', /ci\.repo: must match subject\.repo/, (bundle) => {
    bundle.ci.repo = 'someone/else';
  });
  rejects('38 illegal CI status is rejected', /ci\.status: must be one of/, (bundle) => {
    bundle.ci.status = 'green';
  });
  rejects('39 CI URL must belong to its runId', /run URL must end in \/runs\/<runId>/, (bundle) => {
    bundle.ci.url = 'https://github.com/pwl1987/ade-handbook/actions/runs/1';
  });
  rejects('40 observed CI status with null URL is rejected', /observed CI status requires a run URL/, (bundle) => {
    bundle.ci.url = null;
  });
  rejects('41 not-run CI with non-null URL is rejected', /not-run\/unavailable CI status must use url null/, (bundle) => {
    bundle.ci.status = 'not-run';
  });
  rejects('42 CI observedAt must be an ISO timestamp with offset', /ci\.observedAt: must be an ISO-8601 timestamp/, (bundle) => {
    bundle.ci.observedAt = '2026-12-24 15:50';
  });
  rejects('43 unknown reason must be an allowed enum', /unknowns\[0\]\.reason: must be one of/, (bundle) => {
    bundle.unknowns[0].reason = '懒得看';
  });
  rejects('44 unknown coverage is required', /unknowns\[0\]: missing required key.*coverage/, (bundle) => {
    delete bundle.unknowns[0].coverage;
  });
  rejects('45 unread coverage needs a reason', /coverage\.unread\[0\]\.reason: must be one of/, (bundle) => {
    bundle.coverage.unread[0].reason = '未知';
  });
  rejects('46 unread coverage needs a scope', /coverage\.unread\[0\]\.scope: must name the unread range/, (bundle) => {
    bundle.coverage.unread[0].scope = '';
  });
  rejects('47 duplicate read coverage is rejected', /coverage\.read: must not contain duplicates/, (bundle) => {
    bundle.coverage.read.push(bundle.coverage.read[0]);
  });
  rejects('48 evidence dimension needs a matching fact status', /dimensions\.evidence: must be supported by at least one fact with status 已证实/, (bundle) => {
    bundle.facts.forEach((fact) => { fact.status = '部分证实'; });
    bundle.dimensions.evidence = '已证实';
  });
  rejects('49 extra top-level field is rejected', /bundle: keys must be exactly/, (bundle) => {
    bundle.acceptance = '通过';
  });
  rejects('50 extra nested field is rejected', /facts\[0\]: unexpected key\(s\): rawStatus/, (bundle) => {
    bundle.facts[0].rawStatus = 'ok';
  });
  rejects('51 line without path is rejected', /facts\[0\]\.line: requires path/, (bundle) => {
    delete bundle.facts[0].path;
  });
  rejects('52 line must be a positive integer', /facts\[0\]\.line: must be a positive integer/, (bundle) => {
    bundle.facts[0].line = 0;
  });
  rejects('53 invalid observedAt is rejected', /facts\[0\]\.observedAt: must be an ISO-8601 timestamp/, (bundle) => {
    bundle.facts[0].observedAt = 'yesterday';
  });
  rejects('54 confidence above 1 is rejected', /confidence: when present must be a finite number from 0 to 1/, (bundle) => {
    bundle.inferences[0].confidence = 1.01;
  });
  rejects('55 empty inference uncertainty is rejected', /uncertainty: must state uncertainty/, (bundle) => {
    bundle.inferences[0].uncertainty = ' ';
  });
  rejects('56 invalid explicit subject ref is rejected', /subject\.ref: when present must be non-empty text/, (bundle) => {
    bundle.subject.ref = '';
  });
  test('57 evidence accepted by validator is current for same subject only, not after SHA or repo changes', () => {
    const bundle = baseBundle();
    validateEvidenceProtocol(bundle);
    assert.equal(assertEvidenceCurrent(bundle, { repo: REPO, sha: SHA }), true);
    assert.throws(() => assertEvidenceCurrent(bundle, { repo: REPO, sha: OTHER_SHA }), /stale evidence: bundle is bound to/);
    assert.throws(() => assertEvidenceCurrent(bundle, { repo: 'other/repo', sha: SHA }), /stale evidence: bundle is bound to/);
    assert.throws(() => assertEvidenceCurrent(bundle, { repo: REPO, sha: 'abc' }), /currentSubject: must provide repo and a full/);
  });
  accepts('58 empty evidence/unknown/recommendation arrays are accepted when statuses do not claim evidence', (bundle) => {
    bundle.facts = [];
    bundle.inferences = [];
    bundle.unknowns = [];
    bundle.recommendations = [];
    bundle.dimensions = { evidence: '未知', verification: '不适用', knowledge: '候选', runtime: '未连接' };
    bundle.coverage = { read: [], unread: [] };
    bundle.ci = { provider: 'github-actions', repo: REPO, sha: SHA, runId: null, status: 'not-run', observedAt: OBSERVED, url: null };
  });

  console.log(`SUMMARY ${passed} PASS / ${failed} FAIL / VERDICT ${failed === 0 ? 'PASS' : 'FAIL'}`);
  assert.equal(failed, 0);
  assert.equal(STATUS_ENUMS.verification.length, 5);
  assert.equal(FACT_TYPES.length, 7);
  assert.equal(TEST_OUTCOMES.length, 4);
  assert.equal(CI_STATUSES.length, 5);
  assert.equal(UNKNOWN_REASONS.length, 5);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
