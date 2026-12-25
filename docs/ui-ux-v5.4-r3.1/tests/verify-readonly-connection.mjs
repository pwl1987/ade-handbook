#!/usr/bin/env node
/**
 * R31-07 acceptance for simulated read-only access, independent consent,
 * revocation/cancellation, and deterministic failure fallback.
 * No network, real token, private repository, or model call is used.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ROOT, DEFAULT_POLICY_PATH, SIMULATION_ONLY, CONNECTION_POLICY, SUPPORTED_HTTP_STATUSES,
  validateConnectionPolicy, createConnectionState, connectReadOnly, requestCompatibilityTest,
  grantOutboundConsent, simulateOutbound, revokeOutboundConsent, disconnectReadOnly,
  disconnectAll, beginRead, cancelRead, finishRead, summarizeConnectionState,
} from '../../../scripts/readonly-connection.mjs';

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

const GITHUB = { provider: 'github-public', target: 'acme/demo' };
const MODEL_ENDPOINT = 'https://gateway.example.test/v1';
const MODEL = { provider: 'model-compat-gateway', target: MODEL_ENDPOINT };
const PREFS = { theme: 'dark', fontSize: 20, favorites: ['chapter-05'], recent: ['tool-07'] };
const consentRequest = (connectionId, extra = {}) => ({
  connectionId, destination: 'https://gateway.example.test/v1/chat/completions', modelId: 'example-model',
  dataRange: ['selected README excerpt', 'one error message'], estimatedBytes: 2048, approvedByUser: true, ...extra,
});
const start = (state, connectionId, requestPath, method = 'GET') => beginRead(state, { connectionId, path: requestPath, method });
const finish = (state, requestId, status, extra = {}) => finishRead(state, { requestId, status, ...extra });

check('policy validates, remains simulation-only, and module imports no network API', () => {
  validateConnectionPolicy(CONNECTION_POLICY);
  assert.equal(SIMULATION_ONLY, true);
  assert.deepEqual(CONNECTION_POLICY.providers.map((provider) => provider.id),
    ['github-public', 'fxembed-public', 'model-compat-gateway', 'private-gateway']);
  assert.deepEqual(CONNECTION_POLICY.providers.flatMap((provider) => provider.methods), ['GET', 'GET', 'GET', 'GET']);
  assert.deepEqual(CONNECTION_POLICY.boundaries, {
    simulationOnly: true, networkCalls: false, realSecrets: false, privateRepositoryAccess: false,
    chargeableModelCalls: false, liveCompatibilityTest: false, destructiveActions: false,
  });
  for (const consent of CONNECTION_POLICY.consents) assert.equal(consent.independent, true);
  const source = fs.readFileSync(`${ROOT}/scripts/readonly-connection.mjs`, 'utf8');
  assert.doesNotMatch(source, /\bfetch\s*\(|node:https?|from ['"]https?['"]|XMLHttpRequest/);
  assert.deepEqual(JSON.parse(fs.readFileSync(DEFAULT_POLICY_PATH, 'utf8')), CONNECTION_POLICY);
});

check('fresh state starts empty with only safe preferences and no secrets', () => {
  const state = createConnectionState(PREFS);
  assert.equal(state.revision, 0);
  assert.equal(state.simulationOnly, true);
  assert.deepEqual(state.preferences, PREFS);
  assert.deepEqual(state.connections, {});
  assert.deepEqual(state.snapshots, {});
  assert.deepEqual(state.outboundConsents, {});
  assert.deepEqual(state.requests, {});
  assert.equal('token' in state, false);
  assert.throws(() => createConnectionState({ theme: 'dark', apiKey: 'fictitious-value' }), /credentials\/tokens are never accepted/);
});

check('GitHub public read connection grants only minimal requested scopes and is simulated', () => {
  const initial = createConnectionState(PREFS);
  const before = JSON.stringify(initial);
  const result = connectReadOnly(initial, GITHUB);
  assert.equal(result.ok, true);
  assert.equal(JSON.stringify(initial), before);
  assert.equal(result.simulated, true);
  const connection = result.state.connections[result.connectionId];
  assert.equal(connection.provider, 'github-public');
  assert.equal(connection.target, 'acme/demo');
  assert.deepEqual(connection.grantedScopes, ['repo:metadata:read']);
  assert.equal(connection.status, 'connected');
  assert.equal(connection.credentialStored, false);
  assert.equal(connection.liveVerified, false);
  assert.equal(result.state.revision, 1);
  const duplicate = connectReadOnly(result.state, GITHUB);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.code, 'PROVIDER_ALREADY_CONNECTED');
  assert.equal(duplicate.state, result.state);
});

check('invalid targets/scopes/secret fields are rejected; public scope never widens beyond listed scopes', () => {
  const state = createConnectionState();
  assert.throws(() => connectReadOnly(state, { provider: 'github-public', target: 'not-an-owner-repo' }), /owner\/repo/);
  assert.throws(() => connectReadOnly(state, { ...GITHUB, scopes: ['repo:write'] }), /scope not allowed/);
  assert.throws(() => connectReadOnly(state, { ...GITHUB, token: 'fictitious-value' }), /credentials\/tokens are never accepted/);
  assert.throws(() => connectReadOnly(state, { provider: 'model-compat-gateway', target: 'http://gateway.example.test/v1' }), /HTTPS/);
  assert.throws(() => connectReadOnly(state, { provider: 'model-compat-gateway', target: 'https://user:pass@gateway.example.test/v1' }), /HTTPS/);
  assert.equal(state.connections && Object.keys(state.connections).length, 0);
});

check('private gateway is blocked separately and a public connection cannot authorize it', () => {
  const publicState = connectReadOnly(createConnectionState(PREFS), GITHUB).state;
  const before = JSON.stringify(publicState);
  const blocked = connectReadOnly(publicState, {
    provider: 'private-gateway', target: 'acme/private', scopes: ['repo:metadata:read'],
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, 'blocked');
  assert.equal(blocked.code, 'PRIVATE_GATEWAY_AUTHORIZATION_REQUIRED');
  assert.equal(blocked.state, publicState);
  assert.equal(JSON.stringify(publicState), before);
  assert.equal(Object.keys(publicState.connections).length, 1);
  assert.equal(Object.values(publicState.connections)[0].target, 'acme/demo');
});

check('model connection is only simulated and live compatibility test remains BLOCKED', () => {
  const connected = connectReadOnly(createConnectionState(), MODEL);
  assert.equal(connected.ok, true);
  const connection = connected.state.connections[connected.connectionId];
  assert.equal(connection.simulated, true);
  assert.equal(connection.liveVerified, false);
  assert.deepEqual(connection.compatibilityTest, { status: 'not-run', authorization: 'not-granted-this-round' });
  const before = JSON.stringify(connected.state);
  const blocked = requestCompatibilityTest(connected.state, { connectionId: connected.connectionId });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, 'blocked');
  assert.equal(blocked.code, 'MODEL_COMPATIBILITY_TEST_AUTHORIZATION_REQUIRED');
  assert.equal(blocked.liveTestRun, false);
  assert.equal(blocked.networkCalls, 0);
  assert.equal(blocked.state, connected.state);
  assert.equal(JSON.stringify(connected.state), before);
});

check('read accepts only allowlisted GET paths; POST and traversal never start a request', () => {
  const state = connectReadOnly(createConnectionState(), GITHUB).state;
  const id = Object.keys(state.connections)[0];
  const before = JSON.stringify(state);
  assert.equal(start(state, id, '/repos/acme/demo/contents/README.md', 'POST').code, 'READ_ONLY_GET_ONLY');
  assert.equal(start(state, id, '/user').code, 'PATH_NOT_ALLOWED');
  assert.equal(start(state, id, '/repos/acme/demo/contents/../secret').code, 'PATH_NOT_ALLOWED');
  assert.equal(start(state, id, '/repos/acme/demo?token=redacted').code, 'PATH_NOT_ALLOWED');
  assert.equal(JSON.stringify(state), before);
  const ok = start(state, id, '/repos/acme/demo/contents/README.md');
  assert.equal(ok.ok, true);
  assert.equal(ok.status, 'pending');
  assert.equal(ok.state.requests[ok.requestId].method, 'GET');
});

check('simulated 200 stores one SHA/ETag snapshot without retaining credentials', () => {
  const connected = connectReadOnly(createConnectionState(PREFS), GITHUB);
  const id = connected.connectionId;
  const read = start(connected.state, id, '/repos/acme/demo/contents/README.md');
  const sha = 'a'.repeat(40);
  const result = finish(read.state, read.requestId, 200, {
    sha, etag: 'W/"demo-1"', data: { path: 'README.md', encoding: 'base64', size: 12, text: 'hello' },
  });
  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
  assert.equal(result.simulated, true);
  const snapshot = result.state.snapshots[id];
  assert.equal(snapshot.sha, sha);
  assert.equal(snapshot.etag, 'W/"demo-1"');
  assert.equal(snapshot.path, '/repos/acme/demo/contents/README.md');
  assert.equal(snapshot.untrustedExternal, true);
  assert.equal(snapshot.fetchedAtRevision, result.state.revision);
  assert.deepEqual(snapshot.data, { path: 'README.md', encoding: 'base64', size: 12, text: 'hello' });
  assert.deepEqual(result.state.requests, {});
  assert.equal(result.state.connections[id].credentialStored, false);
  assert.equal(result.state.connections[id].health, 'healthy');
  assert.throws(() => finish(result.state, 'read-unknown', 200, { data: {} }), /not pending/);
});

check('401 expires authorization, disconnects only that provider, and purges its snapshot/consent', () => {
  let state = connectReadOnly(createConnectionState(PREFS), GITHUB).state;
  const githubId = Object.keys(state.connections)[0];
  let read = start(state, githubId, '/repos/acme/demo/contents/README.md');
  let settled = finish(read.state, read.requestId, 200, { data: { path: 'README.md' }, sha: 'b'.repeat(40) });
  state = settled.state;
  const model = connectReadOnly(state, MODEL);
  state = model.state;
  const modelId = model.connectionId;
  const consent = grantOutboundConsent(state, consentRequest(modelId));
  assert.equal(consent.ok, true);
  state = consent.state;
  read = start(state, modelId, '/models');
  state = finish(read.state, read.requestId, 200, { data: { models: ['example-model'] } }).state;
  read = start(state, modelId, '/models');
  const expired = finish(read.state, read.requestId, 401);
  assert.equal(expired.ok, false);
  assert.equal(expired.status, 401);
  assert.equal(expired.code, 'AUTH_EXPIRED');
  assert.equal(expired.disconnected, true);
  assert.equal(expired.preservedSnapshot, false);
  assert.equal(expired.retryable, false);
  assert.equal(expired.state.connections[modelId], undefined);
  assert.equal(expired.state.snapshots[modelId], undefined);
  assert.deepEqual(expired.state.outboundConsents, {});
  assert.deepEqual(expired.state.requests, {});
  assert.equal(expired.state.connections[githubId].target, 'acme/demo');
  assert.equal(expired.state.snapshots[githubId].sha, 'b'.repeat(40));
  assert.deepEqual(expired.state.preferences, PREFS);
  assert.equal(start(expired.state, modelId, '/models').code, 'CONNECTION_REQUIRED');
});

check('429 preserves connection and previous snapshot, marks retryable, discards partial data', () => {
  let state = connectReadOnly(createConnectionState(PREFS), GITHUB).state;
  const id = Object.keys(state.connections)[0];
  let read = start(state, id, '/repos/acme/demo/contents/A.md');
  state = finish(read.state, read.requestId, 200, { data: { text: 'known good' }, sha: 'c'.repeat(40) }).state;
  const snapshotBefore = JSON.stringify(state.snapshots[id]);
  read = start(state, id, '/repos/acme/demo/contents/B.md');
  const limited = finish(read.state, read.requestId, 429, { retryAfterMs: 1500, data: { text: 'must not persist' } });
  assert.equal(limited.ok, false);
  assert.equal(limited.code, 'RATE_LIMITED');
  assert.equal(limited.retryable, true);
  assert.equal(limited.preservedConnection, true);
  assert.equal(limited.preservedSnapshot, true);
  assert.equal(limited.state.connections[id].health, 'rate_limited');
  assert.equal(limited.state.connections[id].lastFailure.status, 429);
  assert.equal(limited.state.connections[id].lastFailure.retryAfterMs, 1500);
  assert.equal(JSON.stringify(limited.state.snapshots[id]), snapshotBefore);
  assert.deepEqual(limited.state.requests, {});
  assert.equal(JSON.stringify(limited.state).includes('must not persist'), false);
});

check('503 preserves connection/snapshot as degraded; next 200 replaces snapshot and restores health', () => {
  let state = connectReadOnly(createConnectionState(PREFS), GITHUB).state;
  const id = Object.keys(state.connections)[0];
  let read = start(state, id, '/repos/acme/demo/contents/A.md');
  state = finish(read.state, read.requestId, 200, { data: { text: 'old good' }, sha: 'd'.repeat(40) }).state;
  const oldSnapshot = JSON.stringify(state.snapshots[id]);
  read = start(state, id, '/repos/acme/demo/contents/B.md');
  const unavailable = finish(read.state, read.requestId, 503, { retryAfterMs: 2500 });
  assert.equal(unavailable.ok, false);
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.code, 'UPSTREAM_UNAVAILABLE');
  assert.equal(unavailable.retryable, true);
  assert.equal(unavailable.preservedConnection, true);
  assert.equal(unavailable.preservedSnapshot, true);
  assert.equal(unavailable.state.connections[id].health, 'degraded');
  assert.equal(JSON.stringify(unavailable.state.snapshots[id]), oldSnapshot);
  assert.equal(unavailable.state.connections[id].lastFailure.retryAfterMs, 2500);
  read = start(unavailable.state, id, '/repos/acme/demo/contents/A.md');
  const recovered = finish(read.state, read.requestId, 200, { data: { text: 'new good' }, sha: 'e'.repeat(40) });
  assert.equal(recovered.ok, true);
  assert.equal(recovered.state.connections[id].health, 'healthy');
  assert.equal(recovered.state.connections[id].lastFailure, null);
  assert.equal(recovered.state.snapshots[id].sha, 'e'.repeat(40));
  assert.deepEqual(recovered.state.snapshots[id].data, { text: 'new good' });
  assert.equal(recovered.state.snapshots[id].sha === 'd'.repeat(40), false);
});

check('cancelling an in-flight request discards a late response and stores nothing', () => {
  let state = connectReadOnly(createConnectionState(), GITHUB).state;
  const id = Object.keys(state.connections)[0];
  const read = start(state, id, '/repos/acme/demo/contents/cancel-me.md');
  const cancelled = cancelRead(read.state, read.requestId);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.status, 'cancelled');
  assert.deepEqual(cancelled.state.requests, {});
  assert.deepEqual(cancelled.state.snapshots, {});
  assert.deepEqual(cancelled.state.cancelledRequests, [read.requestId]);
  const before = JSON.stringify(cancelled.state);
  const late = finish(cancelled.state, read.requestId, 200, { data: { text: 'late response' } });
  assert.equal(late.ok, false);
  assert.equal(late.status, 499);
  assert.equal(late.code, 'REQUEST_CANCELLED');
  assert.equal(late.lateResponseDiscarded, true);
  assert.equal(late.state, cancelled.state);
  assert.equal(JSON.stringify(cancelled.state), before);
  assert.equal(cancelRead(cancelled.state, read.requestId).code, 'REQUEST_NOT_PENDING');
});

check('outbound consent is denied by default and cannot be granted from the GitHub connection', () => {
  const github = connectReadOnly(createConnectionState(), GITHUB);
  assert.throws(() => grantOutboundConsent(github.state, consentRequest(github.connectionId)),
    /requires the model gateway connection/);
  const model = connectReadOnly(createConnectionState(), MODEL);
  const before = JSON.stringify(model.state);
  const noApproval = grantOutboundConsent(model.state, consentRequest(model.connectionId, { approvedByUser: false }));
  assert.equal(noApproval.ok, false);
  assert.equal(noApproval.status, 'denied');
  assert.equal(noApproval.code, 'OUTBOUND_CONSENT_REQUIRED');
  assert.equal(noApproval.state, model.state);
  assert.equal(JSON.stringify(model.state), before);
  assert.throws(() => grantOutboundConsent(model.state, consentRequest(model.connectionId, { approvedByUser: undefined })), /missing fields/);
  assert.throws(() => grantOutboundConsent(model.state, consentRequest(model.connectionId, { destination: 'http://gateway.example.test/v1' })), /HTTPS/);
  assert.throws(() => grantOutboundConsent(model.state, consentRequest(model.connectionId, { authorization: 'fictitious-value' })), /credentials\/tokens/);
  const blockedTest = requestCompatibilityTest(model.state, { connectionId: model.connectionId });
  assert.equal(blockedTest.code, 'MODEL_COMPATIBILITY_TEST_AUTHORIZATION_REQUIRED');
  assert.equal(grantOutboundConsent(model.state, consentRequest(model.connectionId)).ok, true);
});

check('outbound simulation needs its own consent, exact destination/model/data range/bytes, and never sends', () => {
  const model = connectReadOnly(createConnectionState(), MODEL);
  const state = model.state;
  const id = model.connectionId;
  const destination = 'https://gateway.example.test/v1/chat/completions';
  const request = { connectionId: id, destination, modelId: 'example-model', dataRange: ['selected README excerpt'], estimatedBytes: 1024 };
  const noConsent = simulateOutbound(state, { ...request, consentId: 'consent-missing' });
  assert.equal(noConsent.ok, false);
  assert.equal(noConsent.code, 'OUTBOUND_CONSENT_REQUIRED');
  assert.equal(noConsent.networkCalls, 0);
  const granted = grantOutboundConsent(state, consentRequest(id));
  assert.equal(granted.ok, true);
  assert.equal(granted.status, 'granted');
  const consent = granted.state.outboundConsents[granted.consentId];
  assert.equal(consent.status, 'granted');
  assert.deepEqual(consent.dataRange, ['selected README excerpt', 'one error message']);
  assert.equal(consent.estimatedBytes, 2048);
  const before = JSON.stringify(granted.state);
  const ok = simulateOutbound(granted.state, { ...request, consentId: granted.consentId });
  assert.equal(ok.ok, true);
  assert.equal(ok.status, 'simulation-approved-not-sent');
  assert.equal(ok.simulated, true);
  assert.equal(ok.networkCalls, 0);
  assert.equal(ok.state, granted.state);
  assert.equal(JSON.stringify(granted.state), before);
  assert.equal(simulateOutbound(granted.state, { ...request, consentId: granted.consentId, destination: 'https://other.example.test/v1' }).code, 'OUTBOUND_SCOPE_MISMATCH');
  assert.equal(simulateOutbound(granted.state, { ...request, consentId: granted.consentId, modelId: 'other-model' }).code, 'OUTBOUND_SCOPE_MISMATCH');
  assert.equal(simulateOutbound(granted.state, { ...request, consentId: granted.consentId, estimatedBytes: 2049 }).code, 'OUTBOUND_BYTES_EXCEEDED');
  assert.equal(simulateOutbound(granted.state, { ...request, consentId: granted.consentId, dataRange: ['whole private repository'] }).code, 'OUTBOUND_SCOPE_MISMATCH');
  assert.throws(() => simulateOutbound(granted.state, { ...request, consentId: granted.consentId, dataRange: ['selected README excerpt', 7] }), /dataRange required/);
  assert.throws(() => simulateOutbound(granted.state, { ...request, consentId: granted.consentId, token: 'fictitious-value' }), /credentials\/tokens/);
});

check('revoking outbound consent keeps the connection and read access but blocks sending', () => {
  const model = connectReadOnly(createConnectionState(), MODEL);
  const granted = grantOutboundConsent(model.state, consentRequest(model.connectionId));
  const revoked = revokeOutboundConsent(granted.state, granted.consentId);
  assert.equal(revoked.ok, true);
  assert.deepEqual(revoked.state.outboundConsents, {});
  assert.equal(revoked.connectionPreserved, true);
  assert.equal(revoked.state.connections[model.connectionId].provider, 'model-compat-gateway');
  const denied = simulateOutbound(revoked.state, {
    consentId: granted.consentId, connectionId: model.connectionId, destination: 'https://gateway.example.test/v1/chat/completions',
    modelId: 'example-model', dataRange: ['selected README excerpt'], estimatedBytes: 512,
  });
  assert.equal(denied.ok, false);
  assert.equal(denied.code, 'OUTBOUND_CONSENT_REQUIRED');
  assert.equal(revoked.state.revision, granted.state.revision + 1);
  const before = JSON.stringify(revoked.state);
  assert.equal(revokeOutboundConsent(revoked.state, 'consent-unknown').state, revoked.state);
  assert.equal(JSON.stringify(revoked.state), before);
});

check('disconnect revokes all connection resources/pending requests, preserves other providers and preferences', () => {
  let state = createConnectionState(PREFS);
  let result = connectReadOnly(state, GITHUB);
  state = result.state;
  const githubId = result.connectionId;
  let read = start(state, githubId, '/repos/acme/demo/contents/README.md');
  state = finish(read.state, read.requestId, 200, { data: { path: 'README.md' } }).state;
  result = connectReadOnly(state, MODEL);
  state = result.state;
  const modelId = result.connectionId;
  const consent = grantOutboundConsent(state, consentRequest(modelId));
  state = consent.state;
  read = start(state, modelId, '/models');
  state = finish(read.state, read.requestId, 200, { data: { models: ['example-model'] } }).state;
  const pending = start(state, githubId, '/repos/acme/demo/contents/later.md');
  state = pending.state;
  const disconnected = disconnectReadOnly(state, githubId);
  assert.equal(disconnected.ok, true);
  assert.equal(disconnected.state.connections[githubId], undefined);
  assert.equal(disconnected.state.snapshots[githubId], undefined);
  assert.equal(disconnected.state.requests[pending.requestId], undefined);
  assert.ok(disconnected.state.cancelledRequests.includes(pending.requestId));
  assert.equal(disconnected.state.connections[modelId].provider, 'model-compat-gateway');
  assert.equal(disconnected.state.snapshots[modelId].data.models[0], 'example-model');
  assert.equal(disconnected.state.outboundConsents[consent.consentId].status, 'granted');
  assert.deepEqual(disconnected.state.preferences, PREFS);
  const late = finish(disconnected.state, pending.requestId, 200, { data: { path: 'later.md' } });
  assert.equal(late.code, 'REQUEST_CANCELLED');
  assert.equal(late.lateResponseDiscarded, true);
  assert.equal(late.state.snapshots[githubId], undefined);
  assert.equal(disconnectReadOnly(disconnected.state, githubId).code, 'CONNECTION_NOT_FOUND');
});

check('disconnectAll clears every grant/snapshot/consent and keeps non-sensitive preferences', () => {
  let state = createConnectionState(PREFS);
  let result = connectReadOnly(state, GITHUB);
  state = connectReadOnly(result.state, MODEL).state;
  const modelId = Object.values(state.connections).find((connection) => connection.provider === 'model-compat-gateway').id;
  const granted = grantOutboundConsent(state, consentRequest(modelId));
  state = granted.state;
  const pending = start(state, result.connectionId, '/repos/acme/demo/contents/a.md');
  state = pending.state;
  const cleared = disconnectAll(state);
  assert.equal(cleared.ok, true);
  assert.deepEqual(cleared.state.connections, {});
  assert.deepEqual(cleared.state.snapshots, {});
  assert.deepEqual(cleared.state.outboundConsents, {});
  assert.deepEqual(cleared.state.requests, {});
  assert.deepEqual(cleared.state.preferences, PREFS);
  assert.equal(cleared.state.events.some((item) => item.type === 'connection-cleared'), true);
  const again = disconnectAll(cleared.state);
  assert.equal(again.state, cleared.state);
});

check('sanitized audit and summary contain no snapshot payloads or secrets', () => {
  const connected = connectReadOnly(createConnectionState(PREFS), GITHUB);
  const id = connected.connectionId;
  const read = start(connected.state, id, '/repos/acme/demo/contents/README.md');
  const done = finish(read.state, read.requestId, 200, { data: { path: 'README.md', text: 'public test payload' } });
  const summary = summarizeConnectionState(done.state);
  assert.equal(summary.revision, done.state.revision);
  assert.equal(summary.simulationOnly, true);
  assert.equal(summary.connections.length, 1);
  assert.equal(summary.connections[0].provider, 'github-public');
  assert.deepEqual(summary.snapshotConnectionIds, [id]);
  assert.deepEqual(summary.preferences, PREFS);
  for (const item of done.state.events) {
    assert.equal(JSON.stringify(item).includes('public test payload'), false);
    assert.equal(Object.keys(item).some((key) => /token|secret|authorization|api.?key/i.test(key)), false);
  }
  assert.equal(JSON.stringify(summary).includes('public test payload'), false);
  assert.deepEqual(SUPPORTED_HTTP_STATUSES, [200, 401, 403, 429, 500, 503]);
});

console.log(`\nR31-07 read-only connection simulation: ${passed} passed, ${failures.length} failed`);
const summary = {
  root: 'docs/ui-ux-v5.4-r3.1/tests', simulationOnly: SIMULATION_ONLY,
  providers: CONNECTION_POLICY.providers.length,
  blockedProviders: CONNECTION_POLICY.providers.filter((p) => p.available === false).map((p) => p.id),
  independentConsents: CONNECTION_POLICY.consents.length,
  simulatedStatusesCovered: [200, 401, 429, 503, 499],
  negotiatedLiveSurfaces: ['private-gateway', 'model-compatibility-live-test'],
};
console.log(JSON.stringify(summary, null, 2));
if (failures.length > 0) {
  for (const failure of failures) console.error(failure.error.stack);
  process.exitCode = 1;
}
