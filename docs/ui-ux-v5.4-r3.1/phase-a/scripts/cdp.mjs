import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const candidates = [
  process.env.CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

export const chromeBin = candidates.find((p) => fs.existsSync(p));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Minimal Chrome DevTools Protocol client. It uses only the built-in WebSocket
 * and fetch, so the design-review workflow installs no browser package.
 */
export async function openChrome() {
  if (!chromeBin) {
    throw new Error('No local Chrome/Chromium/Edge found; real-browser capture is BLOCKED.');
  }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ade-phase-a-'));
  const chrome = spawn(chromeBin, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-default-apps',
    '--disable-extensions',
    '--metrics-recording-only',
    '--disable-features=Translate',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  chrome.stderr.on('data', (data) => { stderr += data; });
  let ws;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) await wait(50);
    if (!fs.existsSync(portFile)) throw new Error('Chrome did not expose DevTools: ' + stderr.slice(-1200));
    const [port] = fs.readFileSync(portFile, 'utf8').trim().split('\n');
    let page;
    for (let i = 0; i < 100; i++) {
      const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      page = pages.find((p) => p.type === 'page');
      if (page) break;
      await wait(50);
    }
    if (!page?.webSocketDebuggerUrl) throw new Error('Chrome exposed no page target');
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    let sequence = 0;
    const pending = new Map();
    const listeners = new Map();
    const runtimeErrors = [];
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const request = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) request.reject(new Error(message.error.message));
        else request.resolve(message.result);
        return;
      }
      if (message.method === 'Runtime.exceptionThrown') {
        runtimeErrors.push(message.params.exceptionDetails?.exception?.description
          ?? message.params.exceptionDetails?.text
          ?? 'Runtime exception');
      }
      for (const listener of listeners.get(message.method) ?? []) listener(message.params);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
    const on = (method, listener) => {
      const list = listeners.get(method) ?? [];
      list.push(listener);
      listeners.set(method, list);
      return () => listeners.set(method, (listeners.get(method) ?? []).filter((item) => item !== listener));
    };
    const once = (method, timeoutMs = 8000) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        off();
        reject(new Error(`timeout waiting for ${method}`));
      }, timeoutMs);
      const off = on(method, (params) => {
        clearTimeout(timer);
        off();
        resolve(params);
      });
    });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

    const evaluate = async (expression) => {
      const result = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
        userGesture: true,
      });
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description
          ?? result.exceptionDetails.text);
      }
      return result.result.value;
    };

    const navigate = async (url) => {
      const current = await evaluate('location.href');
      if (current.split('#')[0] === url.split('#')[0] && url.includes('#')) {
        await evaluate(`(() => {
          location.hash = ${JSON.stringify(url.slice(url.indexOf('#')))};
        })()`);
        await wait(180);
        await evaluate(`(async () => {
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        })()`);
        return;
      }
      const loaded = once('Page.loadEventFired');
      await send('Page.navigate', { url });
      await loaded;
      await evaluate(`(async () => {
        if (document.fonts?.ready) await document.fonts.ready;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      })()`);
    };

    const setViewport = async (width, height, mobile = false) => {
      await send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile,
        screenWidth: width,
        screenHeight: height,
      });
    };

    const screenshot = async (file, { fullPage = false } = {}) => {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      let params = { format: 'png', fromSurface: true, captureBeyondViewport: false };
      if (fullPage) {
        const metrics = await send('Page.getLayoutMetrics');
        const size = metrics.cssContentSize ?? metrics.contentSize;
        params = {
          format: 'png',
          fromSurface: true,
          captureBeyondViewport: true,
          clip: { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1 },
        };
      }
      const { data } = await send('Page.captureScreenshot', params);
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      return file;
    };

    const close = async () => {
      try { ws?.close(); } catch { /* already closed */ }
      chrome.kill('SIGTERM');
      await wait(150);
      try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* temp cleanup */ }
    };

    return {
      send,
      evaluate,
      navigate,
      setViewport,
      screenshot,
      close,
      runtimeErrors,
      wait,
    };
  } catch (error) {
    try { ws?.close(); } catch { /* ignore */ }
    chrome.kill('SIGTERM');
    throw error;
  }
}
