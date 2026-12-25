/* ADE V5.4 R3.1 — 阶段 D 正式构建的视觉状态截图。
 * 运行：node docs/ui-ux-v5.4-r3.1/phase-d/tests/capture-visual.mjs baseline|actual
 * baseline 只允许在没有基线时创建一次；不得为了让测试通过而重拍基线。
 * 全部使用真实 HTTP 正式构建、同一个本机 Chrome 与固定字体/主题/数据/状态。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openChrome } from '../../phase-a/scripts/cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PHASE_D = path.resolve(HERE, '..');
const VISUAL = path.join(PHASE_D, 'visual');
const BASE = process.env.ADE_BASE_URL || 'http://127.0.0.1:4174/';
const ROOT = path.resolve(PHASE_D, '../../..');
const mode = process.argv[2];
if (!['baseline', 'actual'].includes(mode)) {
  console.error('usage: capture-visual.mjs baseline|actual');
  process.exit(2);
}
if (mode === 'baseline' && fs.existsSync(path.join(VISUAL, 'baseline', 'manifest.json')) && !process.argv.includes('--new-baseline')) {
  console.error('Refusing to overwrite the frozen baseline. Visual baselines must not be changed to hide failures.');
  process.exit(2);
}

export const VIEWPORTS = [
  { width: 1440, height: 980, mobile: false, label: 'desktop-1440' },
  { width: 1280, height: 900, mobile: false, label: 'desktop-1280' },
  { width: 1024, height: 800, mobile: false, label: 'desktop-1024' },
  { width: 390, height: 844, mobile: true, label: 'mobile-390' },
  { width: 360, height: 800, mobile: true, label: 'mobile-360' },
  { width: 320, height: 700, mobile: true, label: 'mobile-320' },
];

export const STATES = [
  { id: 'home', route: 'home', description: '首页 / 暖纸浅色默认主题' },
  { id: 'needs', route: 'needs', description: '需求发现 / 四题未回答' },
  { id: 'needs-brief', route: 'needs', description: '需求发现 / 示例已填入，步骤状态变为已确认', prep: 'needs-demo' },
  { id: 'goal', route: 'goal', description: 'Goal 工作台 / 空草稿与缺口' },
  { id: 'goal-filled', route: 'goal', description: 'Goal 工作台 / 示例草稿、实时预览与导出可用', prep: 'goal-demo' },
  { id: 'connect', route: 'connect', description: '连接 / 四种模式与授权边界' },
  { id: 'library', route: 'r31-library', description: '知识库 / 解法、章节、术语入口' },
  { id: 'search', route: 'home', description: '首页 / 本地搜索浮层与中文查询结果', prep: 'search-visual' },
];

const outRoot = path.join(VISUAL, mode);
if (mode === 'actual' && fs.existsSync(outRoot)) fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(outRoot, { recursive: true });

const indexPath = path.join(ROOT, 'index.html');
const buildSha256 = crypto.createHash('sha256').update(fs.readFileSync(indexPath)).digest('hex');
let gitHead = 'unknown';
try {
  const { execFileSync } = await import('node:child_process');
  gitHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
} catch { /* metadata only */ }

const cdp = await openChrome();
const screenshots = [];
try {
  await cdp.navigate(BASE);
  for (const viewport of VIEWPORTS) {
    await cdp.setViewport(viewport.width, viewport.height, viewport.mobile);
    for (const state of STATES) {
      await cdp.evaluate('localStorage.clear()');
      const url = `${BASE}?visual=${mode}-${state.id}-${viewport.label}#${state.route}`;
      await cdp.navigate(url);
      await cdp.wait(120);
      if (state.prep === 'needs-demo') {
        await cdp.evaluate("document.getElementById('r31-need-demo').click()");
        await cdp.wait(80);
      } else if (state.prep === 'goal-demo') {
        await cdp.evaluate("document.getElementById('r31-goal-demo').click()");
        await cdp.wait(80);
      } else if (state.prep === 'search-visual') {
        await cdp.evaluate("document.getElementById('r31-search-btn').click()");
        await cdp.evaluate(`(() => { const input = document.getElementById('r31-search-input'); input.value = '视觉'; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
        await cdp.wait(120);
      }
      await cdp.evaluate(`(() => {
        document.documentElement.style.scrollBehavior = 'auto';
        if (${JSON.stringify(state.id)} === 'home' || ${JSON.stringify(state.id)} === 'search') window.scrollTo(0, 0);
        else document.getElementById(${JSON.stringify(state.route)}).scrollIntoView({ block: 'start' });
        return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      })()`);
      await cdp.wait(100);
      const file = path.join(outRoot, viewport.label, state.id + '.png');
      await cdp.screenshot(file);
      const metrics = await cdp.evaluate(`(() => {
        const target = document.getElementById(${JSON.stringify(state.route)});
        const rect = target ? target.getBoundingClientRect() : null;
        return {
          innerWidth, innerHeight,
          scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
          scrollHeight: document.documentElement.scrollHeight,
          scrollY: Math.round(window.scrollY),
          routeTop: rect ? Math.round(rect.top) : null,
          routeVisible: rect ? rect.bottom > 0 && rect.top < innerHeight : false,
          h1: (document.querySelector('#r31-app h1, h1') || {}).innerText || '',
          activeChannel: (document.querySelector('.r31-nav a[aria-current="page"]') || {}).textContent || '',
          searchOpen: !document.getElementById('r31-search-overlay').hidden,
          modeLabel: (document.getElementById('r31-mode-label') || {}).textContent || ''
        };
      })()`);
      screenshots.push({ viewport: viewport.label, state: state.id, route: state.route, file: path.relative(VISUAL, file).split(path.sep).join('/'), metrics });
      console.log('captured', mode, viewport.label, state.id, JSON.stringify(metrics).slice(0, 160));
    }
  }
  const manifest = {
    phase: 'V5.4 R3.1 阶段 D 视觉状态截图',
    mode,
    generatedAt: new Date().toISOString(),
    baseUrl: BASE,
    browser: 'local Google Chrome headless via CDP',
    environment: { viewport: VIEWPORTS, deviceScaleFactor: 1, prefersReducedMotion: 'reduce', theme: 'light (唯一已审定主题)', data: '构建产物内嵌真实内容；状态示例为界面明确标注的模拟示例' },
    baselineProvenance: mode === 'baseline'
      ? '阶段 A 用户组合审定没有交付单一组合原型文件。阶段 B 将“B 骨架 + A 排版/字号 + C 步骤状态标签、浅色唯一主题”的正式实现冻结为本阶段组合参考基线；这是视觉回归基线，不代替用户最终人工验收。原始 B 原型保留作设计来源对照。'
      : '对照 phase-d/visual/baseline 中冻结的组合参考基线；不得修改基线。',
    build: { gitHead, indexSha256: buildSha256, indexPath: 'index.html' },
    states: STATES,
    screenshots
  };
  fs.writeFileSync(path.join(outRoot, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`wrote ${screenshots.length} screenshots to ${outRoot}`);
} finally {
  await cdp.close();
}
