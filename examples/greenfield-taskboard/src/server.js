import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const assets = new Map([
  ['/', ['../public/index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['../public/app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['../public/style.css', 'text/css; charset=utf-8']]
]);

function json(res, code, value) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function body(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) {
      const error = new Error('request too large');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('invalid JSON');
    error.status = 400;
    throw error;
  }
}

export function createApp() {
  const tasks = new Map();
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname;
    try {
      if (path === '/healthz' && req.method === 'GET') return json(res, 200, { status: 'ok' });
      if (path === '/api/tasks' && req.method === 'GET') return json(res, 200, [...tasks.values()]);
      if (path === '/api/tasks' && req.method === 'POST') {
        const data = await body(req);
        const title = typeof data?.title === 'string' ? data.title.trim() : '';
        if (!title || title.length > 100) return json(res, 400, { error: 'title must contain 1–100 characters' });
        const task = { id: randomUUID(), title, done: false };
        tasks.set(task.id, task);
        return json(res, 201, task);
      }
      const id = path.match(/^\/api\/tasks\/([^/]+)$/)?.[1];
      if (id && req.method === 'PATCH') {
        if (!tasks.has(id)) return json(res, 404, { error: 'not found' });
        const data = await body(req);
        if (typeof data?.done !== 'boolean') return json(res, 400, { error: 'done must be boolean' });
        const task = { ...tasks.get(id), done: data.done };
        tasks.set(id, task);
        return json(res, 200, task);
      }
      if (id && req.method === 'DELETE') {
        if (!tasks.delete(id)) return json(res, 404, { error: 'not found' });
        res.writeHead(204);
        return res.end();
      }
      if (req.method === 'GET' && assets.has(path)) {
        const [file, type] = assets.get(path);
        res.writeHead(200, {
          'content-type': type,
          'x-content-type-options': 'nosniff',
          'content-security-policy': "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
        });
        return res.end(await readFile(new URL(file, import.meta.url)));
      }
      return json(res, 404, { error: 'not found' });
    } catch (error) {
      if (!res.headersSent) return json(res, error.status || 500, { error: error.status ? error.message : 'internal error' });
      res.end();
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const server = createApp();
  server.listen(port, host, () => console.log(`Greenfield Taskboard listening on http://${host}:${port}`));
}
