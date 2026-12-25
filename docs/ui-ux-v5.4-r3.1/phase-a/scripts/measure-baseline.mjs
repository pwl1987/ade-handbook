import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openChrome } from './cdp.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(__dirname, '../baseline/baseline-metrics.json');
const origin = process.env.ADE_ORIGIN || 'http://127.0.0.1:8765';
const protoPath = '/docs/ui-ux-v5.4-r3.1/ADE-V5.4-R3.1-%E4%BA%A4%E4%BA%92%E5%8E%9F%E5%9E%8B.html';

const probe = `(() => {
  const cs = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      text: el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 90),
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      lineHeight: s.lineHeight,
      fontWeight: s.fontWeight,
      color: s.color,
      background: s.backgroundColor,
      width: Math.round(r.width),
      height: Math.round(r.height),
      padding: s.padding,
      gap: s.gap,
      borderRadius: s.borderRadius,
      position: s.position,
    };
  };
  const count = (sel) => document.querySelectorAll(sel).length;
  return {
    title: document.title,
    lang: document.documentElement.lang,
    viewport: { width: innerWidth, height: innerHeight },
    document: {
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      bodyColor: getComputedStyle(document.body).color,
      bodyFont: getComputedStyle(document.body).fontFamily,
      bodyFontSize: getComputedStyle(document.body).fontSize,
      bodyLineHeight: getComputedStyle(document.body).lineHeight,
    },
    counts: {
      h1: count('h1'),
      h2: count('h2'),
      h3: count('h3'),
      sections: count('section'),
      navLinks: count('nav a, .sidebar a, #nav button'),
      buttons: count('button'),
      inputs: count('input, textarea, select'),
      cards: count('.card, .guide-card, .solution-card, .panel'),
      details: count('details'),
      scripts: count('script'),
    },
    key: {
      topbar: cs('header, .top'),
      brand: cs('.brand, .brand-title, .brand b'),
      nav: cs('aside.sidebar, #nav'),
      main: cs('main.main, #main'),
      h1: cs('h1'),
      h2: cs('h2'),
      primaryButton: cs('.primary, button.primary, .hero-action, .hero-actions a'),
      input: cs('input, textarea'),
    },
    navLabels: [...document.querySelectorAll('aside.sidebar a, #nav button, nav a')]
      .map((e) => e.textContent.trim().replace(/\\s+/g, ' ').slice(0, 60))
      .filter(Boolean)
      .slice(0, 40),
    hashes: [...new Set([...document.querySelectorAll('a[href*="#"]')].map((a) => a.getAttribute('href')))]
      .filter((h) => h && !h.startsWith('#'))
      .slice(0, 20),
    anchors: [...document.querySelectorAll('section[id], h1[id], h2[id], h3[id]')].map((e) => e.id).slice(0, 40),
  };
})()`;

const browser = await openChrome();
const results = [];
try {
  const targets = [
    ['formal-home', `${origin}/index.html`],
    ['prototype-home', `${origin}${protoPath}#home`],
    ['prototype-needs', `${origin}${protoPath}#needs`],
    ['prototype-goal', `${origin}${protoPath}#goal`],
  ];
  for (const [name, url] of targets) {
    for (const [viewport, width, height, mobile] of [['desktop', 1440, 980, false], ['mobile', 390, 844, true]]) {
      await browser.setViewport(width, height, mobile);
      await browser.navigate(url);
      await browser.wait(250);
      const metrics = await browser.evaluate(probe);
      results.push({ name, viewport, ...metrics });
    }
  }
  fs.writeFileSync(out, JSON.stringify(results, null, 2));
  for (const row of results) {
    console.log(row.name, row.viewport, JSON.stringify({
      doc: row.document,
      counts: row.counts,
      h1: row.key.h1 && { size: row.key.h1.fontSize, family: row.key.h1.fontFamily, weight: row.key.h1.fontWeight },
      main: row.key.main && { width: row.key.main.width, padding: row.key.main.padding },
      topbar: row.key.topbar && { height: row.key.topbar.height, background: row.key.topbar.background },
    }));
  }
} finally {
  await browser.close();
}
