import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/server.js';

async function withApp(fn) {
  const server = createApp();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    await fn((path, options) => fetch(base + path, options));
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

const payload = (method, value) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(value)
});

test('health and real web page', () =>
  withApp(async (req) => {
    assert.deepEqual(await (await req('/healthz')).json(), { status: 'ok' });
    const res = await req('/');
    assert.equal(res.status, 200);
    assert.match(await res.text(), /我的任务清单/);
    assert.equal((await req('/app.js')).status, 200);
  }));

test('create, list, complete, delete', () =>
  withApp(async (req) => {
    assert.deepEqual(await (await req('/api/tasks')).json(), []);
    const created = await req('/api/tasks', payload('POST', { title: '  测试任务  ' }));
    assert.equal(created.status, 201);
    const task = await created.json();
    assert.equal(task.title, '测试任务');
    assert.equal(task.done, false);
    assert.deepEqual(await (await req('/api/tasks')).json(), [task]);
    const updated = await (await req('/api/tasks/' + task.id, payload('PATCH', { done: true }))).json();
    assert.equal(updated.done, true);
    assert.equal((await req('/api/tasks/' + task.id, { method: 'DELETE' })).status, 204);
    assert.deepEqual(await (await req('/api/tasks')).json(), []);
  }));

test('bad inputs and missing resources', () =>
  withApp(async (req) => {
    assert.equal((await req('/api/tasks', payload('POST', { title: ' ' }))).status, 400);
    assert.equal((await req('/api/tasks', payload('POST', { title: 'x'.repeat(101) }))).status, 400);
    assert.equal((await req('/api/tasks', { method: 'POST', body: 'invalid' })).status, 400);
    const created = await (await req('/api/tasks', payload('POST', { title: 'good' }))).json();
    assert.equal((await req('/api/tasks/' + created.id, payload('PATCH', { done: 'yes' }))).status, 400);
    assert.equal((await req('/api/tasks/missing', { method: 'DELETE' })).status, 404);
    assert.equal((await req('/not-found')).status, 404);
  }));

test('each server has isolated data', async () => {
  await withApp(async (req) => {
    assert.equal((await req('/api/tasks', payload('POST', { title: 'isolated' }))).status, 201);
  });
  await withApp(async (req) => {
    assert.deepEqual(await (await req('/api/tasks')).json(), []);
  });
});
