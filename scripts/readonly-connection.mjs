#!/usr/bin/env node
/**
 * R31-07 deterministic contract model for read-only connections and consent.
 * It is simulation-only: no fetch/http imports, no credential fields, and no
 * operation in this module can reach a network, private repository or model.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');
export const DEFAULT_POLICY_PATH = path.join(ROOT, 'content', 'connection-policy.json');
export const SIMULATION_ONLY = true;
export const OUTBOUND_CONSENT_FIELDS = Object.freeze([
  'connectionId', 'destination', 'modelId', 'dataRange', 'estimatedBytes', 'approvedByUser',
]);
export const SUPPORTED_HTTP_STATUSES = Object.freeze([200, 401, 403, 429, 500, 503]);

const SECRET_KEY = /^(?:token|access.?token|refresh.?token|api.?key|authorization|password|passwd|secret|client.?secret|cookie|credential|credentials)$/i;
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isHttps = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
};
const normalizeHttps = (value) => new URL(value).href.replace(/\/$/, '');
const fail = (message) => { throw new Error(`readonly-connection: ${message}`); };
const ensure = (condition, message) => { if (!condition) fail(message); };
const clone = (value) => JSON.parse(JSON.stringify(value));
const unique = (values) => new Set(values).size === values.length;
const isPlainData = (value) => value === null || typeof value === 'boolean' || typeof value === 'string'
  || (typeof value === 'number' && Number.isFinite(value))
  || (Array.isArray(value) && value.every(isPlainData))
  || (isObject(value) && Object.values(value).every(isPlainData));

function scanValue(value, location = 'value') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanValue(item, `${location}[${index}]`));
    return;
  }
  if (!isObject(value)) return;
  for (const [key, child] of Object.entries(value)) {
    ensure(!SECRET_KEY.test(key), `${location}.${key}: credentials/tokens are never accepted by this simulation`);
    scanValue(child, `${location}.${key}`);
  }
}

export function validateConnectionPolicy(policy) {
  ensure(isObject(policy), 'policy must be an object');
  ensure(policy.schemaVersion === '1.0.0' && policy.status === 'simulation-only', 'policy must be version 1.0.0 simulation-only');
  ensure(Array.isArray(policy.providers) && policy.providers.length === 4, 'policy must declare four providers');
  ensure(unique(policy.providers.map((p) => p.id)), 'provider IDs must be unique');
  for (const provider of policy.providers) {
    ensure(isObject(provider) && provider.liveSecrets === false, `${provider.id}: live secrets must be forbidden`);
    ensure(provider.methods.length === 1 && provider.methods[0] === 'GET', `${provider.id}: only GET is declared`);
    ensure(provider.allowedScopes.every(isText) && provider.defaultScopes.every((s) => provider.allowedScopes.includes(s)), `${provider.id}: scopes invalid`);
  }
  ensure(policy.providers.find((p) => p.id === 'private-gateway').available === false, 'private gateway must remain unavailable');
  const boundaries = policy.boundaries;
  ensure(isObject(boundaries) && boundaries.simulationOnly === true, 'simulationOnly boundary required');
  for (const key of ['networkCalls', 'realSecrets', 'privateRepositoryAccess', 'chargeableModelCalls', 'liveCompatibilityTest', 'destructiveActions']) {
    ensure(boundaries[key] === false, `boundary ${key} must be false`);
  }
  ensure(Array.isArray(policy.consents) && policy.consents.length === 4, 'four distinct consents required');
  for (const id of ['connection', 'outbound', 'compatibility-live-test', 'private-gateway-approval']) {
    ensure(policy.consents.some((consent) => consent.id === id && consent.independent === true), `consent ${id} must be independent`);
  }
  for (const status of ['401', '429', '503']) {
    ensure(isObject(policy.failureHandling[status]) && isText(policy.failureHandling[status].code), `failure handling ${status} missing`);
  }
  ensure(policy.failureHandling['401'].disconnect === true && policy.failureHandling['429'].disconnect === false && policy.failureHandling['503'].disconnect === false, 'failure disconnect flags invalid');
  return true;
}

export function loadConnectionPolicy(filePath = DEFAULT_POLICY_PATH) {
  const policy = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  validateConnectionPolicy(policy);
  return policy;
}

export const CONNECTION_POLICY = loadConnectionPolicy();
const PROVIDERS = new Map(CONNECTION_POLICY.providers.map((provider) => [provider.id, provider]));
const FAILURES = CONNECTION_POLICY.failureHandling;

export function createConnectionState(preferences = {}) {
  ensure(isObject(preferences), 'preferences must be an object');
  scanValue(preferences, 'preferences');
  const prefs = {
    theme: 'light', fontSize: 18, favorites: [], recent: [],
    ...clone(preferences),
  };
  ensure(['light', 'dark', 'system'].includes(prefs.theme), 'preferences.theme invalid');
  ensure(Number.isFinite(prefs.fontSize) && prefs.fontSize >= 12 && prefs.fontSize <= 32, 'preferences.fontSize invalid');
  ensure(Array.isArray(prefs.favorites) && Array.isArray(prefs.recent), 'preferences lists invalid');
  return {
    schemaVersion: '1.0.0', kind: 'ade-readonly-connection-state', simulationOnly: true,
    revision: 0, preferences: prefs, connections: {}, snapshots: {}, outboundConsents: {},
    requests: {}, cancelledRequests: [], events: [],
  };
}

function bump(state) {
  const next = clone(state);
  next.revision += 1;
  return next;
}

function event(next, detail) {
  next.events.push({ revision: next.revision, ...detail });
  if (next.events.length > 200) next.events.splice(0, next.events.length - 200);
}

function validateScopes(provider, scopes) {
  ensure(Array.isArray(scopes) && scopes.length > 0 && scopes.every(isText) && unique(scopes), 'scopes must be a non-empty unique string array');
  ensure(scopes.every((scope) => provider.allowedScopes.includes(scope)), `scope not allowed for ${provider.id}`);
  return [...scopes];
}

function purgeConnection(next, connectionId, reason) {
  const connection = next.connections[connectionId];
  delete next.connections[connectionId];
  delete next.snapshots[connectionId];
  for (const [id, consent] of Object.entries(next.outboundConsents)) {
    if (consent.connectionId === connectionId) delete next.outboundConsents[id];
  }
  for (const [requestId, request] of Object.entries(next.requests)) {
    if (request.connectionId === connectionId) {
      delete next.requests[requestId];
      next.cancelledRequests.push(requestId);
    }
  }
  event(next, { type: 'connection-cleared', connectionId, provider: connection.provider, reason });
}

/**
 * Establish a simulated connection grant. Public GitHub and the simulation
 * model gateway may be connected; private gateway and live compatibility
 * testing are always blocked in this round.
 */
export function connectReadOnly(state, request = {}) {
  ensure(isObject(request), 'connect request must be an object');
  scanValue(request, 'connect request');
  const provider = PROVIDERS.get(request.provider);
  ensure(provider, 'unknown provider');
  if (provider.id === 'private-gateway') {
    return { ok: false, status: 'blocked', code: 'PRIVATE_GATEWAY_AUTHORIZATION_REQUIRED', provider: provider.id, state };
  }
  if (Object.values(state.connections).some((connection) => connection.provider === provider.id)) {
    return { ok: false, status: 'conflict', code: 'PROVIDER_ALREADY_CONNECTED', provider: provider.id, state };
  }
  let target;
  if (provider.id === 'github-public') {
    ensure(typeof request.target === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(request.target), 'GitHub public target must be owner/repo; private targets are blocked');
    target = request.target;
  } else if (provider.id === 'fxembed-public') {
    target = isText(request.target) ? request.target : 'public-api';
    ensure(isText(target) && target.length <= 120, 'public source target invalid');
  } else {
    ensure(isHttps(request.target), 'model gateway endpoint must be an HTTPS URL without embedded credentials');
    target = normalizeHttps(request.target);
  }
  ensure(request.scopes === undefined || Array.isArray(request.scopes), 'scopes must be an array');
  const grantedScopes = validateScopes(provider, request.scopes ?? provider.defaultScopes);
  const next = bump(state);
  const connectionId = `conn-${provider.id}-${next.revision}`;
  next.connections[connectionId] = {
    id: connectionId, provider: provider.id, target, transport: provider.transport,
    visibility: provider.visibility, methods: ['GET'], status: 'connected',
    health: 'healthy', grantedScopes, credentialStored: false, simulated: true,
    liveVerified: false, connectedAtRevision: next.revision, lastFailure: null,
    ...(provider.id === 'model-compat-gateway'
      ? { compatibilityTest: { status: 'not-run', authorization: 'not-granted-this-round' } }
      : {}),
  };
  event(next, { type: 'simulated-connection-granted', connectionId, provider: provider.id, scopes: grantedScopes });
  return { ok: true, status: 'connected', simulated: true, connectionId, state: next };
}

/** A connection grant (and model configuration) never authorizes a live compatibility test. */
export function requestCompatibilityTest(state, request = {}) {
  ensure(isObject(request) && isText(request.connectionId), 'connectionId required');
  const connection = state.connections[request.connectionId];
  ensure(connection && connection.provider === 'model-compat-gateway', 'compatibility test requires a model gateway connection');
  return {
    ok: false, status: 'blocked', code: 'MODEL_COMPATIBILITY_TEST_AUTHORIZATION_REQUIRED',
    reason: '实际模型兼容实测需要单独的真实授权；本轮仅模拟，不发起测试或请求。',
    liveTestRun: false, networkCalls: 0, state,
  };
}

/** Outbound consent is independent from connection and is denied unless explicitly granted. */
export function grantOutboundConsent(state, request = {}) {
  ensure(isObject(request), 'outbound consent request must be an object');
  scanValue(request, 'outbound consent request');
  const missing = OUTBOUND_CONSENT_FIELDS.filter((field) => request[field] === undefined);
  ensure(missing.length === 0, `outbound consent missing fields: ${missing.join(', ')}`);
  const connection = state.connections[request.connectionId];
  ensure(connection, 'connection not found');
  ensure(connection.provider === 'model-compat-gateway', 'outbound consent requires the model gateway connection, not a read connection');
  if (request.approvedByUser !== true) {
    return { ok: false, status: 'denied', code: 'OUTBOUND_CONSENT_REQUIRED', state };
  }
  ensure(isHttps(request.destination), 'outbound destination must be HTTPS without embedded credentials');
  ensure(isText(request.modelId) && request.modelId.length <= 160, 'modelId invalid');
  const dataRange = Array.isArray(request.dataRange) ? request.dataRange : [request.dataRange];
  ensure(dataRange.length > 0 && dataRange.every((item) => isText(item) && item.length <= 120), 'dataRange must name selected non-empty ranges');
  ensure(Number.isSafeInteger(request.estimatedBytes) && request.estimatedBytes > 0 && request.estimatedBytes <= 500000, 'estimatedBytes must be 1..500000');
  const destination = normalizeHttps(request.destination);
  const next = bump(state);
  const consentId = `consent-${next.revision}`;
  next.outboundConsents[consentId] = {
    id: consentId, connectionId: request.connectionId, destination, modelId: request.modelId,
    dataRange: [...dataRange], estimatedBytes: request.estimatedBytes, status: 'granted',
    approvedByUser: true, grantedAtRevision: next.revision,
  };
  event(next, { type: 'outbound-consent-granted', consentId, connectionId: request.connectionId });
  return { ok: true, status: 'granted', simulated: true, consentId, state: next };
}

/** Validate a would-be outbound action. No payload is transmitted or stored. */
export function simulateOutbound(state, request = {}) {
  ensure(isObject(request), 'outbound request must be an object');
  scanValue(request, 'outbound request');
  ensure(isText(request.connectionId) && isText(request.consentId), 'connectionId and consentId required');
  ensure(isText(request.modelId) && isHttps(request.destination), 'modelId and HTTPS destination required');
  ensure(Number.isSafeInteger(request.estimatedBytes) && request.estimatedBytes > 0, 'estimatedBytes required');
  ensure(Array.isArray(request.dataRange) && request.dataRange.length > 0 && request.dataRange.every(isText), 'dataRange required');
  const connection = state.connections[request.connectionId];
  if (!connection || connection.provider !== 'model-compat-gateway') {
    return { ok: false, status: 'denied', code: 'MODEL_CONNECTION_REQUIRED', networkCalls: 0, state };
  }
  const consent = state.outboundConsents[request.consentId];
  if (!consent || consent.connectionId !== request.connectionId) {
    return { ok: false, status: 'denied', code: 'OUTBOUND_CONSENT_REQUIRED', networkCalls: 0, state };
  }
  const destination = normalizeHttps(request.destination);
  if (destination !== consent.destination || request.modelId !== consent.modelId) {
    return { ok: false, status: 'denied', code: 'OUTBOUND_SCOPE_MISMATCH', networkCalls: 0, state };
  }
  if (request.estimatedBytes > consent.estimatedBytes) {
    return { ok: false, status: 'denied', code: 'OUTBOUND_BYTES_EXCEEDED', networkCalls: 0, state };
  }
  if (request.dataRange.some((range) => !consent.dataRange.includes(range))) {
    return { ok: false, status: 'denied', code: 'OUTBOUND_SCOPE_MISMATCH', networkCalls: 0, state };
  }
  return {
    ok: true, status: 'simulation-approved-not-sent', simulated: true, networkCalls: 0,
    consentId: request.consentId, destination, modelId: request.modelId, bytesApproved: request.estimatedBytes, state,
  };
}

export function revokeOutboundConsent(state, consentId) {
  ensure(isText(consentId), 'consentId required');
  if (!state.outboundConsents[consentId]) {
    return { ok: false, status: 'not-found', code: 'CONSENT_NOT_FOUND', state };
  }
  const next = bump(state);
  const consent = next.outboundConsents[consentId];
  delete next.outboundConsents[consentId];
  event(next, { type: 'outbound-consent-revoked', consentId, connectionId: consent.connectionId });
  return { ok: true, status: 'revoked', consentId, connectionPreserved: Boolean(next.connections[consent.connectionId]), state: next };
}

export function disconnectReadOnly(state, connectionId, reason = 'user-disconnected') {
  ensure(isText(connectionId), 'connectionId required');
  if (!state.connections[connectionId]) {
    return { ok: false, status: 'not-found', code: 'CONNECTION_NOT_FOUND', state };
  }
  const next = bump(state);
  purgeConnection(next, connectionId, reason);
  return { ok: true, status: 'disconnected', connectionId, state: next };
}

export const revokeConnection = disconnectReadOnly;

export function disconnectAll(state, reason = 'user-disconnected-all') {
  const ids = Object.keys(state.connections);
  if (ids.length === 0) return { ok: true, status: 'disconnected', disconnected: [], state };
  const next = bump(state);
  for (const id of ids) purgeConnection(next, id, reason);
  return { ok: true, status: 'disconnected', disconnected: ids, state: next };
}

function allowedPath(provider, requestPath) {
  if (!isText(requestPath) || requestPath.length > 500 || !/^\/[A-Za-z0-9._\/-]+$/.test(requestPath)) return false;
  if (requestPath.includes('//') || requestPath.split('/').includes('..')) return false;
  return provider.pathPrefixes.some((prefix) => requestPath === prefix.replace(/\/$/, '') || requestPath.startsWith(prefix));
}

/** Start a simulated GET. The caller must later cancel it or finish it with a simulated status. */
export function beginRead(state, request = {}) {
  ensure(isObject(request), 'read request must be an object');
  scanValue(request, 'read request');
  const connection = state.connections[request.connectionId];
  if (!connection) return { ok: false, status: 'disconnected', code: 'CONNECTION_REQUIRED', state };
  const method = request.method ?? 'GET';
  if (method !== 'GET') return { ok: false, status: 405, code: 'READ_ONLY_GET_ONLY', state };
  const provider = PROVIDERS.get(connection.provider);
  if (!allowedPath(provider, request.path)) return { ok: false, status: 400, code: 'PATH_NOT_ALLOWED', state };
  const next = bump(state);
  const requestId = `read-${next.revision}`;
  next.requests[requestId] = {
    id: requestId, connectionId: connection.id, provider: connection.provider,
    method: 'GET', path: request.path, status: 'pending', startedAtRevision: next.revision,
  };
  event(next, { type: 'read-started', requestId, connectionId: connection.id, method: 'GET', path: request.path });
  return { ok: true, requestId, status: 'pending', simulated: true, state: next };
}

export function cancelRead(state, requestId) {
  ensure(isText(requestId), 'requestId required');
  if (!state.requests[requestId]) return { ok: false, status: 'not-pending', code: 'REQUEST_NOT_PENDING', state };
  const next = bump(state);
  const pending = next.requests[requestId];
  delete next.requests[requestId];
  next.cancelledRequests.push(requestId);
  event(next, { type: 'read-cancelled', requestId, connectionId: pending.connectionId });
  return { ok: true, status: 'cancelled', requestId, state: next };
}

/** Complete a simulated GET and apply deterministic failure rollback. No real request is made. */
export function finishRead(state, response = {}) {
  ensure(isObject(response) && isText(response.requestId), 'response.requestId required');
  const pending = state.requests[response.requestId];
  if (!pending) {
    if (state.cancelledRequests.includes(response.requestId)) {
      return { ok: false, status: 499, code: 'REQUEST_CANCELLED', lateResponseDiscarded: true, state };
    }
    throw new Error('readonly-connection: request is not pending');
  }
  ensure(Number.isInteger(response.status) && SUPPORTED_HTTP_STATUSES.includes(response.status), `simulated status must be one of ${SUPPORTED_HTTP_STATUSES.join(', ')}`);
  ensure(response.retryAfterMs === undefined || (Number.isInteger(response.retryAfterMs) && response.retryAfterMs >= 0), 'retryAfterMs must be a non-negative integer');
  if (response.status === 200) {
    ensure(isPlainData(response.data), 'successful simulated data must be JSON data');
    scanValue(response.data, 'simulated data');
    ensure(response.sha === undefined || /^[0-9a-f]{40}$/.test(response.sha), 'sha must be a 40-char lowercase SHA');
    ensure(response.etag === undefined || (typeof response.etag === 'string' && response.etag.length <= 160), 'etag invalid');
  }
  const next = bump(state);
  delete next.requests[response.requestId];
  const connection = next.connections[pending.connectionId];
  if (!connection) {
    next.cancelledRequests.push(response.requestId);
    event(next, { type: 'read-cancelled', requestId: response.requestId, connectionId: pending.connectionId, reason: 'connection-no-longer-active' });
    return { ok: false, status: 499, code: 'REQUEST_CANCELLED', lateResponseDiscarded: true, state: next };
  }
  if (response.status === 200) {
    const snapshot = {
      connectionId: connection.id, provider: connection.provider, path: pending.path,
      sha: response.sha ?? null, etag: response.etag ?? null,
      fetchedAtRevision: next.revision, untrustedExternal: true, data: clone(response.data),
    };
    next.snapshots[connection.id] = snapshot;
    connection.health = 'healthy';
    connection.lastFailure = null;
    event(next, { type: 'read-succeeded', requestId: response.requestId, connectionId: connection.id, path: pending.path });
    return { ok: true, status: 200, simulated: true, snapshot: clone(snapshot), state: next };
  }
  if (response.status === 401) {
    purgeConnection(next, connection.id, 'auth-expired');
    event(next, { type: 'authentication-expired', requestId: response.requestId, connectionId: pending.connectionId });
    return { ok: false, status: 401, code: FAILURES['401'].code, disconnected: true, preservedSnapshot: false, retryable: false, state: next };
  }
  const code = response.status === 429 ? FAILURES['429'].code : response.status === 503 ? FAILURES['503'].code : 'HTTP_ERROR';
  connection.health = response.status === 429 ? 'rate_limited' : 'degraded';
  connection.lastFailure = { status: response.status, code, retryAfterMs: response.retryAfterMs ?? null, atRevision: next.revision };
  event(next, { type: 'read-failed', requestId: response.requestId, connectionId: connection.id, status: response.status, code });
  return {
    ok: false, status: response.status, code, retryable: response.status === 429 || response.status >= 500,
    preservedSnapshot: Boolean(next.snapshots[connection.id]), preservedConnection: Boolean(next.connections[connection.id]),
    state: next,
  };
}

export function summarizeConnectionState(state) {
  return {
    revision: state.revision, simulationOnly: state.simulationOnly,
    preferences: clone(state.preferences),
    connections: Object.values(state.connections).map((connection) => ({
      id: connection.id, provider: connection.provider, target: connection.target, health: connection.health,
      grantedScopes: [...connection.grantedScopes], credentialStored: connection.credentialStored,
      simulated: connection.simulated, liveVerified: connection.liveVerified,
      ...(connection.compatibilityTest ? { compatibilityTest: clone(connection.compatibilityTest) } : {}),
    })),
    snapshotConnectionIds: Object.keys(state.snapshots),
    outboundConsentIds: Object.keys(state.outboundConsents),
    pendingRequestIds: Object.keys(state.requests),
    cancelledRequestIds: [...state.cancelledRequests],
    eventCount: state.events.length,
  };
}
