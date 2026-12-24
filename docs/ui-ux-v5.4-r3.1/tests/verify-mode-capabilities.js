#!/usr/bin/env node
// R31-02 deterministic mode availability, disabled reasons, fallback and complexity routing.
// Uses Node built-ins only; reads the shared rule data and writes only mode-capabilities-result.txt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  decideMode,
  evaluateAllModes,
  evaluateModeAvailability,
  getCapabilityCell,
  loadModeCapabilities,
  routeComplexity,
  validateModeCapabilities,
} from '../../../scripts/mode-capabilities.mjs';

const testsDir = path.dirname(fileURLToPath(import.meta.url));
const resultPath = path.join(testsDir, 'mode-capabilities-result.txt');
const data = loadModeCapabilities();
const results = [];
let passCount = 0;
let failCount = 0;

const clone = (value) => structuredClone(value);
const text = (value) => JSON.stringify(value);
const check = (condition, message) => {
  if (!condition) throw new Error(message);
};
const same = (left, right, message) => check(text(left) === text(right), `${message}: got ${text(left)}`);
const throws = (fn, pattern, message) => {
  let error;
  try {
    fn();
  } catch (caught) {
    error = caught;
  }
  check(error instanceof Error && pattern.test(error.message), `${message}: got ${error ? error.message : 'no error'}`);
};
const test = (name, fn) => {
  try {
    fn();
    passCount += 1;
    results.push(`PASS ${name}`);
  } catch (error) {
    failCount += 1;
    results.push(`FAIL ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
};

test('data-shape: 4 modes, 9 rows, 36 cells and 3 inheritance links', () => {
  check(validateModeCapabilities(data) === true, 'validation must return true');
  same(data.modes.map((mode) => mode.label), ['基础', 'AI', 'GitHub', '综合'], 'mode labels');
  check(data.capabilities.length === 9, 'row count');
  const cells = data.capabilities.flatMap((row) => Object.values(row.cells));
  check(cells.length === 36, 'cell count');
  check(cells.filter((cell) => cell.inherits === 'basic').length === 3, 'inheritance count');
});

test('data-levels-unchanged: every cell remains unspecified', () => {
  const levels = new Set(data.capabilities.flatMap((row) => Object.values(row.cells).map((cell) => cell.level)));
  same([...levels], ['unspecified'], 'levels');
  check(data.capabilities.find((row) => row.id === 'plainSkill').cells.ai.inherits === 'basic', 'AI inheritance');
  check(!data.capabilities.slice(0, -1).some((row) => Object.values(row.cells).some((cell) => cell.inherits)), 'non-plainSkill inheritance');
});

test('basic: always available without AI or GitHub', () => {
  const result = evaluateModeAvailability('basic', {}, data);
  same(result, {
    requestedMode: 'basic',
    activeMode: 'basic',
    status: 'available',
    fallbackUsed: false,
    reasonCode: 'OK',
    missingRequirements: [],
    reasons: [],
  }, 'basic result');
});

test('ai: available only with connection and explicit consent', () => {
  const ready = evaluateModeAvailability('ai', { 'ai.connected': true, 'ai.consent': true }, data);
  check(ready.activeMode === 'ai' && ready.status === 'available', 'AI ready');
  const denied = evaluateModeAvailability('ai', { 'ai.connected': true, 'ai.consent': false }, data);
  check(denied.activeMode === 'basic' && denied.fallbackUsed, 'AI fallback');
  same(denied.missingRequirements, ['ai.consent'], 'missing AI consent');
  same(denied.reasons.map((reason) => reason.code), ['AI_CONSENT_REQUIRED'], 'AI consent reason');
});

test('ai: connected alone is insufficient and truthy non-booleans do not count', () => {
  const result = evaluateModeAvailability('ai', { 'ai.connected': true, 'ai.consent': 'true' }, data);
  same(result.missingRequirements, ['ai.consent'], 'strict true for consent');
  check(result.activeMode === 'basic', 'must fallback');
  same(evaluateModeAvailability('ai', {}, data).missingRequirements, ['ai.connected', 'ai.consent'], 'both missing');
});

test('github: available only with connection and read authorisation', () => {
  const ready = evaluateModeAvailability('github', { 'github.connected': true, 'github.readAllowed': true }, data);
  check(ready.activeMode === 'github' && ready.status === 'available', 'GitHub ready');
  const denied = evaluateModeAvailability('github', { 'github.connected': true }, data);
  check(denied.activeMode === 'basic' && denied.fallbackUsed, 'GitHub fallback');
  same(denied.missingRequirements, ['github.readAllowed'], 'missing read authorisation');
  same(denied.reasons.map((reason) => reason.code), ['GITHUB_READ_NOT_AUTHORIZED'], 'read reason');
});

test('smart: requires all four independent conditions and falls back on any missing one', () => {
  const all = { 'ai.connected': true, 'ai.consent': true, 'github.connected': true, 'github.readAllowed': true };
  const ready = evaluateModeAvailability('smart', all, data);
  check(ready.activeMode === 'smart' && ready.status === 'available', 'smart ready');
  for (const requirement of Object.keys(all)) {
    const partial = { ...all, [requirement]: false };
    const denied = evaluateModeAvailability('smart', partial, data);
    check(denied.activeMode === 'basic' && denied.fallbackUsed, `smart fallback on ${requirement}`);
    same(denied.missingRequirements, [requirement], `smart missing ${requirement}`);
    same(denied.reasons.map((reason) => reason.code), [data.modeDecisionRules.disabledReasons[requirement].code], `reason ${requirement}`);
  }
});

test('unknown-mode: falls back to basic with explicit reason', () => {
  const result = evaluateModeAvailability('turbo', {}, data);
  check(result.activeMode === 'basic' && result.fallbackUsed, 'unknown mode fallback');
  same(result.reasonCode, 'UNKNOWN_MODE', 'unknown mode code');
});

test('disabled-reasons: every unmet condition has a unique code and message', () => {
  const reasons = data.modeDecisionRules.disabledReasons;
  same(Object.keys(reasons), ['ai.connected', 'ai.consent', 'github.connected', 'github.readAllowed'], 'reason keys');
  check(new Set(Object.values(reasons).map((reason) => reason.code)).size === 4, 'unique codes');
  check(Object.values(reasons).every((reason) => reason.message.trim().length > 0), 'non-empty messages');
});

test('all-modes: evaluation is independent and reports each mode request', () => {
  const all = evaluateAllModes({}, data);
  same(Object.keys(all), ['basic', 'ai', 'github', 'smart'], 'mode report keys');
  check(all.basic.activeMode === 'basic', 'basic ready');
  check(['ai', 'github', 'smart'].every((mode) => all[mode].activeMode === 'basic' && all[mode].fallbackUsed), 'other modes fallback');
});

test('failure-fallback: every declared runtime failure returns to basic and preserves state', () => {
  const rules = data.modeDecisionRules.failureFallback;
  const state = Object.fromEntries(rules.preserve.map((key, index) => [key, [`value-${index}`]]));
  state.extraSensitivePlaceholder = 'not-preserved';
  const before = clone(state);
  for (const failureCode of rules.triggers) {
    const result = decideMode({ requestedMode: 'smart', runtime: {}, failureCode, state }, data);
    check(result.activeMode === 'basic' && result.status === 'fallback' && result.fallbackUsed, `fallback ${failureCode}`);
    same(result.reasonCode, rules.reasonCode, 'failure reason');
    same(result.failureCode, failureCode, 'failure code preserved');
    same(result.preservedState, Object.fromEntries(rules.preserve.map((key) => [key, state[key]])), 'preserved state');
    check(!('extraSensitivePlaceholder' in result.preservedState), 'unlisted state not copied');
  }
  same(state, before, 'input state not mutated');
});

test('failure-unknown: unknown failure is normalised, not echoed as trusted code', () => {
  const result = decideMode({ requestedMode: 'ai', failureCode: 'SOMETHING_NEW', state: { goal: 'G1', extra: 1 } }, data);
  same(result.failureCode, 'RUNTIME_FAILURE', 'normalised failure code');
  same(result.preservedState, { goal: 'G1' }, 'only declared fields preserved');
});

test('failure-basic: already-basic request stays available while report remains basic', () => {
  const result = decideMode({ requestedMode: 'basic', failureCode: 'TIMEOUT' }, data);
  check(result.activeMode === 'basic' && result.status === 'available' && result.fallbackUsed === false, 'basic no fallback');
  same(result.reasonCode, 'RUNTIME_FAILURE_FALLBACK', 'failure still visible');
});

test('failure-negative: blank failure code and non-object runtime are rejected', () => {
  throws(() => decideMode({ requestedMode: 'ai', failureCode: '  ' }, data), /failureCode must be non-empty/, 'blank failure');
  throws(() => evaluateModeAvailability('ai', null, data), /runtime must be an object/, 'null runtime');
  throws(() => decideMode({ requestedMode: 'ai', state: null, failureCode: 'TIMEOUT' }, data), /state must be an object/, 'null state');
});

test('cell-read: prototype-facing read API returns all 36 cells without changing levels', () => {
  const cell = getCapabilityCell(data, 'plainSkill', 'smart');
  same(cell, { rowId: 'plainSkill', rowLabel: '普通/Skill', modeId: 'smart', description: '同左', level: 'unspecified', inherits: 'basic' }, 'cell');
  cell.level = 'available';
  check(getCapabilityCell(data, 'plainSkill', 'smart').level === 'unspecified', 'returned cell must be a copy');
  throws(() => getCapabilityCell(data, 'missing', 'basic'), /unknown capability/, 'unknown capability');
  throws(() => getCapabilityCell(data, 'goal', 'missing'), /unknown mode/, 'unknown cell mode');
});

test('routing-default: no explicit complexity or signals goes to prompt-only simple', () => {
  const result = routeComplexity({}, data);
  check(result.route === 'simple' && result.goalProfile === 'prompt-only', 'default route');
  check(result.requiresFullGoal === false && result.skillsRequired === false, 'simple does not force Goal or Skill');
  same(result.reason, 'default', 'reason');
});

test('routing-explicit: all three explicit routes override signals', () => {
  for (const route of data.complexityRouting.allowedExplicit) {
    const result = routeComplexity({ complexity: route, signals: ['highRiskAuthorization'] }, data);
    check(result.route === route, `explicit ${route}`);
    same(result.reason, 'explicit', 'explicit reason');
    check(result.requiresFullGoal === (route === 'complex'), `full goal flag ${route}`);
    check(result.skillsRequired === false, `no forced skill ${route}`);
  }
});

test('routing-signals: every signal maps to its declared route', () => {
  for (const signal of data.complexityRouting.signals) {
    const result = routeComplexity({ signals: [signal.code] }, data);
    check(result.route === signal.route, `signal ${signal.code}`);
    same(result.matchedSignals, [signal.code], `matched ${signal.code}`);
    same(result.reason, 'signal', 'signal reason');
  }
});

test('routing-priority: complex wins over specialized; specialized beats default', () => {
  const result = routeComplexity({ signals: ['uiOrArchitecture', 'independentReview', 'singleSpecializedTask'] }, data);
  check(result.route === 'complex' && result.requiresFullGoal, 'complex priority');
  same(result.matchedSignals, ['independentReview'], 'only complex-rule signals reported');
  check(routeComplexity({ signals: ['singleSpecializedTask'] }, data).route === 'specialized', 'specialized route');
  throws(() => routeComplexity({ signals: ['unknown-free-text'] }, data), /unknown routing signal/, 'unknown signal');
});

test('routing-negative: malformed complexity/signals are rejected rather than guessed', () => {
  throws(() => routeComplexity({ complexity: 'unknown' }, data), /unknown explicit complexity/, 'bad explicit');
  throws(() => routeComplexity({ complexity: 3 }, data), /unknown explicit complexity/, 'numeric explicit');
  throws(() => routeComplexity({ signals: 'singleSpecializedTask' }, data), /signals must be an array/, 'string signals');
  throws(() => routeComplexity({ signals: ['unknown-free-text'] }, data), /unknown routing signal/, 'unknown signal');
  throws(() => routeComplexity(null, data), /input must be an object/, 'null input');
});

test('determinism: outputs are stable and inputs are not mutated', () => {
  const runtime = { 'ai.connected': true };
  const input = { signals: ['uiOrArchitecture', 'testOrRelease'] };
  const dataBefore = text(data);
  const runtimeBefore = text(runtime);
  const inputBefore = text(input);
  const first = decideMode({ requestedMode: 'smart', runtime }, data);
  const second = decideMode({ requestedMode: 'smart', runtime }, data);
  same(first, second, 'repeat decision');
  same(routeComplexity(input, data), routeComplexity(input, data), 'repeat route');
  check(text(data) === dataBefore && text(runtime) === runtimeBefore && text(input) === inputBefore, 'inputs must not mutate');
});

const invalidCases = [
  ['missing-mode', (d) => d.modes.pop()],
  ['changed-mode-label', (d) => { d.modes[1].label = '人工智能'; }],
  ['changed-level-from-unspecified', (d) => { d.capabilities[0].cells.basic.level = 'available'; }],
  ['empty-description', (d) => { d.capabilities[0].cells.basic.description = ''; }],
  ['inheritance-on-non-plainSkill', (d) => { d.capabilities[0].cells.ai.inherits = 'basic'; }],
  ['inheritance-without-同左', (d) => { d.capabilities[8].cells.ai.description = '改写'; }],
  ['missing-ai-consent-requirement', (d) => { d.modeDecisionRules.availability.ai.requires = ['ai.connected']; }],
  ['changed-smart-requirements', (d) => { d.modeDecisionRules.availability.smart.requires.pop(); }],
  ['duplicate-disabled-code', (d) => { d.modeDecisionRules.disabledReasons['ai.consent'].code = d.modeDecisionRules.disabledReasons['ai.connected'].code; }],
  ['fallback-not-basic', (d) => { d.modeDecisionRules.failureFallback.to = 'smart'; }],
  ['missing-preserved-state-key', (d) => { d.modeDecisionRules.failureFallback.preserve.pop(); }],
  ['unknown-rule-signal', (d) => { d.complexityRouting.rules[0].whenAnySignals.push('not-a-signal'); }],
  ['mixed-routing-rule', (d) => { d.complexityRouting.rules[0].whenAnySignals.push('uiOrArchitecture'); }],
  ['invalid-signal-route', (d) => { d.complexityRouting.signals[0].route = 'other'; }],
];

for (const [name, mutate] of invalidCases) {
  test(`validation-negative[${name}]: invalid rule data is rejected`, () => {
    const draft = clone(data);
    mutate(draft);
    throws(() => validateModeCapabilities(draft), /mode-capabilities:/, name);
  });
}

const output = `${results.join('\n')}\nSUMMARY ${passCount} PASS / ${failCount} FAIL\nVERDICT ${failCount === 0 ? 'PASS' : 'FAIL'}\n`;
fs.writeFileSync(resultPath, output, 'utf8');
process.stdout.write(output);
if (failCount > 0) process.exitCode = 1;
