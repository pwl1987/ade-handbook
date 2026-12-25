import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openChrome } from './cdp.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(__dirname, '../baseline');
const origin = process.env.ADE_ORIGIN || 'http://127.0.0.1:8765';
const protoPath = '/docs/ui-ux-v5.4-r3.1/ADE-V5.4-R3.1-%E4%BA%A4%E4%BA%92%E5%8E%9F%E5%9E%8B.html';

const targets = [
  ['formal-home', `${origin}/index.html`],
  ['formal-needs', `${origin}/index.html#needs`],
  ['formal-goal', `${origin}/index.html#goal`],
  ['prototype-home', `${origin}${protoPath}#home`],
  ['prototype-needs', `${origin}${protoPath}#needs`],
  ['prototype-goal', `${origin}${protoPath}#goal`],
];

const browser = await openChrome();
try {
  for (const [name, url] of targets) {
    for (const [viewport, width, height, mobile] of [['desktop', 1440, 980, false], ['mobile', 390, 844, true]]) {
      await browser.setViewport(width, height, mobile);
      await browser.navigate(url);
      await browser.wait(350);
      await browser.screenshot(path.join(out, `${name}-${viewport}.png`));
      const metrics = await browser.evaluate(`(() => ({
        title: document.title,
        url: location.href,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: innerWidth,
        scrollHeight: document.documentElement.scrollHeight,
        headings: [...document.querySelectorAll('h1,h2')].slice(0, 12).map(e => e.textContent.trim().slice(0, 90)),
      }))()`);
      console.log(name, viewport, JSON.stringify(metrics));
    }
  }
  if (browser.runtimeErrors.length) {
    console.log('RUNTIME_ERRORS', JSON.stringify(browser.runtimeErrors));
  } else {
    console.log('RUNTIME_ERRORS 0');
  }
} finally {
  await browser.close();
}
