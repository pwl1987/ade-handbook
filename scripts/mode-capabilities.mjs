import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const DEFAULT_DATA_PATH = fileURLToPath(new URL('../content/mode-capabilities.json', import.meta.url));
const MODE_IDS = ['basic', 'ai', 'github', 'smart'];
const MODE_LABELS = ['基础', 'AI', 'GitHub', '综合'];
const CAPABILITY_ROWS = [
  ['requirementDiscovery', '需求发现'],
  ['goal', 'Goal'],
  ['diagnosis', '诊断'],
  ['recommendation', '推荐'],
  ['agentFeedback', 'Agent反馈'],
  ['practiceKnowledge', '实践知识'],
  ['acceptance', '验收'],
  ['disconnectedFailure', '未连接/失败'],
  ['plainSkill', '普通/Skill']
];
const LEVELS = ['available', 'degraded', 'disabled', 'manual', 'not-applicable', 'mixed', 'unspecified'];
const REQUIREMENTS = ['ai.connected', 'ai.consent', 'github.connected', 'github.readAllowed'];
const ROUTE_IDS = ['simple', 'specialized', 'complex'];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const fail = (message) => { throw new Error(`mode-capabilities: ${message}`); };
const ensure = (condition, message) => { if (!condition) fail(message); };
const cloneJson = (value) => JSON.parse(JSON.stringify(value));

export function loadModeCapabilities(filePath = DEFAULT_DATA_PATH) {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  validateModeCapabilities(data);
  return data;
}

export function validateModeCapabilities(data) {
  ensure(isObject(data), 'root must be an object');
  ensure(data.schemaVersion === '1.0', 'schemaVersion must be 1.0');
  ensure(data.kind === 'mode-capabilities-rules', 'kind must be mode-capabilities-rules');
  ensure(isText(data.description), 'description must be non-empty');
  ensure(isObject(data.source), 'source must be an object');
  ensure(data.source.designCandidate === 'V5.4 R3.1', 'source.designCandidate must be V5.4 R3.1');
  ensure(/^[a-f0-9]{40}$/.test(data.source.baselineSHA || ''), 'source.baselineSHA must be a 40-char SHA');
  ensure(isText(data.source.spec) && isText(data.source.designSchema), 'source paths must be present');

  ensure(Array.isArray(data.modes) && data.modes.length === 4, 'exactly four modes required');
  ensure(same(data.modes.map((mode) => mode?.id), MODE_IDS), 'mode ids/order must be basic, ai, github, smart');
  ensure(same(data.modes.map((mode) => mode?.label), MODE_LABELS), 'mode labels must be 基础, AI, GitHub, 综合');
  for (const [index, mode] of data.modes.entries()) {
    ensure(same(Object.keys(mode).sort(), ['id', 'label']), `modes[${index}] keys must be id,label`);
  }
  ensure(same(data.levelEnum, LEVELS), 'levelEnum must preserve the seven allowed tokens');

  ensure(Array.isArray(data.capabilities) && data.capabilities.length === 9, 'exactly nine capability rows required');
  ensure(
    same(data.capabilities.map((row) => [row?.id, row?.label]), CAPABILITY_ROWS),
    'capability row ids/labels/order must match the nine design rows'
  );
  let inheritCount = 0;
  for (const [rowIndex, row] of data.capabilities.entries()) {
    ensure(same(Object.keys(row).sort(), ['cells', 'id', 'label']), `capabilities[${rowIndex}] keys must be cells,id,label`);
    ensure(isObject(row.cells) && same(Object.keys(row.cells), MODE_IDS), `${row.id} must contain cells for four modes in order`);
    for (const modeId of MODE_IDS) {
      const cell = row.cells[modeId];
      ensure(isObject(cell), `${row.id}.${modeId} must be an object`);
      const allowedKeys = cell.inherits === undefined ? ['description', 'level'] : ['description', 'inherits', 'level'];
      ensure(same(Object.keys(cell).sort(), allowedKeys), `${row.id}.${modeId} has unexpected keys`);
      ensure(isText(cell.description), `${row.id}.${modeId}.description must be non-empty`);
      ensure(cell.level === 'unspecified', `${row.id}.${modeId}.level must remain unspecified`);
      if (cell.description === '同左') {
        ensure(cell.inherits === 'basic', `${row.id}.${modeId} 同左 must inherit basic`);
        inheritCount += 1;
      } else {
        ensure(cell.inherits === undefined, `${row.id}.${modeId} only 同左 cells may inherit`);
      }
    }
  }
  ensure(inheritCount === 3, 'exactly three 同左 cells must inherit basic');
  ensure(
    same(data.capabilities.find((row) => row.id === 'plainSkill')?.cells.ai?.inherits, 'basic')
      && same(data.capabilities.find((row) => row.id === 'plainSkill')?.cells.github?.inherits, 'basic')
      && same(data.capabilities.find((row) => row.id === 'plainSkill')?.cells.smart?.inherits, 'basic'),
    'only plainSkill ai/github/smart may inherit basic'
  );

  const modeRules = data.modeDecisionRules;
  ensure(isObject(modeRules), 'modeDecisionRules must be an object');
  ensure(modeRules.requestedModeField === 'requestedMode', 'requestedModeField must be requestedMode');
  const availability = modeRules.availability;
  ensure(isObject(availability) && same(Object.keys(availability), MODE_IDS), 'availability must define four modes in order');
  ensure(same(availability.basic, { alwaysAvailable: true, requires: [] }), 'basic must be always available without requirements');
  const expectedRequires = {
    ai: ['ai.connected', 'ai.consent'],
    github: ['github.connected', 'github.readAllowed'],
    smart: ['ai.connected', 'ai.consent', 'github.connected', 'github.readAllowed']
  };
  for (const modeId of ['ai', 'github', 'smart']) {
    ensure(availability[modeId]?.alwaysAvailable === false, `${modeId}.alwaysAvailable must be false`);
    ensure(same(availability[modeId]?.requires, expectedRequires[modeId]), `${modeId} requirements are not the expected independent checks`);
  }
  const reasons = modeRules.disabledReasons;
  ensure(isObject(reasons) && same(Object.keys(reasons), REQUIREMENTS), 'disabledReasons must cover every requirement once');
  const reasonCodes = Object.values(reasons).map((reason) => reason?.code);
  ensure(reasonCodes.every(isText) && new Set(reasonCodes).size === reasonCodes.length, 'disabled reason codes must be unique non-empty text');
  for (const requirement of REQUIREMENTS) {
    ensure(isText(reasons[requirement]?.message), `disabled reason ${requirement} needs a message`);
  }
  for (const key of ['unmetRequirements', 'unknownMode']) {
    ensure(isText(modeRules[key]?.code) && isText(modeRules[key]?.message), `${key} needs code and message`);
  }
  const fallback = modeRules.failureFallback;
  ensure(isObject(fallback) && fallback.to === 'basic', 'failureFallback.to must be basic');
  ensure(isText(fallback.reasonCode) && isText(fallback.onUnknownFailure) && isText(fallback.message), 'failureFallback needs code, unknown code and message');
  ensure(Array.isArray(fallback.triggers) && fallback.triggers.length > 0 && fallback.triggers.every(isText), 'failureFallback.triggers must be non-empty text');
  ensure(same(fallback.triggers, [...new Set(fallback.triggers)]), 'failureFallback triggers must be unique');
  for (const key of ['goal', 'scope', 'nonGoals', 'confirmedSelections', 'unknowns', 'nextActions']) {
    ensure(Array.isArray(fallback.preserve) && fallback.preserve.includes(key), `failureFallback.preserve missing ${key}`);
  }

  const routing = data.complexityRouting;
  ensure(isObject(routing), 'complexityRouting must be an object');
  ensure(routing.explicitField === 'complexity', 'complexityRouting.explicitField must be complexity');
  ensure(same(routing.allowedExplicit, ROUTE_IDS), 'allowedExplicit must be simple, specialized, complex');
  ensure(same(routing.priority, ['complex', 'specialized', 'simple']), 'routing priority must be complex, specialized, simple');
  ensure(routing.defaultRoute === 'simple', 'routing default must be simple');
  ensure(Array.isArray(routing.routes) && same(routing.routes.map((route) => route?.id), ROUTE_IDS), 'routes must define simple, specialized, complex');
  const routeProfiles = { simple: 'prompt-only', specialized: 'lightweight', complex: 'complete' };
  for (const route of routing.routes) {
    ensure(isRoute(route), `route ${route?.id} needs label, description and profile fields`);
    ensure(route.goalProfile === routeProfiles[route.id], `route ${route.id} goalProfile mismatch`);
    ensure(route.requiresFullGoal === (route.id === 'complex'), `route ${route.id} requiresFullGoal mismatch`);
    ensure(route.skillsRequired === false, `route ${route.id} must not require a Skill`);
  }
  ensure(Array.isArray(routing.signals) && routing.signals.length > 0, 'routing signals must be non-empty');
  const signalCodes = routing.signals.map((signal) => signal?.code);
  ensure(signalCodes.every(isText) && new Set(signalCodes).size === signalCodes.length, 'routing signal codes must be unique text');
  for (const signal of routing.signals) {
    ensure(isText(signal.label) && ROUTE_IDS.includes(signal.route), `signal ${signal.code} needs label and known route`);
  }
  ensure(Array.isArray(routing.rules) && routing.rules.length > 0, 'routing rules must be non-empty');
  for (const rule of routing.rules) {
    ensure(isText(rule?.id) && ROUTE_IDS.includes(rule?.route), 'each routing rule needs id and known route');
    ensure(
      Array.isArray(rule.whenAnySignals) && rule.whenAnySignals.length > 0
        && rule.whenAnySignals.every((code) => signalCodes.includes(code)),
      `routing rule ${rule.id} references unknown signals`
    );
    ensure(rule.whenAnySignals.every((code) => routing.signals.find((signal) => signal.code === code).route === rule.route), `routing rule ${rule.id} mixes routes`);
  }
  return true;
}

function isRoute(route) {
  return isObject(route) && isText(route.id) && isText(route.label) && isText(route.description)
    && isText(route.goalProfile) && typeof route.requiresFullGoal === 'boolean' && typeof route.skillsRequired === 'boolean';
}

export function getCapabilityCell(data, capabilityId, modeId) {
  ensure(isObject(data) && Array.isArray(data.capabilities), 'capability data is required');
  ensure(MODE_IDS.includes(modeId), `unknown mode ${modeId}`);
  const row = data.capabilities.find((entry) => entry.id === capabilityId);
  ensure(Boolean(row), `unknown capability ${capabilityId}`);
  return { rowId: row.id, rowLabel: row.label, modeId, ...cloneJson(row.cells[modeId]) };
}

export function evaluateModeAvailability(requestedMode, runtime = {}, data = loadModeCapabilities()) {
  ensure(isObject(runtime), 'runtime must be an object');
  const rules = data.modeDecisionRules;
  if (typeof requestedMode !== 'string' || !Object.hasOwn(rules.availability, requestedMode)) {
    return {
      requestedMode,
      activeMode: 'basic',
      status: 'fallback',
      fallbackUsed: true,
      reasonCode: rules.unknownMode.code,
      missingRequirements: [],
      reasons: [{ code: rules.unknownMode.code, message: rules.unknownMode.message }]
    };
  }
  const modeRule = rules.availability[requestedMode];
  const missingRequirements = modeRule.requires.filter((requirement) => runtime[requirement] !== true);
  if (missingRequirements.length === 0) {
    return {
      requestedMode,
      activeMode: requestedMode,
      status: 'available',
      fallbackUsed: false,
      reasonCode: 'OK',
      missingRequirements: [],
      reasons: []
    };
  }
  return {
    requestedMode,
    activeMode: 'basic',
    status: 'fallback',
    fallbackUsed: true,
    reasonCode: rules.unmetRequirements.code,
    missingRequirements,
    reasons: missingRequirements.map((requirement) => ({ requirement, ...rules.disabledReasons[requirement] }))
  };
}

export function evaluateAllModes(runtime = {}, data = loadModeCapabilities()) {
  ensure(isObject(runtime), 'runtime must be an object');
  return Object.fromEntries(MODE_IDS.map((modeId) => [modeId, evaluateModeAvailability(modeId, runtime, data)]));
}

export function decideMode({ requestedMode, runtime = {}, failureCode = null, state = {} } = {}, data = loadModeCapabilities()) {
  ensure(isObject(runtime), 'runtime must be an object');
  if (failureCode !== null && failureCode !== undefined) {
    ensure(isText(failureCode), 'failureCode must be non-empty text when provided');
    const fallback = data.modeDecisionRules.failureFallback;
    ensure(isObject(state), 'state must be an object');
    const preservedState = {};
    for (const key of fallback.preserve) {
      if (Object.hasOwn(state, key)) preservedState[key] = cloneJson(state[key]);
    }
    const normalizedFailure = fallback.triggers.includes(failureCode) ? failureCode : fallback.onUnknownFailure;
    return {
      requestedMode,
      activeMode: fallback.to,
      status: requestedMode === fallback.to ? 'available' : 'fallback',
      fallbackUsed: requestedMode !== fallback.to,
      reasonCode: fallback.reasonCode,
      failureCode: normalizedFailure,
      missingRequirements: [],
      reasons: [{ code: fallback.reasonCode, message: fallback.message }],
      preservedState
    };
  }
  return evaluateModeAvailability(requestedMode, runtime, data);
}

export function routeComplexity(input = {}, data = loadModeCapabilities()) {
  ensure(isObject(input), 'complexity input must be an object');
  const routing = data.complexityRouting;
  let routeId;
  let reason;
  let matchedSignals = [];
  if (Object.hasOwn(input, 'complexity') && input.complexity !== null && input.complexity !== undefined) {
    ensure(routing.allowedExplicit.includes(input.complexity), `unknown explicit complexity ${JSON.stringify(input.complexity)}`);
    routeId = input.complexity;
    reason = 'explicit';
  } else {
    const signals = input.signals ?? [];
    ensure(Array.isArray(signals) && signals.every(isText), 'signals must be an array of non-empty strings');
    const knownSignals = new Set(routing.signals.map((signal) => signal.code));
    const unknownSignals = signals.filter((signal) => !knownSignals.has(signal));
    ensure(unknownSignals.length === 0, `unknown routing signal ${JSON.stringify(unknownSignals[0])}`);
    const matchedRule = routing.rules.find((rule) => rule.whenAnySignals.some((signal) => signals.includes(signal)));
    routeId = matchedRule?.route ?? routing.defaultRoute;
    matchedSignals = matchedRule ? matchedRule.whenAnySignals.filter((signal) => signals.includes(signal)) : [];
    reason = matchedRule ? 'signal' : 'default';
  }
  const route = routing.routes.find((entry) => entry.id === routeId);
  ensure(Boolean(route), `missing route definition ${routeId}`);
  return {
    route: route.id,
    label: route.label,
    goalProfile: route.goalProfile,
    requiresFullGoal: route.requiresFullGoal,
    skillsRequired: route.skillsRequired,
    description: route.description,
    reason,
    matchedSignals
  };
}
