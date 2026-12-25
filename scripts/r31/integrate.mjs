import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const readAsset = (name) => readFileSync(path.join(here, name), 'utf8');

const shell = readAsset('shell.html');
const designCss = readAsset('design.css');
const goalBuilderJs = readAsset('goal-builder.js');
const appJs = readAsset('app.js');
const needQuestions = JSON.parse(readAsset('questions.json'));

/** 阶段 A 审定基线；正式页面保留它作为增量对账来源，不用生成时间冒充版本。 */
export const R31_REFERENCE_SHA = '9d2e5f0c69d9667138b100d032d547791ad917e5';

function scriptSafeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

/**
 * 把 R3.1 的已审定组合（B 首页/Goal 骨架 + A 字体与配色 + C 状态标签）接入正式
 * `index.html` 的生成路径。只在 `scripts/build.mjs` 调用，不直接改写生成物。
 */
export function integrateIndexHtml(html, { meta, chapters = [], solutions = [], glossary = [] }) {
  if (!html.includes('<main class="main">')) throw new Error('R3.1 接入失败：找不到正式页面 main 容器');
  if (!html.includes('</main>')) throw new Error('R3.1 接入失败：找不到正式页面 main 结束标签');
  if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('R3.1 接入失败：找不到 head/body 边界');

  const data = {
    contentVersion: meta.version || '5.3.0',
    referenceSHA: R31_REFERENCE_SHA,
    needQuestions,
    solutions: solutions.map((item) => ({
      id: item.id,
      title: item.title,
      symptom: item.symptom,
      tags: item.tags || [],
      groupLabel: item.groupLabel || '',
    })),
    chapters: chapters.map((item) => ({
      id: item.id,
      title: item.title,
      what: item.what,
      quadrantLabel: item.quadrantLabel || '',
    })),
    glossary: glossary.map((item) => ({
      id: item.id,
      name: item.name,
      plain: item.plain,
      cat: item.cat || '',
    })),
  };

  const styleTag = `<style id="r31-design-system">\n${designCss}\n</style>\n`;
  const filledShell = shell
    .replaceAll('{{chapters}}', String(chapters.length))
    .replaceAll('{{solutions}}', String(solutions.length))
    .replaceAll('{{glossary}}', String(glossary.length));
  const appOpen = `<div id="r31-app" hidden>\n${filledShell}\n</div>\n`;
  const legacyHead = `<div class="r31-legacy-head"><p class="r31-kicker"><span>05</span> 原始手册全文</p><h2>既有内容与路由（v${meta.version || '5.3.0'}）</h2><p>以下保留 ${chapters.length} 章、${solutions.length} 条解法、${glossary.length} 词及全部原始锚点；搜索、复制与无 JavaScript 阅读继续可用。</p></div>`;
  const scripts = [
    `<script id="r31-embedded-data">window.__ADE_R31__=${scriptSafeJson(data)};</script>`,
    `<script id="r31-goal-builder">\n${goalBuilderJs}\n</script>`,
    `<script id="r31-app-controller">\n${appJs}\n</script>`,
  ].join('\n') + '\n';

  let out = html;
  out = out.replace('</head>', () => `${styleTag}</head>`);
  out = out.replace('<main class="main">', () => `<main class="main">\n${appOpen}<div class="r31-legacy" id="r31-legacy">\n${legacyHead}\n`);
  out = out.replace('</main>', () => '</div>\n</main>');
  out = out.replace('</body>', () => `${scripts}</body>`);
  return out;
}
