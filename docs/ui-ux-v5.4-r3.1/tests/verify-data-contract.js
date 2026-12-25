#!/usr/bin/env node
// R3.1 design-candidate data contract verification.
// Uses Node built-ins only. Reads production inputs; writes only tests/contract-result.txt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const testsDir = path.dirname(__filename);
const packageDir = path.dirname(testsDir);
const repoRoot = path.resolve(packageDir, '..', '..');

const paths = {
  contract: path.join(packageDir, 'R3.1-data-contract.schema.json'),
  candidate: path.join(packageDir, 'design-candidate.json'),
  goal: path.join(packageDir, 'Goal.schema.json'),
  spec: path.join(packageDir, '设计规范.md'),
  prototype: path.join(packageDir, 'ADE-V5.4-R3.1-交互原型.html'),
  result: path.join(testsDir, 'contract-result.txt'),
};

const ROOT_KEYS = ['contractVersion', 'modeCapabilities', 'diagnosis', 'objectTypes', 'statusEnums'];
const MODE_IDS = ['basic', 'ai', 'github', 'smart'];
const MODE_LABELS = ['基础', 'AI', 'GitHub', '综合'];
const LEVELS = ['available', 'degraded', 'disabled', 'manual', 'not-applicable', 'mixed', 'unspecified'];
const CAPABILITY_ROWS = [
  ['requirementDiscovery', '需求发现'],
  ['goal', 'Goal'],
  ['diagnosis', '诊断'],
  ['recommendation', '推荐'],
  ['agentFeedback', 'Agent反馈'],
  ['practiceKnowledge', '实践知识'],
  ['acceptance', '验收'],
  ['disconnectedFailure', '未连接/失败'],
  ['plainSkill', '普通/Skill'],
];
const DIAGNOSIS_FIELDS = {
  facts: {
    required: ['id', 'fact', 'source'],
    optional: ['sha', 'date', 'coverage', 'status'],
  },
  inferences: {
    required: ['id', 'inference', 'rule', 'evidenceIds'],
    optional: ['confidence'],
  },
  unknowns: {
    required: ['id', 'unknown', 'reason'],
    optional: ['path'],
  },
  recommendations: {
    required: ['id', 'recommendation'],
    optional: ['solutionId', 'evidenceIds'],
  },
};
const OBJECT_TYPE_FIELDS = ['purpose', 'granularity', 'executable', 'typicalFields', 'navigationRole'];
const REQUIRED_OBJECT_TYPES = ['chapter', 'solution', 'skill', 'tool', 'source'];
const STATUS_ENUMS = {
  keys: ['evidence', 'verification', 'knowledge', 'runtime'],
};

const lines = [];
let passCount = 0;
let failCount = 0;
let warnCount = 0;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const clone = (value) => JSON.parse(JSON.stringify(value));
const errorText = (error) => (error instanceof Error ? error.message : String(error));
const clip = (text, max = 280) => (text.length > max ? `${text.slice(0, max)}…` : text);

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

function pass(name, detail) {
  passCount += 1;
  lines.push(`PASS ${name}: ${detail}`);
}

function fail(name, detail) {
  failCount += 1;
  lines.push(`FAIL ${name}: ${clip(String(detail).replace(/\s+/g, ' '), 360)}`);
}

function warn(name, detail) {
  warnCount += 1;
  lines.push(`WARN ${name}: ${detail}`);
}

function expectKeys(object, keys, at) {
  ensure(isObject(object), `${at} must be an object`);
  const actual = Object.keys(object);
  for (const key of keys) ensure(actual.includes(key), `${at} missing key ${key}`);
  for (const key of actual) ensure(keys.includes(key), `${at} unexpected key ${key}`);
}

function testPass(name, fn, detail) {
  try {
    fn();
    pass(name, typeof detail === 'function' ? detail() : detail);
    return true;
  } catch (error) {
    fail(name, errorText(error));
    return false;
  }
}

function negativeCase(name, fn, expectedPattern) {
  try {
    fn();
    fail(name, 'instance was accepted but must be rejected');
  } catch (error) {
    const message = errorText(error);
    if (expectedPattern && !expectedPattern.test(message)) {
      fail(name, `rejected for an unexpected reason: ${message}`);
      return;
    }
    pass(name, `rejected: ${message}`);
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function splitSpecRow(line) {
  const text = line.trim();
  ensure(text.startsWith('|') && text.endsWith('|'), `invalid markdown table row: ${text.slice(0, 80)}`);
  return text.slice(1, -1).split('|').map((cell) => cell.trim());
}

function parseSpec(markdown) {
  const specLines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const matrixHeaderIndex = specLines.findIndex((line) => line.trim() === '|能力|基础|AI|GitHub|综合|');
  ensure(matrixHeaderIndex >= 0, 'design spec capability matrix header not found');
  const matrixHeader = splitSpecRow(specLines[matrixHeaderIndex]);
  ensure(matrixHeader.length === 5 && matrixHeader[0] === '能力', 'design spec capability matrix header shape changed');
  const modeLabels = matrixHeader.slice(1);
  ensure(same(modeLabels, MODE_LABELS), `design spec mode labels mismatch: ${modeLabels.join('/')}`);

  const rows = [];
  for (let index = matrixHeaderIndex + 2; index < specLines.length; index += 1) {
    if (!specLines[index].trim().startsWith('|')) break;
    const cells = splitSpecRow(specLines[index]);
    ensure(cells.length === 5, `design spec matrix row ${index + 1} must have 5 cells`);
    rows.push({ label: cells[0], values: cells.slice(1), line: index + 1 });
  }
  ensure(rows.length === 9, `design spec matrix must have 9 capability rows; got ${rows.length}`);

  const statusHeaderIndex = specLines.findIndex((line) => line.trim() === '|维度|枚举|含义|');
  ensure(statusHeaderIndex >= 0, 'design spec status enum table header not found');
  const statusKeyByLabel = { 证据: 'evidence', 验证: 'verification', 知识: 'knowledge', 运行: 'runtime' };
  const statusEnums = {};
  for (let index = statusHeaderIndex + 2; index < specLines.length; index += 1) {
    if (!specLines[index].trim().startsWith('|')) break;
    const cells = splitSpecRow(specLines[index]);
    ensure(cells.length === 3, `design spec status row ${index + 1} must have 3 cells`);
    const key = statusKeyByLabel[cells[0]];
    ensure(Boolean(key), `unknown design spec status dimension: ${cells[0]}`);
    ensure(!(key in statusEnums), `duplicate design spec status dimension: ${cells[0]}`);
    statusEnums[key] = cells[1].split('/').map((value) => value.trim());
    ensure(statusEnums[key].every(isNonEmptyString), `empty status enum value in row ${index + 1}`);
  }
  ensure(same(Object.keys(statusEnums).sort(), STATUS_ENUMS.keys.slice().sort()), 'design spec must contain all four status groups');
  return { rows, modeLabels, statusEnums };
}

function validateContractStructure(contract) {
  expectKeys(contract, ROOT_KEYS, 'contract');
  ensure(contract.contractVersion === '1.0', `contractVersion must be "1.0"; got ${JSON.stringify(contract.contractVersion)}`);

  const modeCapabilities = contract.modeCapabilities;
  expectKeys(modeCapabilities, ['modes', 'levelEnum', 'capabilities'], 'modeCapabilities');
  ensure(Array.isArray(modeCapabilities.modes), 'modeCapabilities.modes must be an array');
  const modeIds = modeCapabilities.modes.map((mode) => (isObject(mode) ? mode.id : undefined));
  ensure(
    modeIds.length === 4 && same(modeIds, MODE_IDS),
    `modeCapabilities.modes must contain exactly 4 modes in order ${MODE_IDS.join(', ')}; got ${modeIds.join(', ')}`,
  );
  modeCapabilities.modes.forEach((mode, index) => {
    expectKeys(mode, ['id', 'label'], `modeCapabilities.modes[${index}]`);
    ensure(mode.label === MODE_LABELS[index], `modeCapabilities.modes[${index}].label must be ${MODE_LABELS[index]}`);
  });
  ensure(
    Array.isArray(modeCapabilities.levelEnum) && same(modeCapabilities.levelEnum, LEVELS),
    `modeCapabilities.levelEnum must be exactly [${LEVELS.join(', ')}]`,
  );

  ensure(Array.isArray(modeCapabilities.capabilities), 'modeCapabilities.capabilities must be an array');
  ensure(
    modeCapabilities.capabilities.length === CAPABILITY_ROWS.length,
    `modeCapabilities.capabilities must contain 9 rows; got ${modeCapabilities.capabilities.length}`,
  );
  const capabilityIds = modeCapabilities.capabilities.map((row) => (isObject(row) ? row.id : undefined));
  ensure(
    same(capabilityIds, CAPABILITY_ROWS.map(([id]) => id)),
    `modeCapabilities.capabilities row ids must be ${CAPABILITY_ROWS.map(([id]) => id).join(', ')}; got ${capabilityIds.join(', ')}`,
  );
  modeCapabilities.capabilities.forEach((row, rowIndex) => {
    const expected = CAPABILITY_ROWS[rowIndex];
    expectKeys(row, ['id', 'label', 'cells'], `modeCapabilities.capabilities[${rowIndex}]`);
    ensure(row.label === expected[1], `capability row ${row.id} label must be ${expected[1]}`);
    ensure(isObject(row.cells), `capability row ${row.id} cells must be an object`);
    ensure(same(Object.keys(row.cells).sort(), MODE_IDS.slice().sort()), `capability row ${row.id} cells must have keys ${MODE_IDS.join(', ')}`);
    for (const modeId of MODE_IDS) {
      const cell = row.cells[modeId];
      const at = `modeCapabilities.capabilities.${row.id}.cells.${modeId}`;
      ensure(isObject(cell), `${at} must be an object`);
      ensure(isNonEmptyString(cell.description), `${at}.description must be a non-empty string`);
      ensure(
        LEVELS.includes(cell.level),
        `${at}.level must be one of [${LEVELS.join(', ')}]; got ${JSON.stringify(cell.level)}`,
      );
      for (const key of Object.keys(cell)) {
        ensure(['description', 'level', 'inherits'].includes(key), `${at} unexpected key ${key}`);
      }
      if ('inherits' in cell) {
        ensure(modeId !== 'basic', `${at} basic cell cannot inherit another mode`);
        ensure(MODE_IDS.includes(cell.inherits) && cell.inherits !== modeId, `${at}.inherits must name another mode`);
        ensure(cell.inherits === 'basic', `${at}.inherits must be "basic"; got ${JSON.stringify(cell.inherits)}`);
      }
    }
  });

  expectKeys(contract.diagnosis, Object.keys(DIAGNOSIS_FIELDS), 'diagnosis');
  for (const [section, expected] of Object.entries(DIAGNOSIS_FIELDS)) {
    const sectionSchema = contract.diagnosis[section];
    const at = `diagnosis.${section}`;
    expectKeys(sectionSchema, ['type', 'items'], at);
    ensure(sectionSchema.type === 'array', `${at}.type must be "array"`);
    expectKeys(sectionSchema.items, ['type', 'additionalProperties', 'required', 'properties'], `${at}.items`);
    ensure(sectionSchema.items.type === 'object', `${at}.items.type must be "object"`);
    ensure(sectionSchema.items.additionalProperties === false, `${at}.items.additionalProperties must be false`);
    ensure(
      Array.isArray(sectionSchema.items.required) && same(sectionSchema.items.required, expected.required),
      `${at}.items.required must be [${expected.required.join(', ')}]`,
    );
    ensure(isObject(sectionSchema.items.properties), `${at}.items.properties must be an object`);
    const fieldNames = Object.keys(sectionSchema.items.properties);
    const expectedFields = [...expected.required, ...expected.optional];
    ensure(
      same(fieldNames.slice().sort(), expectedFields.slice().sort()),
      `${at} fields must be [${expectedFields.join(', ')}]; got [${fieldNames.join(', ')}]`,
    );
    for (const field of expectedFields) {
      const definition = sectionSchema.items.properties[field];
      ensure(isObject(definition), `${at}.${field} definition must be an object`);
      ensure(
        typeof definition.type === 'string' || Array.isArray(definition.enum),
        `${at}.${field} must declare a type or enum`,
      );
    }
  }
  ensure(
    same(contract.diagnosis.facts.items.properties.status.enum, contract.statusEnums.evidence),
    'diagnosis.facts.status enum must match statusEnums.evidence',
  );
  for (const [section, field] of [['inferences', 'evidenceIds'], ['recommendations', 'evidenceIds']]) {
    const definition = contract.diagnosis[section].items.properties[field];
    ensure(
      definition.type === 'array' && isObject(definition.items) && definition.items.type === 'string',
      `diagnosis.${section}.${field} must be an array of fact id strings`,
    );
    ensure(
      Number.isInteger(definition.minItems) && definition.minItems >= 1,
      `diagnosis.${section}.${field} must require at least one fact id`,
    );
  }
  ensure(
    contract.diagnosis.inferences.items.properties.confidence.type === 'number',
    'diagnosis.inferences.confidence must be a number when present',
  );

  ensure(isObject(contract.objectTypes), 'objectTypes must be an object');
  for (const objectType of REQUIRED_OBJECT_TYPES) {
    ensure(objectType in contract.objectTypes, `objectTypes missing required type: ${objectType}`);
  }
  for (const [objectType, definition] of Object.entries(contract.objectTypes)) {
    const at = `objectTypes.${objectType}`;
    for (const field of OBJECT_TYPE_FIELDS) ensure(field in definition, `${at} missing key ${field}`);
    for (const field of ['purpose', 'granularity', 'navigationRole']) {
      ensure(isNonEmptyString(definition[field]), `${at}.${field} must be a non-empty string`);
    }
    ensure(typeof definition.executable === 'boolean', `${at}.executable must be a boolean`);
    ensure(
      Array.isArray(definition.typicalFields) && definition.typicalFields.length > 0
        && definition.typicalFields.every(isNonEmptyString),
      `${at}.typicalFields must be a non-empty string array`,
    );
    ensure(
      new Set(definition.typicalFields).size === definition.typicalFields.length,
      `${at}.typicalFields must not contain duplicates`,
    );
  }

  expectKeys(contract.statusEnums, STATUS_ENUMS.keys, 'statusEnums');
  for (const group of STATUS_ENUMS.keys) {
    const values = contract.statusEnums[group];
    ensure(
      Array.isArray(values) && values.length > 0 && values.every(isNonEmptyString),
      `statusEnums.${group} must be a non-empty string array`,
    );
    ensure(new Set(values).size === values.length, `statusEnums.${group} must not contain duplicates`);
  }
}

function validateGoalAlignment(contract, goal) {
  ensure(isObject(goal) && isObject(goal.properties), 'Goal.schema.json properties missing');
  const evidenceSchema = goal.properties.evidence;
  ensure(isObject(evidenceSchema) && isObject(evidenceSchema.items) && isObject(evidenceSchema.items.properties), 'Goal.schema.json evidence.items.properties missing');
  const evidenceFields = Object.keys(evidenceSchema.items.properties);
  for (const field of ['id', 'type', 'source', 'sha', 'date', 'fact', 'coverage', 'status']) {
    ensure(evidenceFields.includes(field), `Goal.schema.json evidence item missing field ${field}`);
  }
  const factsFields = Object.keys(contract.diagnosis.facts.items.properties);
  ensure(!factsFields.includes('claim'), 'diagnosis.facts must not use claim');
  for (const field of factsFields) {
    ensure(evidenceFields.includes(field), `diagnosis.facts.${field} is not an existing Goal.schema.json evidence field name`);
  }
  const required = contract.diagnosis.facts.items.required;
  const optional = factsFields.filter((field) => !required.includes(field));
  ensure(same(required, ['id', 'fact', 'source']), 'diagnosis.facts required fields are not id/fact/source');
  ensure(same(optional, ['sha', 'date', 'coverage', 'status']), 'diagnosis.facts optional fields are not sha/date/coverage/status');
}

function validateConformance(contract, spec) {
  ensure(spec.rows.length === 9, `design spec matrix must have 9 rows; got ${spec.rows.length}`);
  const modeCapabilities = contract.modeCapabilities;
  ensure(modeCapabilities.capabilities.length === spec.rows.length, 'capability row count differs from design spec');
  ensure(
    same(modeCapabilities.modes.map((mode) => mode.label), spec.modeLabels),
    'contract mode labels differ from design spec header',
  );
  let cellCount = 0;
  let sameLeftCount = 0;
  for (let rowIndex = 0; rowIndex < modeCapabilities.capabilities.length; rowIndex += 1) {
    const row = modeCapabilities.capabilities[rowIndex];
    const specRow = spec.rows[rowIndex];
    ensure(row.label === specRow.label, `capability row ${row.id} label mismatch: expected ${specRow.label}; got ${row.label}`);
    for (let modeIndex = 0; modeIndex < MODE_IDS.length; modeIndex += 1) {
      const modeId = MODE_IDS[modeIndex];
      const cell = row.cells[modeId];
      ensure(
        cell.description === specRow.values[modeIndex],
        `description mismatch at ${row.id}.${modeId}: expected ${JSON.stringify(specRow.values[modeIndex])}; got ${JSON.stringify(cell.description)}`,
      );
      ensure(
        cell.level === 'unspecified',
        `${row.id}.${modeId}.level must stay "unspecified" this round; got ${JSON.stringify(cell.level)}`,
      );
      if (cell.description === '同左') {
        ensure(cell.inherits === 'basic', `${row.id}.${modeId} "同左" cell must inherit basic`);
        sameLeftCount += 1;
      } else {
        ensure(!('inherits' in cell), `${row.id}.${modeId} non-"同左" cell must not declare inherits`);
      }
      cellCount += 1;
    }
  }
  ensure(cellCount === 36, `expected 36 cells; got ${cellCount}`);
  ensure(sameLeftCount === 3, `expected 3 "同左" cells inheriting basic; got ${sameLeftCount}`);
  ensure(
    same(Object.keys(spec.statusEnums).sort(), STATUS_ENUMS.keys.slice().sort()),
    'design spec status enum groups differ from expected four',
  );
  for (const group of STATUS_ENUMS.keys) {
    ensure(isObject(contract.statusEnums), 'contract statusEnums is not an object');
    ensure(
      same(contract.statusEnums[group], spec.statusEnums[group]),
      `statusEnums.${group} differs from design spec: expected [${spec.statusEnums[group].join('/')}]`,
    );
  }
}

function matchesType(value, expectedType) {
  switch (expectedType) {
    case 'object': return isObject(value);
    case 'array': return Array.isArray(value);
    case 'string': return typeof value === 'string';
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'boolean': return typeof value === 'boolean';
    case 'null': return value === null;
    default: return false;
  }
}

function valueType(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function collectSchemaErrors(value, schema, at, errors) {
  ensure(isObject(schema), `${at}: schema must be an object`);
  if (Array.isArray(schema.enum)) {
    if (!schema.enum.includes(value)) {
      errors.push(`${at}: must be one of [${schema.enum.join('/')}]; got ${JSON.stringify(value)}`);
    }
    return;
  }
  if (typeof schema.type === 'string' && !matchesType(value, schema.type)) {
    errors.push(`${at}: expected ${schema.type}; got ${valueType(value)}`);
    return;
  }
  if (typeof value === 'string') {
    if (Number.isInteger(schema.minLength) && value.length < schema.minLength) {
      errors.push(`${at}: string is shorter than ${schema.minLength}`);
    }
    if (typeof schema.pattern === 'string' && !(new RegExp(schema.pattern)).test(value)) {
      errors.push(`${at}: string does not match ${schema.pattern}`);
    }
    return;
  }
  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) errors.push(`${at}: below minimum ${schema.minimum}`);
    if (typeof schema.maximum === 'number' && value > schema.maximum) errors.push(`${at}: above maximum ${schema.maximum}`);
    return;
  }
  if (Array.isArray(value)) {
    if (Number.isInteger(schema.minItems) && value.length < schema.minItems) {
      errors.push(`${at}: array has fewer than ${schema.minItems} item(s)`);
    }
    if (schema.uniqueItems === true) {
      const seen = new Set();
      value.forEach((item, index) => {
        const key = JSON.stringify(item);
        if (seen.has(key)) errors.push(`${at}[${index}]: duplicate item`);
        seen.add(key);
      });
    }
    if (isObject(schema.items)) {
      value.forEach((item, index) => collectSchemaErrors(item, schema.items, `${at}[${index}]`, errors));
    }
    return;
  }
  if (isObject(value)) {
    const properties = isObject(schema.properties) ? schema.properties : {};
    for (const required of Array.isArray(schema.required) ? schema.required : []) {
      if (!Object.hasOwn(value, required)) errors.push(`${at}: missing required property ${required}`);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(properties, key)) errors.push(`${at}.${key}: unexpected property`);
      }
    }
    for (const [key, definition] of Object.entries(properties)) {
      if (Object.hasOwn(value, key)) collectSchemaErrors(value[key], definition, `${at}.${key}`, errors);
    }
  }
}

function validateDiagnosisData(diagnosisData, contract) {
  ensure(isObject(diagnosisData), 'diagnosis data must be an object');
  const errors = [];
  const sectionNames = Object.keys(DIAGNOSIS_FIELDS);
  for (const section of sectionNames) {
    if (!Object.hasOwn(diagnosisData, section)) {
      errors.push(`diagnosis.${section}: missing section`);
      continue;
    }
    collectSchemaErrors(diagnosisData[section], contract.diagnosis[section], `diagnosis.${section}`, errors);
  }
  for (const key of Object.keys(diagnosisData)) {
    if (!sectionNames.includes(key)) errors.push(`diagnosis.${key}: unexpected section`);
  }
  if (errors.length > 0) throw new Error(errors.join('; '));

  const factIds = diagnosisData.facts.map((fact) => fact.id);
  const knownFactIds = new Set(factIds);
  if (knownFactIds.size !== factIds.length) errors.push('diagnosis.facts: id values must be unique');
  for (const section of ['inferences', 'recommendations']) {
    diagnosisData[section].forEach((item, index) => {
      if (!Object.hasOwn(item, 'evidenceIds')) return;
      for (const evidenceId of item.evidenceIds) {
        if (!knownFactIds.has(evidenceId)) {
          errors.push(`diagnosis.${section}[${index}].evidenceIds: unknown fact id ${JSON.stringify(evidenceId)}`);
        }
      }
    });
  }
  if (errors.length > 0) throw new Error(errors.join('; '));
}

function validateDesignCandidate(candidate) {
  const expected = {
    designCandidate: 'V5.4 R3.1',
    contentVersion: '5.3.0',
    referenceSHA: 'fefdd64deb64e4159ce8f46987962ac32c62dd69',
    contractFile: 'docs/ui-ux-v5.4-r3.1/R3.1-data-contract.schema.json',
    authority: 'design-candidate',
    note: '生产 content 未修改；设计候选身份独立记录',
  };
  expectKeys(candidate, Object.keys(expected), 'design-candidate.json');
  for (const [key, value] of Object.entries(expected)) {
    ensure(candidate[key] === value, `design-candidate.${key} must be ${JSON.stringify(value)}; got ${JSON.stringify(candidate[key])}`);
  }
  const referenced = path.resolve(repoRoot, candidate.contractFile);
  ensure(referenced === paths.contract, `design-candidate.contractFile resolves to ${referenced}, not ${paths.contract}`);
  ensure(fs.existsSync(referenced), 'design-candidate.contractFile does not exist');
}

function scanPrototype(html) {
  const scan = { rowsFound: false, rows: [], rowLabels: [], modeRowsError: null, runtimeStates: [] };
  const match = html.match(/const MODE_ROWS=(\[[\s\S]*?\]);\r?\n/) || html.match(/const MODE_ROWS=(\[[\s\S]*?\]);/);
  if (match) {
    try {
      const rows = Function(`"use strict"; return (${match[1]});`)();
      if (Array.isArray(rows)) {
        scan.rowsFound = true;
        scan.rows = rows;
        scan.rowLabels = rows.map((row) => (Array.isArray(row) ? row[0] : null));
      }
    } catch (error) {
      scan.modeRowsError = errorText(error);
    }
  }
  const states = new Set();
  const initLine = html.split(/\r?\n/).find((line) => /const R=\{/.test(line)) || '';
  for (const found of initLine.matchAll(/\b(?:aiState|gitState):'([^']+)'/g)) states.add(found[1]);
  for (const property of ['aiState', 'gitState']) {
    const assignment = new RegExp(`R\\.${property}=(?!=)([^;\\n]+)`, 'g');
    for (const matchAssignment of html.matchAll(assignment)) {
      for (const literal of matchAssignment[1].matchAll(/'([^']+)'/g)) {
        if (['未连接', '连接中', '已连接', '异常', '演示'].includes(literal[1])) states.add(literal[1]);
      }
    }
  }
  const stateOrder = ['未连接', '连接中', '已连接', '异常', '演示'];
  scan.runtimeStates = stateOrder.filter((state) => states.has(state));
  for (const state of states) if (!stateOrder.includes(state)) scan.runtimeStates.push(state);
  return scan;
}

function makeFullDiagnosisSample() {
  return {
    facts: [
      {
        id: 'F01',
        fact: '示例事实：用于校验 fact 字段',
        source: 'fixture://r31/full',
        sha: 'fefdd64deb64e4159ce8f46987962ac32c62dd69',
        date: '2026-12-24',
        coverage: '仅结构夹具，不代表真实证据',
        status: '已证实',
      },
      {
        id: 'F02',
        fact: '示例事实：用于校验 id 引用',
        source: 'fixture://r31/full',
        date: '2026-12-24',
        coverage: '仅结构夹具',
        status: '未知',
      },
    ],
    inferences: [
      {
        id: 'I01',
        inference: '示例推断：引用已登记事实',
        rule: '示例规则',
        evidenceIds: ['F01', 'F02'],
        confidence: 0.8,
      },
    ],
    unknowns: [
      {
        id: 'U01',
        unknown: '示例未知：等级映射尚未确认',
        reason: '待产品确认',
        path: 'design-candidate://r31/unknown',
      },
    ],
    recommendations: [
      {
        id: 'R01',
        recommendation: '示例建议：先确认等级含义',
        solutionId: 'plan-06',
        evidenceIds: ['F01'],
      },
    ],
  };
}

function makeMinimalDiagnosisSample() {
  return {
    facts: [{ id: 'F1', fact: '最小示例事实', source: 'fixture://r31/minimal' }],
    inferences: [],
    unknowns: [{ id: 'U1', unknown: '最小示例未知', reason: '仅结构夹具' }],
    recommendations: [{ id: 'R1', recommendation: '最小示例建议' }],
  };
}

function runAll() {
  const contract = readJson(paths.contract);
  pass('json[contract]', 'R3.1-data-contract.schema.json parsed');
  const goal = readJson(paths.goal);
  pass('json[Goal]', 'Goal.schema.json parsed');
  const candidate = readJson(paths.candidate);
  pass('json[design-candidate]', 'design-candidate.json parsed');
  const spec = parseSpec(fs.readFileSync(paths.spec, 'utf8'));
  pass(
    'spec[parse]',
    `${spec.rows.length} capability rows x ${spec.modeLabels.length} modes; ${Object.keys(spec.statusEnums).length} status groups`,
  );

  testPass(
    'goal-alignment',
    () => validateGoalAlignment(contract, goal),
    () => {
      const fields = Object.keys(contract.diagnosis.facts.items.properties);
      return `${fields.join('/')} are Goal evidence field names; no claim`;
    },
  );

  let contractShapeDetail = '';
  testPass(
    'positive[1] contract-shape',
    () => {
      validateContractStructure(contract);
      contractShapeDetail = `${contract.modeCapabilities.modes.length} modes; ${contract.modeCapabilities.capabilities.length} capability rows; 36 cells; diagnosis ${Object.keys(contract.diagnosis).length} sections; objectTypes ${Object.keys(contract.objectTypes).length} (${Object.keys(contract.objectTypes).join(', ')}); statusEnums ${Object.keys(contract.statusEnums).length} groups`;
    },
    () => contractShapeDetail,
  );

  testPass(
    'source-conformance',
    () => validateConformance(contract, spec),
    '36/36 descriptions match 设计规范.md verbatim; all 36 levels unspecified; 3 "同左" cells inherit basic; 4 status groups match',
  );

  testPass(
    'design-candidate',
    () => validateDesignCandidate(candidate),
    'V5.4 R3.1; contentVersion 5.3.0; referenceSHA fefdd64…; authority design-candidate; contractFile resolves',
  );

  testPass(
    'positive[2] allowed-level-variants',
    () => {
      const variant = clone(contract);
      let index = 0;
      for (const row of variant.modeCapabilities.capabilities) {
        for (const modeId of MODE_IDS) {
          row.cells[modeId].level = contract.modeCapabilities.levelEnum[index % contract.modeCapabilities.levelEnum.length];
          index += 1;
        }
      }
      validateContractStructure(variant);
    },
    'synthetic clone accepted with each of the 7 allowed level tokens',
  );

  const fullDiagnosis = makeFullDiagnosisSample();
  testPass(
    'positive[3] diagnosis-full',
    () => validateDiagnosisData(fullDiagnosis, contract),
    'required + optional fields accepted; 2 fact ids; confidence; evidenceIds resolve',
  );

  const minimalDiagnosis = makeMinimalDiagnosisSample();
  testPass(
    'positive[4] diagnosis-minimal',
    () => validateDiagnosisData(minimalDiagnosis, contract),
    'required fields only accepted; empty inferences allowed; optional fields absent',
  );

  negativeCase(
    'negative[1] missing-mode',
    () => {
      const invalid = clone(contract);
      invalid.modeCapabilities.modes = invalid.modeCapabilities.modes.filter((mode) => mode.id !== 'smart');
      validateContractStructure(invalid);
    },
    /modes.*4 modes/,
  );

  negativeCase(
    'negative[2] illegal-level',
    () => {
      const invalid = clone(contract);
      invalid.modeCapabilities.capabilities[0].cells.basic.level = 'excellent';
      validateContractStructure(invalid);
    },
    /level must be one of/,
  );

  negativeCase(
    'negative[3] inference-missing-evidenceIds',
    () => {
      const invalid = clone(fullDiagnosis);
      delete invalid.inferences[0].evidenceIds;
      validateDiagnosisData(invalid, contract);
    },
    /missing required property evidenceIds/,
  );

  negativeCase(
    'negative[4] missing-objectType',
    () => {
      const invalid = clone(contract);
      delete invalid.objectTypes.tool;
      validateContractStructure(invalid);
    },
    /objectTypes missing required type: tool/,
  );

  negativeCase(
    'negative[5] fact-uses-claim',
    () => {
      const invalid = clone(fullDiagnosis);
      delete invalid.facts[0].fact;
      invalid.facts[0].claim = '错误字段名';
      validateDiagnosisData(invalid, contract);
    },
    /claim|missing required property fact/,
  );

  negativeCase(
    'negative[6] unknown-missing-reason',
    () => {
      const invalid = clone(fullDiagnosis);
      delete invalid.unknowns[0].reason;
      validateDiagnosisData(invalid, contract);
    },
    /missing required property reason/,
  );

  negativeCase(
    'negative[7] recommendation-missing-text',
    () => {
      const invalid = clone(fullDiagnosis);
      delete invalid.recommendations[0].recommendation;
      validateDiagnosisData(invalid, contract);
    },
    /missing required property recommendation/,
  );

  negativeCase(
    'negative[8] dangling-evidenceId',
    () => {
      const invalid = clone(fullDiagnosis);
      invalid.inferences[0].evidenceIds = ['F-UNKNOWN'];
      validateDiagnosisData(invalid, contract);
    },
    /unknown fact id/,
  );

  negativeCase(
    'negative[9] missing-capability-row',
    () => {
      const invalid = clone(contract);
      invalid.modeCapabilities.capabilities = invalid.modeCapabilities.capabilities.filter((row) => row.id !== 'plainSkill');
      validateContractStructure(invalid);
    },
    /capabilities must contain 9 rows/,
  );

  negativeCase(
    'negative[10] description-not-verbatim',
    () => {
      const invalid = clone(contract);
      invalid.modeCapabilities.capabilities[0].cells.basic.description += '（改写）';
      validateConformance(invalid, spec);
    },
    /description mismatch/,
  );

  const html = fs.readFileSync(paths.prototype, 'utf8');
  const prototype = scanPrototype(html);
  if (!prototype.rowsFound) {
    warn('prototype-mode-rows', `could not parse MODE_ROWS${prototype.modeRowsError ? `: ${prototype.modeRowsError}` : ''}; prototype left untouched`);
  } else if (prototype.rows.length !== spec.rows.length || !same(prototype.rowLabels, spec.rows.map((row) => row.label))) {
    warn(
      'prototype-mode-rows',
      `prototype MODE_ROWS has ${prototype.rows.length} rows (${prototype.rowLabels.join('、')}) vs design spec ${spec.rows.length} rows (${spec.rows.map((row) => row.label).join('、')}); non-blocking, HTML unchanged`,
    );
  } else {
    pass('prototype-mode-rows', `${prototype.rows.length} rows match design spec labels`);
  }

  const runtimeTokens = prototype.runtimeStates;
  if (runtimeTokens.length === 0) {
    warn('prototype-runtime-states', 'could not identify aiState/gitState tokens; non-blocking, HTML unchanged');
  } else if (
    runtimeTokens.length === contract.statusEnums.runtime.length
    && runtimeTokens.every((token, index) => token === contract.statusEnums.runtime[index])
  ) {
    pass('prototype-runtime-states', `tokens match design runtime enum: ${runtimeTokens.join('/')}`);
  } else {
    warn(
      'prototype-runtime-states',
      `prototype R.aiState/R.gitState tokens [${runtimeTokens.join('/')}] differ from design runtime enum [${contract.statusEnums.runtime.join('/')}]; non-blocking, HTML unchanged`,
    );
  }

  lines.push('NOT_RUN tests/verify-r31.js: 本轮约束不运行（会重写 fixtures；本契约校验不依赖它）');
  lines.push('NOT_RUN tests/verify-schema.py: 本轮约束不运行（需要 jsonschema 依赖，未安装）');
  lines.push('NOT_RUN zip rebuild: 本轮约束不重打 zip（现有设计包不纳入新增契约文件）');
  lines.push(`SUMMARY ${passCount} PASS / ${failCount} FAIL / ${warnCount} WARN`);
  lines.push(failCount === 0 ? 'VERDICT PASS' : 'VERDICT FAIL');
}

try {
  runAll();
} catch (error) {
  fail('unexpected', error instanceof Error && error.stack ? error.stack : errorText(error));
  lines.push(`SUMMARY ${passCount} PASS / ${failCount} FAIL / ${warnCount} WARN`);
  lines.push('VERDICT FAIL');
}

const output = `${lines.join('\n')}\n`;
try {
  fs.writeFileSync(paths.result, output, 'utf8');
} catch (error) {
  process.stderr.write(`FAIL write ${paths.result}: ${errorText(error)}\n`);
  process.exitCode = 1;
}
process.stdout.write(output);
if (failCount > 0) process.exitCode = 1;
