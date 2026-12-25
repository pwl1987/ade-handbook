// 生成阶段 A 的三份可编辑 SVG 设计板（纯矢量文字与形状，非截图嵌入）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../svg');
fs.mkdirSync(outDir, { recursive: true });
const W = 1600, H = 1160;
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function tx(x, y, s, o = {}) {
  const { size = 14, fill = '#111', weight = 500, anchor = 'start', mono = false, spacing = '0', opacity = '1' } = o;
  return `<text x="${x}" y="${y}" font-family="${mono ? 'ui-monospace,SFMono-Regular,Menlo,monospace' : '-apple-system,BlinkMacSystemFont,PingFang SC,Hiragino Sans GB,Microsoft YaHei,sans-serif'}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${spacing}" opacity="${opacity}">${esc(s)}</text>`;
}
function rect(x, y, w, h, o = {}) {
  const { fill = 'none', stroke = 'none', rx = 0, sw = 1, opacity = '1', dash = '' } = o;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
}
function circle(x, y, r, o = {}) { const { fill = 'none', stroke = 'none', sw = 1 } = o; return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`; }
function line(x1, y1, x2, y2, o = {}) { const { stroke = '#ddd', sw = 1, dash = '', opacity = '1' } = o; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`; }
function lines(x, y, arr, o = {}) { const lh = o.lh || 22; return arr.map((s, i) => tx(x, y + i * lh, s, o)).join(''); }
function pill(x, y, w, h, label, o = {}) { return rect(x, y, w, h, { fill: o.fill || '#eee', stroke: o.stroke || 'none', rx: h / 2, sw: 1.5 }) + tx(x + w / 2, y + h / 2 + 4, label, { size: o.size || 12, fill: o.color || '#222', weight: o.weight || 600, anchor: 'middle', mono: o.mono }); }
function panel(ox, num, title, note, bg, stroke) {
  const x = ox, y = 214, w = 496, h = 898;
  return `${rect(x, y, w, h, { fill: bg, stroke, rx: 20, sw: 1.5 })}
    ${rect(x + 22, y + 24, 38, 24, { fill: stroke, rx: 6 })}${tx(x + 41, y + 40, num, { size: 12, weight: 800, anchor: 'middle', fill: '#fff' })}
    ${tx(x + 72, y + 42, title, { size: 21, weight: 800, fill: '#f5f7fa' })}${tx(x + 22, y + 74, note, { size: 13, fill: '#aab7c6' })}`;
}
function noteList(ox, items, accent) {
  const x = ox + 26, y = 1004;
  return items.map((s, i) => `${circle(x + 4, y + i * 29 - 4, 4, { fill: accent })}${tx(x + 18, y + i * 29, s, { size: 13.5, fill: '#d3dce6' })}`).join('');
}
function doc(o) {
  const { file, title, number, subtitle, bg, glow, ink, muted, accent, grid } = o;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="svgTitle svgDesc">
<title id="svgTitle">${esc(title)}</title><desc id="svgDesc">${esc(subtitle)} 可编辑矢量设计板；基于阶段 A 已运行的真实 HTML 原型绘制，文字与形状均可修改。</desc>
<defs><radialGradient id="glow" cx="82%" cy="0%" r="72%"><stop offset="0" stop-color="${glow}" stop-opacity=".32"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient><pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="${grid}" stroke-width="1"/></pattern></defs>
${rect(0, 0, W, H, { fill: bg })}${rect(0, 0, W, H, { fill: 'url(#grid)' })}${rect(0, 0, W, H, { fill: 'url(#glow)' })}
${tx(48, 52, `ADE · V5.4 R3.1 · 阶段 A 设计候选 ${number}`, { size: 13, fill: accent, weight: 700, mono: true, spacing: '2' })}
${tx(48, 112, title, { size: 46, fill: ink, weight: 800 })}${tx(48, 148, subtitle, { size: 16, fill: muted })}
${tx(1552, 58, 'DESIGN CANDIDATE · 待用户审定', { size: 12.5, fill: accent, weight: 700, anchor: 'end', mono: true, spacing: '1.4' })}
${tx(1552, 112, '矢量设计板 / 可编辑 SVG', { size: 16, fill: ink, weight: 700, anchor: 'end' })}${tx(1552, 140, '依据真实运行截图归纳；交互与像素以 HTML / PNG 证据为准', { size: 12.5, fill: muted, anchor: 'end' })}
${line(48, 178, 1552, 178, { stroke: accent, sw: 1, opacity: '.35' })}
${o.panels}
${tx(48, 1138, '灵感来源：Poteto pstack Prototype / Visual Parity / Verify App、Anthropic Frontend Design 的公开实践，经独立判断后转译为 ADE 场景；不复制原文。', { size: 12, fill: muted })}
</svg>\n`;
}
function save(name, content) { fs.writeFileSync(path.join(outDir, name), content); console.log('wrote', name, content.length); }

/* ---------- A · Focus 桌面 ---------- */
{
  const bg = '#f6f0e5', paper = '#fffdf8', ink = '#2b2118', muted = '#6f6255', accent = '#b44b2b', teal = '#245d52', honey = '#edb64b', line = '#d8cab5';
  const title = '先选一个起点，再进入下一步。';
  const subtitle = '暖纸编辑部 · 轻量可读、一页四题、安静编辑；平衡可读性、密度与人工取舍。';
  let p = panel(48, 'A', '首页 / 找到起点', '暖色纸面、编辑排版、路径推荐靠右；把“搜索框优先”改为“起点优先”。', '#241b15', '#2b2118');
  let ox = 64, oy = 302;
  p += rect(ox, oy, 464, 520, { fill: paper, stroke: line, rx: 12 }) + rect(ox, oy, 464, 46, { fill: '#fffaf0', stroke: line, rx: 12 });
  p += tx(ox + 16, oy + 29, 'ADE', { size: 18, weight: 900, fill: accent, mono: true }) + tx(ox + 62, oy + 28, '研发百科', { size: 13, weight: 700, fill: ink });
  p += pill(ox + 164, oy + 12, 138, 24, '搜索 · 找我卡住的地方', { fill: '#f5eee1', color: muted, size: 10.5 }) + pill(ox + 318, oy + 12, 62, 24, '先诊断', { fill: accent, color: paper, size: 11 }) + tx(ox + 394, oy + 28, '字号 · 主题', { size: 10.5, fill: muted });
  p += tx(ox + 28, oy + 88, '你今天卡的，往往不是方法本身。', { size: 11.5, fill: accent, weight: 700, spacing: '1' });
  p += lines(ox + 28, oy + 128, ['先选一个起点，', '再进入下一步。'], { size: 31, lh: 40, weight: 800, fill: ink });
  p += lines(ox + 28, oy + 208, ['不必读完 46 章，也不必假装知道自己要什么。', '选一句最像你的话，获得一条可逆的下一步。'], { size: 12.5, lh: 21, fill: muted });
  p += pill(ox + 28, oy + 254, 146, 38, '我不知道下一步 →', { fill: accent, color: '#fff8ef', size: 13 }) + pill(ox + 182, oy + 254, 132, 38, '我有想解决的问题 →', { fill: '#f2e8d8', color: ink, size: 12 });
  p += rect(ox + 28, oy + 312, 408, 1, { fill: line }) + tx(ox + 28, oy + 338, '或者，直接看下面哪句像你：', { size: 11.5, fill: muted });
  const starters = [['A', '完全不知道从哪开始', '先做只读诊断；不盲写代码'], ['B', '有想法，但说不清要不要做', '把争论变成一次最小可逆原型'], ['C', '做完了，却说不出是否真的可用', '用真实旅程与可运行证据验收']];
  starters.forEach((s, i) => {
    const y = oy + 350 + i * 50;
    p += rect(ox + 28, y, 408, 42, { fill: i === 0 ? '#fdf3e4' : '#fffdf8', stroke: i === 0 ? accent : line, rx: 9, sw: i === 0 ? 1.5 : 1 });
    p += circle(ox + 48, y + 21, 12, { fill: i === 0 ? accent : '#eadfce' }); p += tx(ox + 48, y + 25, s[0], { size: 11, fill: i === 0 ? '#fff' : ink, weight: 800, anchor: 'middle', mono: true });
    p += tx(ox + 70, y + 18, s[1], { size: 12, weight: 700, fill: ink }) + tx(ox + 70, y + 33, s[2], { size: 10, fill: muted });
    p += tx(ox + 422, y + 25, '→', { size: 14, fill: accent, anchor: 'end' });
  });
  p += tx(ox + 28, oy + 506, '本地基础能力始终可用；AI 与 GitHub 未连接也不阻塞下一步。', { size: 10, fill: teal });
  p += noteList(48, ['先选“起点”而不是先读长文；主按钮为零歧义动作。', '一张纸式排版与暖色建立“可停下来想想”的心理感受。', '代价：比纯键盘方案多一次点击；不允许自签审定。'], accent);

  p += panel(552, 'A', '需求发现 / 四题同页 + 实时摘要', '取消“下一题”：四题同页可改；右侧只汇总已确认与待确认，不把建议写成事实。', '#241b15', '#2b2118');
  ox = 568; oy = 302;
  p += rect(ox, oy, 464, 520, { fill: paper, stroke: line, rx: 12 });
  p += tx(ox + 24, oy + 34, '我的研发导航 / 需求发现', { size: 11, fill: accent, weight: 700 });
  p += tx(ox + 24, oy + 74, '只答现在知道的，其余留待确认。', { size: 20, weight: 850, fill: ink });
  p += tx(ox + 24, oy + 99, '四题都在这一页；没有“下一题”。选中的答案会即时进入右侧摘要。', { size: 10, fill: muted });
  p += rect(ox + 24, oy + 112, 286, 5, { fill: '#efe4d3', rx: 2.5 });
  p += rect(ox + 24, oy + 112, 142, 5, { fill: accent, rx: 2.5 });
  const cards = [
    ['Q1', '项目从哪里开始？', ['已有项目', '全新项目'], 0],
    ['Q2', '谁最先使用它？', ['内部团队', '我自己'], 0],
    ['Q3', '最想先改善？', ['把需求说清', '更快交付'], -1],
    ['Q4', '最不能牺牲？', ['尽快验证', '稳定兼容'], -1]
  ];
  cards.forEach((c, i) => {
    const x = ox + 24 + (i % 2) * 146, y = oy + 132 + Math.floor(i / 2) * 146;
    p += rect(x, y, 138, 132, { fill: '#fffdf8', stroke: line, rx: 11, sw: 1.2 });
    p += tx(x + 12, y + 22, c[0], { size: 9, fill: accent, weight: 800, mono: true });
    p += tx(x + 12, y + 43, c[1], { size: 11.2, weight: 800, fill: ink });
    c[2].forEach((opt, j) => {
      const yy = y + 53 + j * 32, on = c[3] === j;
      p += pill(x + 10, yy, 118, 26, opt, { fill: on ? '#fff2e1' : '#fbf7f0', stroke: on ? accent : line, color: ink, size: 9.3, weight: on ? 750 : 500 });
    });
    p += tx(x + 12, y + 123, c[3] < 0 ? '未回答 · 保留待确认' : '已选 · 可改选', { size: 8.3, fill: muted });
  });
  p += rect(ox + 24, oy + 444, 286, 34, { fill: '#f5eee2', stroke: line, rx: 8, dash: '4 4' });
  p += tx(ox + 36, oy + 465, '不确定？保留“待确认”，不写成事实。', { size: 9.8, fill: muted });
  p += rect(ox + 322, oy + 132, 122, 388, { fill: '#f3eadc', stroke: line, rx: 11 });
  p += tx(ox + 334, oy + 158, '本次需求发现', { size: 11, weight: 800, fill: ink });
  p += tx(ox + 334, oy + 176, '需求草稿 · 本地确定性', { size: 7.8, fill: muted });
  p += rect(ox + 334, oy + 190, 98, 4, { fill: '#dfd0bb', rx: 2 }) + rect(ox + 334, oy + 190, 49, 4, { fill: accent, rx: 2 });
  p += tx(ox + 334, oy + 214, '已确认 2 / 4', { size: 11, weight: 800, fill: accent });
  [['从哪里开始', '已有项目'], ['谁最先用', '内部团队'], ['最想改善', '待确认'], ['不能牺牲', '待确认']].forEach((r, i) => {
    const yy = oy + 238 + i * 38;
    p += tx(ox + 334, yy, r[0], { size: 8.2, fill: muted }) + tx(ox + 432, yy, r[1], { size: 8.2, fill: r[1] === '待确认' ? accent : ink, weight: 750, anchor: 'end' });
    p += rect(ox + 334, yy + 10, 98, 1, { fill: line });
  });
  p += tx(ox + 334, oy + 404, '未选与“请推荐”不计为事实。', { size: 8, fill: muted });
  p += pill(ox + 334, oy + 464, 98, 34, '查看需求简报 →', { fill: accent, stroke: accent, color: '#fff', size: 9 });
  p += tx(ox + 24, oy + 500, 'Goal 前可返回修改；简报与草案均不是已签发合同。', { size: 9.3, fill: teal });
  p += noteList(552, ['四题同页取代逐题向导：判断不变，但把四次翻页收成一次可扫读的选择。', '右侧实时摘要明确区分已确认与待确认；未回答和“不确定”不被冒充为事实。', '审定权始终归人：可以回改、清空或只答部分；草案导出不等于签发。'], accent);

  p += panel(1056, 'A', 'Goal / 左右双栏，逐步锁定', '左侧只编辑当前部分，右侧是待审定草案与“逐步锁定”核对区。', '#241b15', '#2b2118');
  ox = 1072; oy = 302;
  p += rect(ox, oy, 464, 520, { fill: paper, stroke: line, rx: 12 });
  p += tx(ox + 24, oy + 34, '完整研发流程 / GOAL 草案', { size: 11, fill: accent, weight: 700 });
  p += tx(ox + 24, oy + 70, '把已确认的部分，锁定成草稿。', { size: 19, weight: 800, fill: ink });
  p += tx(ox + 24, oy + 92, '未确认项会保留在草案里，不会假装已经确定。', { size: 11, fill: muted });
  p += rect(ox + 24, oy + 108, 416, 24, { fill: '#f1e6d4', rx: 12 }); p += rect(ox + 24, oy + 108, 190, 24, { fill: honey, rx: 12 }); p += tx(ox + 129, oy + 124, '1 目标 ✓   2 边界   3 验收', { size: 10.5, weight: 700, fill: ink, anchor: 'middle' });
  p += tx(ox + 24, oy + 164, '① 目标与基线', { size: 13, weight: 800, fill: ink });
  p += rect(ox + 24, oy + 176, 200, 86, { fill: '#fffaf2', stroke: line, rx: 9 }); p += tx(ox + 36, oy + 198, '目标是什么', { size: 10.5, fill: muted }) + lines(ox + 36, oy + 220, ['让新用户首次打开', '就找到下一步'], { size: 12, fill: ink, weight: 650, lh: 19 });
  p += tx(ox + 240, oy + 164, '② 怎么确认', { size: 13, weight: 800, fill: ink });
  p += rect(ox + 240, oy + 176, 200, 120, { fill: '#fffaf2', stroke: line, rx: 9 });
  [['目标说明为什么值得做', true], ['基线与使用者', true], ['范围与边界', false], ['验收标准与证据', false]].forEach((r, i) => {
    const yy = oy + 197 + i * 25; p += circle(ox + 257, yy, 7, { fill: r[1] ? teal : '#fff', stroke: r[1] ? teal : '#bfae98' }); if (r[1]) p += tx(ox + 257, yy + 3.5, '✓', { size: 9, fill: '#fff', weight: 900, anchor: 'middle' }); p += tx(ox + 272, yy + 4, r[0], { size: 10.5, fill: r[1] ? ink : muted, weight: r[1] ? 700 : 500 });
  });
  p += rect(ox + 24, oy + 282, 416, 1, { fill: line }) + tx(ox + 24, oy + 306, '草稿实时预览', { size: 11, fill: accent, weight: 700, spacing: '1' });
  p += rect(ox + 24, oy + 318, 416, 122, { fill: '#fbf6ed', stroke: line, rx: 10 });
  p += tx(ox + 40, oy + 344, '把洞察变成可运行的最小设计', { size: 14, weight: 800, fill: ink }) + tx(ox + 40, oy + 364, 'draft-f7b2 · 本地确定性 · 不调用 AI', { size: 10, fill: muted, mono: true });
  p += lines(ox + 40, oy + 390, ['目标  让新用户首次打开就找到下一步', '边界  不登录、不追踪、不改真源', '待确认  真实基线、授权范围与最终验收'], { size: 10.5, lh: 18, fill: ink });
  p += pill(ox + 24, oy + 460, 128, 36, '复制 Markdown', { fill: honey, color: ink, size: 11.5 }) + pill(ox + 160, oy + 460, 108, 36, '下载 JSON', { fill: '#f1e6d4', color: ink, size: 11.5 }) + tx(ox + 430, oy + 484, '仍是未签发草案', { size: 10.5, fill: muted, anchor: 'end' });
  p += noteList(1056, ['双栏即时反馈把“写完才知道结果”变成边走边核对。', '逐步锁定的钩子只表达“我看过这块”，不构成签发。', '导出 Markdown / JSON 同源；相同输入得到相同 draftId。'], accent);
  save('concept-a-focus.svg', doc({ title, number: 'A', subtitle, bg: '#1c1713', glow: '#e8b04b', ink: '#f9f1e4', muted: '#c5b5a4', accent: '#edb64b', grid: 'rgba(255,255,255,.04)', panels: p }));
}

/* ---------- B · Wayfinder ---------- */
{
  const bg = '#f4f4ef', ink = '#0c0c0a', muted = '#706e66', accent = '#ffd84d', cobalt = '#2648e8', mint = '#c6ebd5', coral = '#ff7b66', paper = '#fffef8';
  const title = '卡住的时候，先找对路。';
  const subtitle = '新粗野主义路标 · 粗描边、错位投影、钴蓝与明黄；首页直接给地图与卡片，不让海报感盖过操作。';
  let p = panel(48, 'B', '首页 / 先看地图', '巨型路标式标题 + 四站路线图；首屏只保留两个行动按钮与困住类型。', '#111522', ink);
  let ox = 64, oy = 302;
  p += rect(ox, oy, 464, 520, { fill: bg, stroke: ink, rx: 14, sw: 2 });
  p += rect(ox, oy, 464, 42, { fill: paper, stroke: ink, rx: 14, sw: 2 }); p += rect(ox + 12, oy + 8, 28, 28, { fill: accent, stroke: ink, rx: 7, sw: 2 }) + tx(ox + 26, oy + 28, 'ADE', { size: 10, weight: 900, anchor: 'middle', mono: true }) + tx(ox + 50, oy + 28, '路标', { size: 16, weight: 900 });
  ['我的导航', '流程', '指令', '环境', '百科'].forEach((n, i) => { const active = i === 0; if (active) p += pill(ox + 138 + i * 57, oy + 8, 58, 26, n, { fill: accent, stroke: ink, color: ink, size: 10.5 }); else p += tx(ox + 167 + i * 57, oy + 26, n, { size: 10.5, fill: ink, weight: 650, anchor: 'middle' }); });
  p += pill(ox + 432, oy + 11, 22, 22, '?', { fill: '#fff', stroke: ink, color: ink, size: 11 });
  p += rect(ox + 21, oy + 78, 138, 15, { fill: ink, rx: 3 }) + tx(ox + 27, oy + 89.5, '● 先看地图，再迈一步', { size: 9.5, fill: '#ffd84d', weight: 700, mono: true });
  p += tx(ox + 24, oy + 143, '卡住的时候，', { size: 40, weight: 900, fill: ink }) + rect(ox + 22, oy + 156, 188, 42, { fill: accent, stroke: ink, rx: 3, sw: 1 }) + tx(ox + 28, oy + 188, '先找对路。', { size: 40, weight: 900, fill: ink });
  p += lines(ox + 24, oy + 224, ['ADE 把“不知道”拆成清楚的路标：', '先判断在哪一站，再给下一步。'], { size: 10.5, lh: 17, fill: '#3d3b35' });
  p += pill(ox + 24, oy + 258, 122, 34, '从需求发现出发 →', { fill: cobalt, stroke: ink, color: '#fff', size: 11.5 }) + pill(ox + 152, oy + 258, 132, 34, '已有目标，直接写 Goal', { fill: paper, stroke: ink, color: ink, size: 11.5 });
  p += rect(ox + 244, oy + 50, 194, 194, { fill: '#dbe3ff', stroke: ink, rx: 18, sw: 2 });
  p += tx(ox + 260, oy + 78, '这趟路，会经过四站', { size: 12, weight: 850, fill: ink }) + tx(ox + 260, oy + 96, '可点任意一站', { size: 9.5, fill: '#454c70' });
  [['1', '判断现状', cobalt], ['2', '发现需求', accent], ['3', '形成 Goal', coral], ['4', '产品验证', mint]].forEach((s, i) => {
    const sx = ox + 260 + (i % 2) * 84, sy = oy + 106 + Math.floor(i / 2) * 58;
    p += rect(sx, sy, 78, 50, { fill: paper, stroke: ink, rx: 10, sw: 2 }) + circle(sx + 16, sy + 16, 9, { fill: s[2], stroke: ink, sw: 1.5 }) + tx(sx + 16, sy + 19, s[0], { size: 9.5, weight: 800, anchor: 'middle' }) + tx(sx + 30, sy + 19, s[1], { size: 9.5, weight: 850 }) + line(sx + 12, sy + 33, sx + 64, sy + 33, { stroke: ink, sw: 1.5, dash: '2 3' });
  });
  p += pill(ox + 260, oy + 224, 66, 17, '基础模式可用', { fill: paper, stroke: ink, color: ink, size: 7.5 }) + pill(ox + 332, oy + 224, 90, 17, 'AI / GitHub 未连接', { fill: paper, stroke: ink, color: ink, size: 7.5 });
  p += tx(ox + 24, oy + 326, '你现在卡在哪一站？', { size: 19, weight: 900, fill: ink });
  const cols = [['01 方向 / 需求', ['不知道下一步做什么', '需求还说不清']], ['02 取舍 / 方案', ['想验证功能想法', '要生成可执行 Goal']], ['03 验证 / 反馈', ['要设计 UI 原型', 'Agent 做完看不懂']]];
  cols.forEach((c, i) => {
    const x = ox + 24 + i * 140;
    p += rect(x, oy + 342, 130, 164, { fill: paper, stroke: ink, rx: 10, sw: 2 });
    p += rect(x + 10, oy + 353, 24, 14, { fill: [cobalt, accent, coral][i], stroke: ink, rx: 3, sw: 1.2 }); p += tx(x + 40, oy + 364, c[0], { size: 9.5, weight: 800 });
    c[1].forEach((s, j) => { p += rect(x + 9, oy + 378 + j * 60, 112, 50, { fill: '#fff', stroke: ink, rx: 7, sw: 1.5 }); p += tx(x + 17, oy + 398 + j * 60, s, { size: 8.8, weight: 750 }); p += line(x + 17, oy + 410 + j * 60, x + 48, oy + 410 + j * 60, { stroke: [cobalt, '#b89000', '#c14d3d'][i], sw: 2 }); });
  });
  p += noteList(48, ['“路标”是品牌语法：形状、色彩、错位投影都服务于方向感。', '首页给 7 个困住类型 + 2 个主行动；比长报告更易扫读。', '代价：视觉浓度高，因此正文保持高对比大字号，避免喧闹。'], '#b58a00');

  p += panel(552, 'B', '需求发现 / 一页四题', '取消多页来回：四题一屏 + 右侧深色“正在形成”实时卡，选错只重选。', '#111522', ink);
  ox = 568; oy = 302;
  p += rect(ox, oy, 464, 520, { fill: bg, stroke: ink, rx: 14, sw: 2 });
  p += tx(ox + 22, oy + 26, '我的研发导航 / 选择式需求发现', { size: 9.5, fill: cobalt, weight: 750, mono: true }) + tx(ox + 22, oy + 57, '四道题，在一页里看清。', { size: 27, weight: 900, fill: ink }) + tx(ox + 22, oy + 77, '不用一问一答。所有选项放眼前，选一个最接近的。', { size: 10.5, fill: '#4c4a43' });
  p += rect(ox + 22, oy + 92, 300, 34, { fill: accent, stroke: ink, rx: 9, sw: 1.8 }) + tx(ox + 34, oy + 113, '用一句话说你想改变什么？', { size: 10.5, weight: 750 });
  const qs = [['项目从哪里开始？', ['全新项目', '已有项目', '旧系统迁移', '不确定，请推荐']], ['谁最先使用它？', ['个人自用', '内部团队', '外部用户', '还不确定']], ['最想先改善哪件事？', ['把需求说清', '更快交付', '改善界面', '补齐质量证据']], ['这次最不能牺牲什么？', ['尽快验证', '证据与质量', '稳定与兼容', '还不确定']]];
  qs.forEach((q, i) => {
    const y = oy + 134 + i * 82; p += rect(ox + 22, y, 300, 74, { fill: paper, stroke: ink, rx: 9, sw: 1.8 });
    p += tx(ox + 34, y + 19, 'Q' + (i + 1), { size: 9, fill: cobalt, weight: 800, mono: true }) + tx(ox + 54, y + 20, q[0], { size: 12, weight: 850 });
    q[1].forEach((label, j) => { const w = [58, 58, 64, 88][j], xx = ox + 34 + [0, 63, 126, 195][j], active = i < 2 && j === 1; p += pill(xx, y + 37, w, 24, label, { fill: active ? '#e2e6ff' : paper, stroke: active ? cobalt : ink, color: ink, size: 8.8, weight: active ? 750 : 500 }); });
  });
  p += rect(ox + 336, oy + 92, 106, 304, { fill: '#0f1d2a', stroke: ink, rx: 11, sw: 2 });
  p += tx(ox + 348, oy + 116, '正在形成', { size: 11.5, weight: 850, fill: '#fff' }) + circle(ox + 408, oy + 111, 3, { fill: '#ffd84d' }) + tx(ox + 414, oy + 114, 'LIVE', { size: 7.5, fill: accent, mono: true });
  p += lines(ox + 348, oy + 145, ['已回答 2/4，', '继续补全'], { size: 13.5, weight: 800, fill: '#fff', lh: 21 });
  [['从哪里开始', '已有项目'], ['谁最先用', '内部团队'], ['最想改善', '尚未回答'], ['不能牺牲', '尚未回答']].forEach((r, i) => { const y = oy + 204 + i * 33; p += tx(ox + 348, y, r[0], { size: 8.2, fill: '#a8b8c7' }) + tx(ox + 430, y, r[1], { size: 8.2, fill: r[1] === '尚未回答' ? '#ffd84d' : '#fff', weight: 700, anchor: 'end' }); p += line(ox + 348, y + 9, ox + 430, y + 9, { stroke: '#334a5d', sw: 1, dash: '2 3' }); });
  p += rect(ox + 348, oy + 330, 82, 42, { fill: '#20372b', stroke: '#365741', rx: 6 }); p += tx(ox + 356, oy + 348, '待确认：真实项目', { size: 8, fill: '#ffd84d' }) + tx(ox + 356, oy + 361, '事实需另行核验', { size: 8, fill: '#ffd84d' });
  p += pill(ox + 22, oy + 466, 92, 34, '生成需求简报 →', { fill: cobalt, stroke: ink, color: '#fff', size: 11.5 }) + tx(ox + 130, oy + 487, '清空选择 / 稍后再答也可以', { size: 10, fill: muted });
  p += noteList(552, ['一屏四题 + 实时卡：把整页密度变成“结构化的少”。', '“不确定，请推荐”仍是显式选项，后续保留待确认。', '深色卡承担实时反馈；不是 AI 生成，全部由本地规则计算。'], '#b58a00');

  p += panel(1056, 'B', 'Goal / 输入与成品同屏', '左侧编辑、右侧深色草案卡；总览 / Markdown / JSON 同步，结构校验可见。', '#111522', ink);
  ox = 1072; oy = 302;
  p += rect(ox, oy, 464, 520, { fill: bg, stroke: ink, rx: 14, sw: 2 });
  p += tx(ox + 22, oy + 26, '完整研发流程 / GOAL 工作台', { size: 9.5, fill: cobalt, weight: 750, mono: true }); p += lines(ox + 22, oy + 58, ['边改边看，', '草案实时一致。'], { size: 24, lh: 32, weight: 900, fill: ink });
  p += rect(ox + 22, oy + 110, 212, 388, { fill: paper, stroke: ink, rx: 11, sw: 2 });
  p += rect(ox + 32, oy + 122, 20, 20, { fill: cobalt, stroke: ink, rx: 5, sw: 1.4 }) + tx(ox + 42, oy + 137, '1', { size: 10, fill: '#fff', weight: 800, anchor: 'middle', mono: true }) + tx(ox + 60, oy + 137, '目标与基线', { size: 12.5, weight: 850 });
  p += tx(ox + 34, oy + 164, '目标是什么', { size: 9.5, fill: muted }) + rect(ox + 34, oy + 172, 188, 58, { fill: '#fff', stroke: ink, rx: 6, sw: 1.3 }); p += lines(ox + 44, oy + 192, ['让首次使用的开发者', '明确下一步并取得可验证结果'], { size: 10, weight: 650, lh: 17 });
  p += tx(ox + 34, oy + 254, '草案短标题', { size: 9.5, fill: muted }) + rect(ox + 34, oy + 262, 110, 30, { fill: '#fff', stroke: ink, rx: 6, sw: 1.3 }) + tx(ox + 42, oy + 281, '建立可重复的证据', { size: 9.5 });
  p += tx(ox + 156, oy + 254, '基线', { size: 9.5, fill: muted }) + rect(ox + 156, oy + 262, 66, 30, { fill: '#fff', stroke: ink, rx: 6, sw: 1.3 }) + tx(ox + 164, oy + 281, '已有项目 ▾', { size: 9.5 });
  p += tx(ox + 34, oy + 318, '2  范围与约束', { size: 12.5, weight: 850 }) + lines(ox + 34, oy + 342, ['包含什么', '明确不做什么', '不能牺牲的约束'], { size: 9.5, fill: muted, lh: 25 });
  p += pill(ox + 34, oy + 450, 82, 32, '重置为默认', { fill: '#fff', stroke: ink, color: ink, size: 10.5 }) + pill(ox + 122, oy + 450, 82, 32, '草案已同步', { fill: accent, stroke: ink, color: ink, size: 10.5 });
  p += rect(ox + 246, oy + 70, 196, 428, { fill: '#0e1d2a', stroke: ink, rx: 12, sw: 2 });
  p += pill(ox + 258, oy + 84, 62, 18, 'LIVE DRAFT', { fill: '#f1c943', color: ink, size: 7.8, weight: 800, mono: true }) + tx(ox + 332, oy + 96, '✓ 结构校验通过', { size: 8.5, fill: '#90e3b6', mono: true });
  p += lines(ox + 258, oy + 132, ['把需求信号', '装进可验证的 Goal'], { size: 17, weight: 800, fill: '#fff', lh: 23 }); p += tx(ox + 258, oy + 174, 'draft-e3dedeca · schema 0.1.0', { size: 8, fill: '#91a6ba', mono: true });
  p += pill(ox + 258, oy + 186, 48, 20, '草案概览', { fill: '#f8fafc', color: '#0e1d2a', size: 8.5 }) + pill(ox + 310, oy + 186, 50, 20, 'Markdown', { fill: '#20394e', color: '#c9d8e6', size: 8.5 }) + pill(ox + 364, oy + 186, 34, 20, 'JSON', { fill: '#20394e', color: '#c9d8e6', size: 8.5 });
  p += tx(ox + 258, oy + 228, '目标', { size: 8.5, fill: '#ffd84d', weight: 750, spacing: '1' }) + lines(ox + 258, oy + 246, ['让首次使用的开发者明确', '下一步并取得可验证结果'], { size: 10, fill: '#fff', lh: 16 });
  p += tx(ox + 258, oy + 284, '基线 · 使用者 · 约束', { size: 8.5, fill: '#78dff0', weight: 750, spacing: '1' }) + pill(ox + 258, oy + 294, 82, 19, '全新项目（绿地）', { fill: '#183448', color: '#d9f0fa', size: 8 }) + pill(ox + 346, oy + 294, 54, 19, '内部团队', { fill: '#183448', color: '#d9f0fa', size: 8 });
  p += tx(ox + 258, oy + 338, '任务 · 4 项', { size: 8.5, fill: '#ffd84d', weight: 750, spacing: '1' }) + lines(ox + 258, oy + 356, ['T1  确认目标与范围', 'T2  列出关键用户路径', 'T3  建立可重复证据', 'T4  关闭未批准差异'], { size: 9.5, fill: '#e1ebf4', lh: 18 });
  p += rect(ox + 258, oy + 434, 82, 28, { fill: '#ffd84d', rx: 6 }) + tx(ox + 299, oy + 452, '复制 Markdown', { size: 8.8, weight: 750, fill: ink, anchor: 'middle' }) + pill(ox + 346, oy + 434, 68, 28, '复制 JSON', { fill: '#20394e', color: '#d9e6f2', size: 8.8 });
  p += noteList(1056, ['把“填写表单”改写为“边看草案边调整”，反馈即时且可见。', 'JSON 编辑区坚持纯文本：可复制、可核对，不当黑箱聊天。', '视觉标记不越权：结构校验通过 ≠ 用户签发或实际执行。'], '#b58a00');
  save('concept-b-wayfinder.svg', doc({ title, number: 'B', subtitle, bg: '#0f1320', glow: '#2444e8', ink: '#f3f5fb', muted: '#aab4c9', accent: '#ffd84d', grid: 'rgba(255,255,255,.04)', panels: p }));
}

/* ---------- C · Signal ---------- */
{
  const bg = '#0b1118', ink = '#eef4fa', muted = '#9ab0c4', accent = '#c9ff57', cyan = '#78e3f2', coral = '#ff8878', amber = '#ffd166', panelBg = '#121c27', lineColor = '#2a3e52';
  const title = '不要猜下一站，先看信号。';
  const subtitle = '深色信号台 · 键盘优先、状态驱动、每屏只亮一个下一步；用分段控制与三步装订降低操作负担。';
  let p = panel(48, 'C', '首页 / 信号台', '深色低眩光大片留白；右边路线状态板，左边只亮一个当前建议。', '#0c141d', lineColor);
  let ox = 64, oy = 302;
  p += rect(ox, oy, 464, 520, { fill: bg, stroke: lineColor, rx: 14, sw: 1.6 });
  p += rect(ox, oy, 464, 38, { fill: '#0e1721', stroke: lineColor, rx: 14 }); p += rect(ox + 12, oy + 7, 26, 26, { fill: accent, rx: 6 }) + tx(ox + 25, oy + 25, 'ADE', { size: 9.5, weight: 900, anchor: 'middle', mono: true, fill: '#132000' });
  ['我的导航', '完整研发', '指令库', '工具环境', '知识百科'].forEach((n, i) => { if (i === 0) p += pill(ox + 100, oy + 8, 62, 23, n, { fill: '#253322', stroke: '#587337', color: accent, size: 8.5 }); else p += tx(ox + 181 + i * 42, oy + 24, n, { size: 8.5, fill: muted, weight: 600, anchor: 'middle' }); });
  p += pill(ox + 392, oy + 10, 27, 19, '● AI', { fill: '#14202c', stroke: lineColor, color: '#f0a79d', size: 8 }) + pill(ox + 424, oy + 10, 30, 19, '● GH', { fill: '#14202c', stroke: lineColor, color: '#f0a79d', size: 8 });
  p += tx(ox + 24, oy + 78, '— 研发信号台 · 本地基础模式在线', { size: 9.5, fill: accent, weight: 700, mono: true }) + tx(ox + 24, oy + 120, '不要猜下一站，', { size: 29, weight: 800, fill: ink }) + tx(ox + 24, oy + 156, '先看信号。', { size: 29, weight: 800, fill: accent });
  p += lines(ox + 24, oy + 184, ['ADE 把研发噪声压成四个信号：', '事实、方向、边界、证据。'], { size: 10.5, lh: 18, fill: muted });
  p += pill(ox + 24, oy + 218, 200, 34, '先做只读项目诊断 →', { fill: accent, color: '#132000', size: 11 }) + pill(ox + 24, oy + 258, 200, 30, '已有目标，直接写 Goal', { fill: panelBg, stroke: lineColor, color: ink, size: 10.5 });
  p += rect(ox + 250, oy + 54, 194, 210, { fill: '#111d29', stroke: '#35506a', rx: 14 });
  p += tx(ox + 266, oy + 80, '当前研发链路', { size: 11.5, weight: 750, fill: ink }) + tx(ox + 428, oy + 80, 'LOCAL / DETERMINISTIC', { size: 6.5, fill: muted, anchor: 'end', mono: true });
  [['01', '判断现状', '先只读核对事实', '就绪 →', accent], ['02', '发现需求', '四条信号收束方向', '核心', cyan], ['03', '形成 Goal', '边改边看，结构校验', '核心', cyan], ['04', '产品验证', '设计审定后才能实施', '待审定', muted]].forEach((r, i) => {
    const y = oy + 92 + i * 41; p += line(ox + 262, y, ox + 434, y, { stroke: lineColor, sw: 1 }); if (i === 0) p += rect(ox + 264, y + 9, 22, 22, { fill: accent, rx: 6 }); else p += rect(ox + 264, y + 9, 22, 22, { fill: '#0c141d', stroke: lineColor, rx: 6 }); p += tx(ox + 275, y + 24, r[0], { size: 8, fill: i === 0 ? '#132000' : muted, weight: 700, anchor: 'middle', mono: true }); p += tx(ox + 296, y + 22, r[1], { size: 10.5, fill: ink, weight: 700 }) + tx(ox + 296, y + 35, r[2], { size: 8, fill: muted }) + tx(ox + 434, y + 27, r[3], { size: 8, fill: r[4], anchor: 'end', mono: true });
  });
  p += rect(ox + 24, oy + 294, 208, 150, { fill: '#14231c', stroke: '#45662f', rx: 12 });
  p += tx(ox + 38, oy + 320, '▶ 建议现在做这一件', { size: 9.5, fill: accent, mono: true, weight: 650 }) + lines(ox + 38, oy + 348, ['先拿到事实，', '再决定要不要开发。'], { size: 18, weight: 750, fill: ink, lh: 25 }) + tx(ox + 38, oy + 388, '先对齐项目现状与真实目标。', { size: 9.5, fill: muted }) + pill(ox + 38, oy + 402, 92, 28, '做项目诊断 →', { fill: accent, color: '#132000', size: 10.5 });
  p += rect(ox + 250, oy + 278, 194, 112, { fill: '#101a24', stroke: lineColor, rx: 12 }) + tx(ox + 266, oy + 300, '我的研发导航', { size: 11, weight: 750, fill: ink, mono: true }) + tx(ox + 426, oy + 300, '3 个入口', { size: 8, fill: muted, anchor: 'end', mono: true });
  ['→  诊断现状', '→  收束需求', '→  验收设计'].forEach((s, i) => { p += tx(ox + 266, oy + 326 + i * 21, s, { size: 9.5, fill: '#cfdeeb' }); });
  p += pill(ox + 24, oy + 464, 120, 30, 'SIG 01 · DIAGNOSE', { fill: '#152332', stroke: lineColor, color: cyan, size: 8.5, mono: true }) + pill(ox + 150, oy + 464, 104, 30, 'SIG 02 · NEEDS', { fill: '#152332', stroke: lineColor, color: cyan, size: 8.5, mono: true }) + pill(ox + 260, oy + 464, 112, 30, 'SIG 03 · GOAL', { fill: '#152332', stroke: lineColor, color: cyan, size: 8.5, mono: true });
  p += noteList(48, ['深色适合长时间研发工具；高饱和荧光只用于当前焦点与主行动。', '状态板用“就绪 / 待审定 / 未连接”讲清事实与推断，不做假进度条。', '代价：深色场景需更严格检查对比度与打印/分享可读性。'], accent);

  p += panel(552, 'C', '需求发现 / 研判驾驶舱', '一键预填不是 AI：只填入可改选项；右侧研判卡实时拆出待确认。', '#0c141d', lineColor);
  ox = 568; oy = 302;
  p += rect(ox, oy, 464, 520, { fill: bg, stroke: lineColor, rx: 14, sw: 1.6 });
  p += tx(ox + 22, oy + 30, 'MY RESEARCH NAV / NEEDS', { size: 8.5, fill: cyan, mono: true, weight: 650 }) + tx(ox + 22, oy + 64, '把想法压成四条信号。', { size: 26, weight: 800, fill: ink });
  p += tx(ox + 22, oy + 86, '不用写长需求。先选最接近的，或让系统推荐但待确认。', { size: 10.5, fill: muted });
  p += rect(ox + 366, oy + 22, 76, 58, { fill: panelBg, stroke: lineColor, rx: 10 }) + tx(ox + 378, oy + 46, '4/4', { size: 17, fill: accent, weight: 800, mono: true }) + tx(ox + 378, oy + 62, '信号已选', { size: 8.5, fill: muted });
  p += rect(ox + 22, oy + 98, 310, 34, { fill: 'rgba(120,227,242,.06)', stroke: 'rgba(120,227,242,.25)', rx: 8 }) + tx(ox + 32, oy + 119, '没想好？一键预填  刚有想法   已有项目增量   先诊断', { size: 9.3, fill: cyan, weight: 650 });
  p += rect(ox + 22, oy + 142, 310, 46, { fill: panelBg, stroke: '#38536d', rx: 9 }) + tx(ox + 32, oy + 160, '用一句话说你想改变什么（可选）', { size: 9.5, weight: 650, fill: ink }) + rect(ox + 32, oy + 167, 290, 15, { fill: '#0c141d', stroke: lineColor, rx: 4 }) + tx(ox + 40, oy + 179, '让外部用户第一次打开就知道该点哪里', { size: 8.8, fill: '#8ea2b6' });
  const sigs = [['S01', '项目从哪里开始？', ['全新项目', '已有项目', '旧系统迁移', '不确定，请推荐'], 1], ['S02', '谁最先使用它？', ['个人自用', '内部团队', '外部用户', '还不确定'], 1], ['S03', '最想先改善哪一件事？', ['把需求说清', '更快交付', '改善界面', '补齐质量证据'], 2], ['S04', '这次最不能牺牲什么？', ['尽快验证', '证据与质量', '稳定与兼容', '还不确定'], 1]];
  sigs.forEach((s, i) => {
    const y = oy + 200 + i * 70; p += rect(ox + 22, y, 310, 62, { fill: panelBg, stroke: '#2a3e52', rx: 9 }); p += tx(ox + 34, y + 20, s[0], { size: 8.2, fill: cyan, mono: true, weight: 650 }) + tx(ox + 60, y + 21, s[1], { size: 12, weight: 750, fill: ink });
    s[2].forEach((lab, j) => { const w = [58, 58, 68, 88][j], x = ox + 34 + [0, 63, 126, 199][j]; p += pill(x, y + 32, w, 22, lab, { fill: j === s[3] ? accent : '#0c141d', stroke: j === s[3] ? accent : '#38536d', color: j === s[3] ? '#132000' : ink, size: 8, weight: j === s[3] ? 750 : 500 }); });
  });
  p += rect(ox + 342, oy + 142, 100, 354, { fill: '#10251e', stroke: 'rgba(201,255,87,.35)', rx: 11 });
  p += tx(ox + 354, oy + 166, '研判卡 · 实时', { size: 9.5, fill: accent, mono: true, weight: 650 }) + lines(ox + 354, oy + 196, ['先出草案，', '仍需你核对'], { size: 13.5, weight: 750, fill: ink, lh: 21 });
  p += lines(ox + 354, oy + 232, ['只认你点过的，', '未答不冒充事实。', '不确定项单列。'], { size: 8.4, lh: 15, fill: muted });
  [['从哪里开始', '已有项目'], ['谁最先用', '内部团队'], ['最想改善', '改善界面'], ['不能牺牲', '证据与质量']].forEach((r, i) => { const y = oy + 286 + i * 26; p += tx(ox + 354, y, r[0], { size: 8.2, fill: muted }) + tx(ox + 430, y, r[1], { size: 8.2, fill: ink, weight: 700, anchor: 'end' }) + line(ox + 354, y + 8, ox + 430, y + 8, { stroke: lineColor, sw: 1 }); });
  p += rect(ox + 354, oy + 398, 76, 34, { fill: '#2c2c16', stroke: '#635f25', rx: 6 }) + tx(ox + 362, oy + 413, '待确认 1 项：', { size: 7.8, fill: amber }) + tx(ox + 362, oy + 425, '原始目标未填写', { size: 7.8, fill: amber });
  p += tx(ox + 354, oy + 456, '建议下一步：', { size: 8.8, fill: muted }) + tx(ox + 354, oy + 472, '先做只读诊断', { size: 9.8, fill: accent, weight: 750 }) + tx(ox + 354, oy + 488, '不外发，也不签发', { size: 7.8, fill: muted });
  p += pill(ox + 22, oy + 480, 94, 30, '生成需求简报 →', { fill: accent, color: '#132000', size: 10.5 }) + tx(ox + 126, oy + 500, '清空选择', { size: 9.5, fill: muted });
  p += noteList(552, ['先给“预填”再让用户改：减少从零开始，但仍保留每一题的否决权。', '分段按钮以选中态表达单选，可键盘聚焦；一屏结构和进度可见。', '研判卡把“已确认 / 待确认 / 建议”分开，绝不把模拟当事实。'], accent);

  p += panel(1056, 'C', 'Goal / 三步装订台', '左侧步骤轨只显示当前编辑区；右侧 MANIFEST 始终可见并同步。', '#0c141d', lineColor);
  ox = 1072; oy = 302;
  p += rect(ox, oy, 464, 520, { fill: bg, stroke: lineColor, rx: 14, sw: 1.6 });
  p += tx(ox + 22, oy + 26, 'FULL WORKFLOW / GOAL · SIGNAL MODE', { size: 8.2, fill: cyan, mono: true }) + lines(ox + 22, oy + 58, ['三步装订，', '右边就是成品草案。'], { size: 24, lh: 30, weight: 800, fill: ink });
  p += rect(ox + 20, oy + 104, 74, 128, { fill: '#101a24', stroke: lineColor, rx: 8 }); p += tx(ox + 30, oy + 122, '装配顺序', { size: 7.5, fill: muted, mono: true });
  [['1', '目标', true], ['2', '边界', false], ['3', '验收', false]].forEach((r, i) => { const y = oy + 132 + i * 31; if (r[2]) p += rect(ox + 26, y, 62, 27, { fill: 'rgba(201,255,87,.08)', stroke: accent, rx: 6 }); else p += rect(ox + 26, y, 62, 27, { fill: '#0c141d', stroke: lineColor, rx: 6 }); p += rect(ox + 31, y + 5, 17, 17, { fill: r[2] ? accent : '#101a24', stroke: r[2] ? accent : lineColor, rx: 4 }) + tx(ox + 39.5, y + 17, r[0], { size: 7.8, fill: r[2] ? '#132000' : muted, weight: 800, anchor: 'middle', mono: true }) + tx(ox + 54, y + 17, r[1], { size: 9.5, fill: ink, weight: 700 }); });
  p += tx(ox + 30, oy + 250, '0/3', { size: 15, fill: ink, weight: 800, mono: true }) + lines(ox + 30, oy + 264, ['人工核对', '不等于签发'], { size: 7.3, lh: 11, fill: muted });
  p += rect(ox + 100, oy + 104, 156, 364, { fill: panelBg, stroke: lineColor, rx: 10 }); p += tx(ox + 112, oy + 128, '01 / 目标与基线', { size: 12, weight: 750, fill: ink }) + tx(ox + 112, oy + 146, '目标是可验收的结果，不是愿望。', { size: 8.5, fill: muted });
  p += tx(ox + 112, oy + 170, '目标是什么', { size: 9, fill: ink, weight: 650 }) + rect(ox + 112, oy + 178, 132, 62, { fill: '#0c141d', stroke: '#3c5670', rx: 6 }); p += lines(ox + 120, oy + 200, ['让首次使用的开发者', '明确下一步并取得', '可验证结果'], { size: 9.5, lh: 16, fill: ink });
  p += tx(ox + 112, oy + 262, '草案短标题', { size: 8.8, fill: muted }) + rect(ox + 112, oy + 270, 132, 28, { fill: '#0c141d', stroke: '#3c5670', rx: 6 }) + tx(ox + 120, oy + 288, '建立可重复的质量证据', { size: 8.8, fill: ink });
  p += tx(ox + 112, oy + 320, '项目基线', { size: 8.8, fill: muted }) + rect(ox + 112, oy + 328, 132, 28, { fill: '#0c141d', stroke: '#3c5670', rx: 6 }) + tx(ox + 120, oy + 346, '已有项目（棕地）  ▾', { size: 8.8, fill: ink });
  p += rect(ox + 112, oy + 372, 132, 30, { fill: '#0c141d', stroke: lineColor, rx: 6 }) + circle(ox + 122, oy + 387, 5, { fill: '#0c141d', stroke: '#7890a8' }) + tx(ox + 132, oy + 390, '我已核对这部分草案', { size: 8.5, fill: muted });
  p += pill(ox + 112, oy + 420, 56, 26, '← 上一步', { fill: '#1c2d3e', stroke: lineColor, color: ink, size: 8.2 }) + pill(ox + 174, oy + 420, 70, 26, '下一步 →', { fill: accent, color: '#132000', size: 8.5 });
  p += rect(ox + 270, oy + 64, 174, 428, { fill: '#0c141d', stroke: '#38536d', rx: 11 });
  p += tx(ox + 282, oy + 88, 'MANIFEST', { size: 9.3, fill: ink, weight: 750, mono: true }) + pill(ox + 370, oy + 74, 64, 19, '✓ 结构有效', { fill: 'rgba(201,255,87,.08)', stroke: '#5a7c30', color: accent, size: 7.6 });
  p += tx(ox + 282, oy + 120, '建立可重复的质量与回归证据', { size: 11.5, fill: ink, weight: 750 }) + tx(ox + 282, oy + 136, 'draft-2a123b92 · status draft', { size: 7.8, fill: muted, mono: true });
  p += pill(ox + 282, oy + 148, 62, 18, '已有项目（棕地）', { fill: 'rgba(120,227,242,.08)', stroke: '#3b6a78', color: cyan, size: 7.5 }) + pill(ox + 350, oy + 148, 43, 18, '内部团队', { fill: 'rgba(120,227,242,.08)', stroke: '#3b6a78', color: cyan, size: 7.5 });
  [['目标', ['让首次使用的开发者明确下一步', '并取得可验证结果']], ['范围 · 包含', ['列出关键用户路径与失败路径', '建立可重复的验证证据']], ['非目标', ['不部署到生产、不删除历史', '不扩大授权范围']], ['验收标准 · 2 项', ['A1 关键路径与失败路径可验证', 'A2 未运行项标记 NOT_RUN']]].forEach((b, i) => {
    const y = oy + 190 + i * 55; p += line(ox + 282, y, ox + 432, y, { stroke: lineColor, sw: 1 }); p += tx(ox + 282, y + 14, b[0], { size: 7.8, fill: cyan, mono: true, weight: 650, spacing: '0.6' }) + lines(ox + 282, y + 28, b[1], { size: 8.9, lh: 14, fill: '#d7e3ee' });
  });
  p += line(ox + 270, oy + 436, ox + 444, oy + 436, { stroke: lineColor, sw: 1 }); p += pill(ox + 282, oy + 448, 74, 27, '复制 MD', { fill: accent, color: '#132000', size: 8.8 }) + pill(ox + 362, oy + 448, 70, 27, '复制 JSON', { fill: accent, color: '#132000', size: 8.8 });
  p += noteList(1056, ['把 Goal 的 7 个字段分三步入场，但右侧成品始终可见，减少“切页焦虑”。', '键盘 ⌥←/→ 可在步骤间切换；状态标签明确草稿、校验、人工核对边界。', '人工核对只保存在本机并单独计数，不自动签发，也不写回需求事实。'], accent);
  save('concept-c-signal.svg', doc({ title, number: 'C', subtitle, bg: '#0a1017', glow: '#78e3f2', ink: '#eef4fa', muted: '#9ab0c4', accent: '#c9ff57', grid: 'rgba(120,227,242,.04)', panels: p }));
}
