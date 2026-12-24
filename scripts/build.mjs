import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function loadSources(rootDir = DEFAULT_ROOT) {
  const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(rootDir, rel), 'utf8'));
  return {
    meta: readJson('content/meta.json'),
    chapters: readJson('content/chapters.json'),
    solutions: readJson('content/solutions.json'),
    glossary: readJson('content/glossary.json')
  };
}

export function generatePromptsMd({ meta, solutions }) {
  const lines = [
    `# ADE 四宿主通用 ${solutions.length} 大「问题 → 快速解法」指令库（v${meta.version}）`,
    '',
    `> **单一真源生成物**：本文件由 \`content/solutions.json\` 自动生成（核验日期：${meta.lastReviewed}），请勿手工单独修改。`,
    `> **零占位符原则**：全部指令无需改写即可直接粘贴发给 ZCode / mCode / DeepSeek Harness / pi；缺失信息由 Agent 先追问 1～3 句。`,
    ''
  ];

  let lastGroup = '';
  for (const s of solutions) {
    if (s.groupLabel !== lastGroup) {
      lastGroup = s.groupLabel;
      lines.push('---', '', `## ${lastGroup}`, '');
    }
    const tierTag = s.tier === 'advanced' ? '（进阶）' : '';
    lines.push(`### [${s.id}] ${s.title}${tierTag} · ${s.testedStatus}`);
    lines.push(`- **你现在看到什么**：${s.symptom}`);
    lines.push('- **粘贴这句（0 改写）**：');
    lines.push('```text');
    lines.push(s.prompt);
    lines.push('```');
    lines.push(`- **做完你会拿到什么**：${s.deliverable}`);
    lines.push(`- **不行 / 另一种情况**：${s.fallback}`, '');
  }
  return lines.join('\n');
}

export function generateGlossaryMd({ meta, glossary, solutions }) {
  const solMap = new Map(solutions.map((s) => [s.id, s]));
  const lines = [
    `# AI 协同开发 & 软件工艺术语速查表（${glossary.length} 词 · v${meta.version}）`,
    '',
    `> **单一真源生成物**：本文件由 \`content/glossary.json\` 自动生成（核验日期：${meta.lastReviewed}），请勿手工单独修改。`,
    '',
    '| 分类 | 术语 | 大白话解释 | 对 Agent 说 | 关联解法 |',
    '| :--- | :--- | :--- | :--- | :--- |'
  ];
  for (const g of glossary) {
    const links = g.relatedSolutions
      .map((sid) => {
        const s = solMap.get(sid);
        return s ? `\`${sid}\` ${s.title}` : sid;
      })
      .join('；');
    lines.push(`| ${g.cat} | **${g.name}** | ${g.plain} | 「${g.say}」 | ${links} |`);
  }
  lines.push('');
  return lines.join('\n');
}

export function generateHandbookMd({ meta, chapters = [], solutions, glossary }) {
  const solMap = new Map(solutions.map((s) => [s.id, s]));
  const lines = [
    `# ${meta.title}（v${meta.version}）`,
    '',
    `> **定位**：${meta.subtitle}`,
    `> **使用模式**：${meta.primaryUser}`,
    `> **核验日期**：${meta.lastReviewed} · **许可**：代码与模板 MIT，文字内容 CC BY 4.0（见 \`LICENSE\` 与 \`ATTRIBUTIONS.md\`）`,
    '',
    '## 零、26 章完整百科全书（Diátaxis 四象限 × 绿地/棕地双路线）',
    ''
  ];

  for (const ch of chapters) {
    const ptLabel = ch.projectType === 'greenfield' ? '绿地路线' : ch.projectType === 'brownfield' ? '棕地路线' : '绿地/棕地通用';
    lines.push(`### [第 ${ch.topicNum} 章] ${ch.title}`);
    lines.push(`> 象限：**${ch.quadrantLabel}** · 路线：**${ptLabel}** · 阶段：**${ch.phaseLabel}** · 核验：**${ch.reviewedAt}** · 状态：**${ch.testedStatus}**`);
    lines.push('');
    lines.push(`- **是什么**：${ch.what}`);
    lines.push(`- **为什么需要**：${ch.why}`);
    lines.push(`- **适用情况**：${ch.whenToUse}`);
    lines.push(`- **不适用情况**：${ch.whenNotToUse}`);
    lines.push(`- **工具选择**：${ch.toolChoice}`);
    lines.push(`- **官方来源**：${ch.officialSources.join(' , ')}`);
    lines.push('- **实际操作步骤**：');
    ch.steps.forEach((st, i) => lines.push(`  ${i + 1}. ${st}`));
    lines.push('- **可复制命令与指令**：');
    lines.push('```bash');
    lines.push(ch.commands);
    lines.push('```');
    lines.push(`- **预期结果**：${ch.expectedResult}`);
    lines.push(`- **验证方法**：${ch.verification}`);
    lines.push(`- **常见错误**：${ch.commonErrors.join('；')}`);
    lines.push(`- **替代方案**：${ch.alternatives}`, '');
  }

  lines.push('---', '', '## 一、6 大场景一键路由包（按遇到的事按顺序复制）', '');

  for (const sc of meta.scenarios) {
    lines.push(`### ${sc.title}`);
    lines.push(`- **适用情况**：${sc.when}`);
    lines.push(
      `- **推荐顺序**：${sc.solutionIds
        .map((id) => {
          const s = solMap.get(id);
          return s ? `\`${id}\` ${s.title}` : id;
        })
        .join(' → ')}`
    );
    lines.push('');
  }

  lines.push('---', '', '## 二、四宿主差异统一对照表（通用指令不写宿主名）', '');
  lines.push('| 宿主 | 规则文件 | Skills 路径 | Hooks / Extensions | MCP 配置 | 常用命令/特性 | 实测状态 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const h of meta.hosts) {
    lines.push(
      `| **${h.name}** | ${h.rulesFile} | ${h.skillsPath} | ${h.hooksOrExt} | ${h.mcpConfig} | ${h.slashCmds} | **${h.testedStatus}** |`
    );
  }
  lines.push('');

  const groups = [
    { key: 'dev', title: '三、日常开发高频解法（主入口）' },
    { key: 'agent', title: '四、Agent 自身出问题解法（主入口）' },
    { key: 'setup', title: '五、上手与四宿主配置解法' },
    { key: 'ops', title: '六、质量交付与进阶包' }
  ];

  for (const grp of groups) {
    lines.push('---', '', `## ${grp.title}`, '');
    for (const s of solutions.filter((x) => x.group === grp.key)) {
      const tierTag = s.tier === 'advanced' ? '（进阶）' : '';
      lines.push(`### [${s.id}] ${s.title}${tierTag}（${s.testedStatus}）`);
      lines.push(`- **你现在看到什么**：${s.symptom}`);
      lines.push('- **粘贴这句（0 改写）**：');
      lines.push('```text');
      lines.push(s.prompt);
      lines.push('```');
      lines.push(`- **做完你会拿到什么**：${s.deliverable}`);
      lines.push(`- **不行 / 另一种情况**：${s.fallback}`, '');
    }
  }

  lines.push('---', '', `## 七、术语词典（与解法双向关联 · ${glossary.length} 词）`, '');
  lines.push('| 分类 | 术语 | 大白话解释 | 对 Agent 说 | 关联解法 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- |');
  for (const g of glossary) {
    const rel = g.relatedSolutions.map((id) => `\`${id}\``).join(', ');
    lines.push(`| ${g.cat} | **${g.name}** | ${g.plain} | 「${g.say}」 | ${rel} |`);
  }

  lines.push('', '---', '', '## 八、当前验证状态与模板包', '');
  lines.push('| 交付物 / 章节 | 状态 | 说明 |');
  lines.push('| :--- | :--- | :--- |');
  for (const v of meta.verificationStatus) {
    lines.push(`| ${v.target} | **${v.status}** | ${v.note} |`);
  }
  lines.push('', '完整模板包位于 `templates/`（含 `spec.md`、`todo.md`、`handoff.md`、`pull_request_template.md`、四套 `AGENTS*.md`、`pi-safety-hook.ts`、`mcp-readonly-example.json` 与各类 CI/CD 模板）。', '');
  return lines.join('\n');
}

export function generateIndexHtml({ meta, chapters = [], solutions, glossary }) {
  const solMap = new Map(solutions.map((s) => [s.id, s]));
  const termMap = new Map(glossary.map((g) => [g.id, g]));

  const chaptersHtml = chapters
    .map((ch) => {
      const ptLabel = ch.projectType === 'greenfield' ? '绿地项目' : ch.projectType === 'brownfield' ? '棕地项目' : '绿地/棕地通用';
      const stepsHtml = ch.steps.map((st) => `<li>${escHtml(st)}</li>`).join('');
      const errsHtml = ch.commonErrors.map((er) => `<li>${escHtml(er)}</li>`).join('');
      const srcHtml = ch.officialSources.map((u) => `<code>${escHtml(u)}</code>`).join(' · ');
      return `<article class="sol-card chapter-card" id="ch-${escHtml(ch.id)}" data-quadrant="${escHtml(ch.quadrant)}" data-ptype="${escHtml(ch.projectType)}" data-phase="${escHtml(ch.phase)}">
        <div class="sol-head">
          <div class="sol-title-wrap">
            <span class="sol-id">第 ${ch.topicNum} 章</span>
            <h3>${escHtml(ch.title)}</h3>
            <span class="tier-badge">${escHtml(ch.quadrantLabel)}</span>
            <span class="tier-badge">${escHtml(ptLabel)}</span>
            <span class="tier-badge">${escHtml(ch.phaseLabel)}</span>
            <span class="status-badge pending">${escHtml(ch.testedStatus)} · ${escHtml(ch.reviewedAt)}</span>
          </div>
          <button type="button" class="pill-btn primary copy-sol-btn">复制命令</button>
        </div>
        <div class="ch-body">
          <p><strong>是什么：</strong>${escHtml(ch.what)}　<strong>为什么需要：</strong>${escHtml(ch.why)}</p>
          <p><strong>适用：</strong>${escHtml(ch.whenToUse)}　<strong>不适用：</strong>${escHtml(ch.whenNotToUse)}</p>
          <p><strong>工具选择：</strong>${escHtml(ch.toolChoice)}　<strong>官方来源：</strong>${srcHtml}</p>
          <div class="ch-cols">
            <div>
              <strong>实际操作步骤：</strong>
              <ol>${stepsHtml}</ol>
            </div>
            <div>
              <strong>常见错误：</strong>
              <ul>${errsHtml}</ul>
            </div>
          </div>
          <pre><code>${escHtml(ch.commands)}</code></pre>
          <p class="ch-meta-row"><strong>预期结果：</strong>${escHtml(ch.expectedResult)} ｜ <strong>验证方法：</strong>${escHtml(ch.verification)} ｜ <strong>替代方案：</strong>${escHtml(ch.alternatives)}</p>
        </div>
      </article>`;
    })
    .join('\n');

  const scenariosHtml = meta.scenarios
    .map((sc) => {
      const bundleText = sc.solutionIds
        .map((id, idx) => {
          const s = solMap.get(id);
          return s ? `### 步骤 ${idx + 1}：${s.title}（${s.id}）\n${s.prompt}` : '';
        })
        .filter(Boolean)
        .join('\n\n---\n\n');
      const pills = sc.solutionIds
        .map((id) => {
          const s = solMap.get(id);
          return s ? `<a class="step-link" href="#sol-${escHtml(id)}">${escHtml(id)} ${escHtml(s.title)}</a>` : '';
        })
        .join('');
      return `<article class="scenario-card" id="${escHtml(sc.id)}">
        <div class="scenario-head">
          <h3>${escHtml(sc.title)}</h3>
          <button type="button" class="pill-btn primary copy-bundle-btn" data-bundle="${escHtml(bundleText)}">一键复制整套</button>
        </div>
        <p class="scenario-when">${escHtml(sc.when)}</p>
        <div class="scenario-steps">${pills}</div>
      </article>`;
    })
    .join('\n');

  const hostsRowsHtml = meta.hosts
    .map(
      (h) => `<tr id="host-${escHtml(h.id)}">
        <td><strong>${escHtml(h.name)}</strong><div class="host-ref">${escHtml(h.officialRef)}</div></td>
        <td><code>${escHtml(h.rulesFile)}</code></td>
        <td>${escHtml(h.skillsPath)}</td>
        <td>${escHtml(h.hooksOrExt)}</td>
        <td>${escHtml(h.mcpConfig)}</td>
        <td>${escHtml(h.slashCmds)}<div class="host-pit"><strong>常见坑：</strong>${escHtml(h.pitfalls)}</div></td>
        <td><span class="status-badge pending">${escHtml(h.testedStatus)}</span></td>
      </tr>`
    )
    .join('\n');

  function renderSolutionGroup(groupKey, secId, secNum, secTitle, secDesc, isAdvanced = false) {
    const list = solutions.filter((s) => s.group === groupKey);
    const cardsHtml = list
      .map((s) => {
        const tierBadge = s.tier === 'advanced' ? '<span class="tier-badge adv">进阶</span>' : '';
        const termPills = (s.relatedTerms || [])
          .map((tid) => {
            const t = termMap.get(tid);
            return t ? `<a class="term-chip" href="#term-${t.id}">${escHtml(t.name)}</a>` : '';
          })
          .join('');
        return `<article class="sol-card" id="sol-${escHtml(s.id)}" data-group="${escHtml(s.group)}" data-tier="${escHtml(s.tier)}">
          <div class="sol-head">
            <div class="sol-title-wrap">
              <span class="sol-id">${escHtml(s.id)}</span>
              <h3>${escHtml(s.title)}</h3>
              ${tierBadge}
              <span class="status-badge pending">${escHtml(s.testedStatus)}</span>
            </div>
            <button type="button" class="pill-btn primary copy-sol-btn">复制这句（0 改写）</button>
          </div>
          <div class="sol-grid">
            <div class="sol-block symptom">
              <div class="sol-label">1. 你现在看到什么</div>
              <p>${escHtml(s.symptom)}</p>
            </div>
            <div class="sol-block prompt-box">
              <div class="sol-label">2. 粘贴这句（缺的信息 Agent 会先追问 1～3 句）</div>
              <pre><code>${escHtml(s.prompt)}</code></pre>
            </div>
            <div class="sol-block deliverable">
              <div class="sol-label">3. 做完你会拿到什么</div>
              <p>${escHtml(s.deliverable)}</p>
            </div>
            <div class="sol-block fallback">
              <div class="sol-label">4. 不行 / 另一种情况</div>
              <p>${escHtml(s.fallback)}</p>
            </div>
          </div>
          ${termPills ? `<div class="sol-terms"><span>关联术语：</span>${termPills}</div>` : ''}
        </article>`;
      })
      .join('\n');

    return `<section id="${escHtml(secId)}" data-section>
      <div class="sec-head">
        <span class="sec-num">${escHtml(secNum)}</span>
        <h2>${escHtml(secTitle)}</h2>
        ${isAdvanced ? '<span class="tier-badge adv">含进阶包</span>' : '<span class="tier-badge">主入口</span>'}
        <span class="count-badge">${list.length} 条</span>
      </div>
      <p class="sec-summary">${escHtml(secDesc)}</p>
      ${cardsHtml}
    </section>`;
  }

  const devSection = renderSolutionGroup('dev', 'sec-dev', '01', '日常开发高频解法', '覆盖接盘读代码、定位根因、补测试、立项 Spec、TDD 加功能、改 UI、无测试重构、升依赖、看日志与联调。');
  const agentSection = renderSolutionGroup('agent', 'sec-agent', '02', 'Agent 自身出问题解法', '覆盖上下文腐烂串味、跑偏死循环、测试假通过、幻觉依赖、误删恢复、规则膨胀、跨会话交接与清理冗余。');
  const setupSection = renderSolutionGroup('setup', 'sec-setup', '03', '上手与四宿主配置解法', '装好 1 个本地 Agent 后，直接复制指令让它诊断配齐本机环境、GitHub 规范、Hooks/MCP 与隔离测试环境。');
  const opsSection = renderSolutionGroup('ops', 'sec-ops', '04', '质量交付与进阶包', '包含核心对抗审查、乱序/类人测试与线上救火，以及多 Agent Worktree、并行 CI/CD、A/B 灰度与基准性能进阶包。', true);

  const glossaryHtml = glossary
    .map((g) => {
      const solLinks = g.relatedSolutions
        .map((sid) => {
          const s = solMap.get(sid);
          return s ? `<a class="sol-chip" href="#sol-${escHtml(sid)}">${escHtml(sid)} ${escHtml(s.title)}</a>` : '';
        })
        .join('');
      return `<article class="term-item" id="term-${g.id}" data-gcat="${escHtml(g.cat)}">
        <div class="term-item-top">
          <h3 class="term-item-name">${escHtml(g.name)}</h3>
          <span class="term-cat">${escHtml(g.cat)}</span>
        </div>
        <p class="term-plain">${escHtml(g.plain)}</p>
        <div class="term-say">
          <span>对 Agent 说：「${escHtml(g.say)}」</span>
          <button type="button" class="pill-btn copy-say-btn" data-say="${escHtml(g.say)}">复制</button>
        </div>
        ${solLinks ? `<div class="term-links"><span>对应解法：</span>${solLinks}</div>` : ''}
      </article>`;
    })
    .join('\n');

  const verifyRowsHtml = meta.verificationStatus
    .map((v) => `<tr><td>${escHtml(v.target)}</td><td><strong>${escHtml(v.status)}</strong></td><td>${escHtml(v.note)}</td></tr>`)
    .join('\n');

  const searchIndexData = [
    ...chapters.map((ch) => ({
      type: `百科 第${ch.topicNum}章 · ${ch.quadrantLabel}`,
      title: ch.title,
      sub: ch.what,
      targetId: `ch-${ch.id}`,
      copyValue: ch.commands,
      search: `${ch.id} 第${ch.topicNum}章 ${ch.title} ${ch.quadrantLabel} ${ch.phaseLabel} ${ch.what} ${ch.toolChoice} ${ch.commands}`.toLowerCase()
    })),
    ...meta.scenarios.map((sc) => ({
      type: '场景包',
      title: sc.title,
      sub: sc.when,
      targetId: sc.id,
      copyValue: '',
      search: `${sc.title} ${sc.when} ${sc.solutionIds.join(' ')}`.toLowerCase()
    })),
    ...solutions.map((s) => ({
      type: `解法 ${s.id} · ${s.groupLabel}`,
      title: s.title,
      sub: s.symptom,
      targetId: `sol-${s.id}`,
      copyValue: s.prompt,
      search: `${s.id} ${s.title} ${s.symptom} ${s.tags.join(' ')} ${s.prompt}`.toLowerCase()
    })),
    ...meta.hosts.map((h) => ({
      type: '宿主对照',
      title: h.name,
      sub: `${h.rulesFile} · ${h.skillsPath}`,
      targetId: `host-${h.id}`,
      copyValue: '',
      search: `${h.name} ${h.rulesFile} ${h.skillsPath} ${h.hooksOrExt} ${h.mcpConfig} ${h.slashCmds}`.toLowerCase()
    })),
    ...glossary.map((g) => ({
      type: `术语 · ${g.cat}`,
      title: g.name,
      sub: g.plain,
      targetId: `term-${g.id}`,
      copyValue: g.say,
      search: `${g.name} ${g.cat} ${g.plain} ${g.say}`.toLowerCase()
    }))
  ];

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(meta.title)} · v${escHtml(meta.version)}</title>
  <meta name="description" content="${escHtml(meta.subtitle)}" />
  <style>
    :root {
      --bg: #fafafa;
      --surface: #ffffff;
      --surface-subtle: #f4f4f6;
      --surface-hover: #eceef2;
      --border: #e4e4e7;
      --border-strong: #d4d4d8;
      --text: #09090b;
      --text-secondary: #3f3f46;
      --text-muted: #52525b;
      --text-faint: #71717a;
      --accent: #4f46e5;
      --accent-hover: #4338ca;
      --accent-soft: #eef2ff;
      --accent-border: #c7d2fe;
      --ok: #059669;
      --ok-soft: #ecfdf5;
      --ok-border: #a7f3d0;
      --warn: #b45309;
      --warn-soft: #fffbeb;
      --warn-border: #fde68a;
      --shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.04);
      --shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 18px -8px rgba(15, 23, 42, 0.08);
      --shadow-lg: 0 20px 50px -12px rgba(15, 23, 42, 0.22);
      --radius: 10px;
      --radius-lg: 14px;
      --header-h: 58px;
      --sidebar-w: 254px;
      --font-sans: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, Monaco, Consolas, monospace;
    }
    html[data-theme="dark"] {
      --bg: #09090c;
      --surface: #111116;
      --surface-subtle: #18181f;
      --surface-hover: #22222c;
      --border: #252530;
      --border-strong: #383847;
      --text: #f4f4f6;
      --text-secondary: #d4d4dc;
      --text-muted: #a1a1b0;
      --text-faint: #717182;
      --accent: #818cf8;
      --accent-hover: #6366f1;
      --accent-soft: rgba(99, 102, 241, 0.14);
      --accent-border: rgba(129, 140, 248, 0.34);
      --ok: #34d399;
      --ok-soft: rgba(16, 185, 129, 0.12);
      --ok-border: rgba(52, 211, 153, 0.3);
      --warn: #fbbf24;
      --warn-soft: rgba(245, 158, 11, 0.1);
      --warn-border: rgba(251, 191, 36, 0.28);
      --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.35);
      --shadow-sm: 0 2px 6px rgba(0, 0, 0, 0.4), 0 10px 28px -10px rgba(0, 0, 0, 0.55);
      --shadow-lg: 0 24px 60px -12px rgba(0, 0, 0, 0.72);
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; scrollbar-gutter: stable; font-size: 15.5px; }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      *, *::before, *::after { transition: none !important; animation: none !important; }
    }
    body { margin: 0; font-family: var(--font-sans); background: var(--bg); color: var(--text); line-height: 1.68; -webkit-font-smoothing: antialiased; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    code { font-family: var(--font-mono); font-size: 0.85em; background: var(--surface-subtle); border: 1px solid var(--border); padding: 0.12em 0.38em; border-radius: 5px; }

    .noscript-bar { padding: 10px 20px; background: var(--warn-soft); border-bottom: 1px solid var(--warn-border); color: var(--warn); font-size: 13px; text-align: center; }
    .topbar {
      position: sticky; top: 0; z-index: 40; height: var(--header-h);
      background: color-mix(in srgb, var(--surface) 88%, transparent);
      backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; padding: 0 20px; gap: 12px;
    }
    .topbar-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .menu-btn { display: none; background: var(--surface); border: 1px solid var(--border); color: var(--text); border-radius: 7px; padding: 5px 10px; cursor: pointer; font-size: 13px; }
    .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15px; color: var(--text); white-space: nowrap; }
    .version-tag { font-family: var(--font-mono); font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); border: 1px solid var(--accent-border); }
    .topbar-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .cmd-trigger { height: 34px; min-width: 240px; padding: 0 10px 0 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-subtle); color: var(--text-muted); font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; justify-content: space-between; gap: 12px; }
    .cmd-trigger:hover { border-color: var(--border-strong); background: var(--surface); color: var(--text); }
    .kbd-pill { font-family: var(--font-mono); font-size: 11px; padding: 1px 6px; border-radius: 5px; background: var(--surface); border: 1px solid var(--border); color: var(--text-faint); }
    .icon-btn { height: 34px; padding: 0 11px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text-secondary); font-size: 13px; font-weight: 500; cursor: pointer; }

    .shell { max-width: 1340px; margin: 0 auto; display: grid; grid-template-columns: var(--sidebar-w) minmax(0, 1fr); gap: 32px; padding: 24px 24px 88px; }
    .sidebar { position: sticky; top: calc(var(--header-h) + 20px); align-self: start; max-height: calc(100vh - var(--header-h) - 40px); overflow-y: auto; padding-right: 8px; }
    .toc-group-label { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-faint); margin: 14px 0 6px 10px; }
    .toc-group-label:first-child { margin-top: 0; }
    .toc-list { list-style: none; margin: 0; padding: 0; }
    .toc-list a { display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; border-radius: 7px; font-size: 13.2px; color: var(--text-muted); border-left: 2px solid transparent; }
    .toc-list a:hover { background: var(--surface-subtle); color: var(--text); text-decoration: none; }
    .toc-list a.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; border-left-color: var(--accent); }
    .toc-badge { font-family: var(--font-mono); font-size: 10.5px; padding: 0 6px; border-radius: 999px; background: var(--surface-subtle); color: var(--text-faint); }
    .sidebar-box { margin-top: 16px; padding: 12px 14px; border-radius: var(--radius); border: 1px solid var(--border); background: var(--surface); font-size: 12.4px; color: var(--text-muted); }
    .sidebar-box strong { display: block; color: var(--text); margin-bottom: 6px; }
    .sidebar-links { display: flex; flex-direction: column; gap: 5px; margin-top: 6px; }

    .main { min-width: 0; max-width: 960px; }
    .workbench-header { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 22px 24px; box-shadow: var(--shadow-sm); margin-bottom: 24px; }
    .workbench-header h1 { margin: 0 0 6px; font-size: 1.65rem; letter-spacing: -0.025em; }
    .workbench-sub { margin: 0 0 16px; font-size: 14px; color: var(--text-muted); }

    /* 6 Scenario Routing Grid */
    .scenario-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .scenario-card { border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface-subtle); padding: 13px 14px; display: flex; flex-direction: column; gap: 8px; }
    .scenario-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .scenario-head h3 { margin: 0; font-size: 14.5px; color: var(--text); }
    .scenario-when { margin: 0; font-size: 12.5px; color: var(--text-muted); line-height: 1.5; }
    .scenario-steps { display: flex; flex-wrap: wrap; gap: 5px; margin-top: auto; }
    .step-link { font-family: var(--font-mono); font-size: 11px; padding: 2px 7px; border-radius: 5px; background: var(--surface); border: 1px solid var(--border); color: var(--text-secondary); }
    .step-link:hover { border-color: var(--accent); color: var(--accent); text-decoration: none; }

    section { scroll-margin-top: calc(var(--header-h) + 20px); margin-bottom: 44px; }
    .sec-head { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; margin: 0 0 10px; padding-bottom: 9px; border-bottom: 1px solid var(--border); }
    .sec-num { font-family: var(--font-mono); font-size: 12px; font-weight: 700; color: var(--accent); background: var(--accent-soft); border: 1px solid var(--accent-border); padding: 2px 8px; border-radius: 6px; }
    .sec-head h2 { margin: 0; font-size: 1.35rem; letter-spacing: -0.02em; }
    .tier-badge, .count-badge, .status-badge { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: var(--surface-subtle); border: 1px solid var(--border); color: var(--text-muted); }
    .tier-badge.adv { background: var(--warn-soft); border-color: var(--warn-border); color: var(--warn); }
    .status-badge.pending { background: var(--warn-soft); border-color: var(--warn-border); color: var(--warn); }
    .sec-summary { font-size: 13.8px; color: var(--text-muted); margin: 0 0 16px; }

    /* 4-Part Solution Card */
    .sol-card { background: var(--surface); border: 1px solid var(--border); border-left: 3.5px solid var(--accent); border-radius: var(--radius); overflow: hidden; margin-bottom: 16px; box-shadow: var(--shadow-xs); scroll-margin-top: calc(var(--header-h) + 20px); }
    .sol-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 15px; background: var(--surface-subtle); border-bottom: 1px solid var(--border); flex-wrap: wrap; }
    .sol-title-wrap { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-width: 0; }
    .sol-id { font-family: var(--font-mono); font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 5px; background: var(--accent-soft); color: var(--accent); }
    .sol-title-wrap h3 { margin: 0; font-size: 14.5px; color: var(--text); }
    .sol-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .sol-block { padding: 12px 15px; border-bottom: 1px solid var(--border); }
    .sol-block.prompt-box { grid-column: 1 / -1; background: color-mix(in srgb, var(--accent-soft) 24%, var(--surface)); }
    .sol-block.symptom { grid-column: 1 / -1; }
    .sol-block.deliverable { border-right: 1px solid var(--border); border-bottom: none; }
    .sol-block.fallback { border-bottom: none; }
    .sol-label { font-size: 11.5px; font-weight: 700; color: var(--text-faint); margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.03em; }
    .sol-block p { margin: 0; font-size: 13.3px; color: var(--text-secondary); }
    .sol-block pre { margin: 0; font-family: var(--font-mono); font-size: 12.6px; line-height: 1.6; color: var(--text); white-space: pre-wrap; word-break: break-word; }
    .sol-terms { padding: 8px 15px; border-top: 1px solid var(--border); background: var(--surface-subtle); font-size: 12px; color: var(--text-muted); display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .term-chip, .sol-chip { font-size: 11.5px; padding: 2px 8px; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); color: var(--accent); }
    .term-chip:hover, .sol-chip:hover { border-color: var(--accent); text-decoration: none; }

    .pill-btn { border: 1px solid var(--border-strong); background: var(--surface); color: var(--text-secondary); font-size: 12px; font-weight: 500; padding: 4px 10px; border-radius: 6px; cursor: pointer; white-space: nowrap; }
    .pill-btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }
    .pill-btn.copied { background: var(--ok); border-color: var(--ok); color: #fff; }

    .table-wrap { overflow-x: auto; margin: 12px 0 18px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
    table { width: 100%; border-collapse: collapse; font-size: 13px; text-align: left; }
    th, td { padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: top; }
    tr:last-child td { border-bottom: none; }
    th { background: var(--surface-subtle); font-weight: 600; color: var(--text); white-space: nowrap; }
    .host-ref, .host-pit { font-size: 11.8px; color: var(--text-muted); margin-top: 4px; }

    .filter-bar { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 14px; }
    .filter-pill { border: 1px solid var(--border); background: var(--surface); color: var(--text-muted); font-size: 12.5px; padding: 4px 11px; border-radius: 999px; cursor: pointer; }
    .filter-pill.active { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }

    .glossary-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .term-item { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 13px 15px; display: flex; flex-direction: column; gap: 6px; scroll-margin-top: calc(var(--header-h) + 20px); }
    .term-item.is-hidden { display: none; }
    .term-item-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .term-item-name { margin: 0; font-weight: 700; font-size: 14px; color: var(--text); }
    .term-cat { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: var(--surface-subtle); color: var(--text-faint); border: 1px solid var(--border); white-space: nowrap; }
    .term-plain { font-size: 12.8px; color: var(--text-muted); margin: 0; }
    .term-say { padding: 6px 9px; border-radius: 7px; background: var(--surface-subtle); border: 1px solid var(--border); font-size: 12px; color: var(--text-secondary); display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .term-links { font-size: 11.8px; color: var(--text-muted); display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: auto; }

    .checklist-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px 18px; margin: 12px 0 18px; }
    .checklist-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
    .checklist-actions { display: inline-flex; gap: 6px; }
    .storage-note { display: none; font-size: 12px; color: var(--warn); margin-bottom: 8px; }
    .check-item { display: flex; align-items: flex-start; gap: 10px; padding: 6px 0; cursor: pointer; font-size: 13.5px; color: var(--text-secondary); }
    .check-item input { margin-top: 4px; accent-color: var(--accent); cursor: pointer; }
    .check-item.checked span { text-decoration: line-through; color: var(--text-faint); }

    .cmd-backdrop { display: none; position: fixed; inset: 0; z-index: 80; background: rgba(9, 9, 11, 0.52); backdrop-filter: blur(5px); align-items: flex-start; justify-content: center; padding: 10vh 16px 24px; }
    .cmd-backdrop.open { display: flex; }
    .cmd-modal { width: 100%; max-width: 660px; background: var(--surface); border: 1px solid var(--border-strong); border-radius: 14px; box-shadow: var(--shadow-lg); overflow: hidden; display: flex; flex-direction: column; max-height: 76vh; }
    .cmd-input-row { display: flex; align-items: center; padding: 12px 16px; border-bottom: 1px solid var(--border); gap: 10px; }
    .cmd-input-row input { flex: 1; border: none; background: transparent; color: var(--text); font-size: 15px; outline: none; }
    .cmd-results { overflow-y: auto; padding: 8px; }
    .cmd-item { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 12px; border-radius: 8px; }
    .cmd-item:hover, .cmd-item:focus-within { background: var(--accent-soft); }
    .cmd-item-title { font-size: 13.5px; font-weight: 600; color: var(--text); }
    .cmd-item-sub { font-size: 12px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 470px; }
    .cmd-empty { padding: 26px; text-align: center; font-size: 13.5px; color: var(--text-muted); }
    .cmd-footer { padding: 8px 14px; border-top: 1px solid var(--border); background: var(--surface-subtle); font-size: 11.5px; color: var(--text-faint); display: flex; justify-content: space-between; }

      .chapter-card.is-hidden { display: none; }
      .ch-body { padding: 14px 16px; font-size: 13.5px; line-height: 1.65; color: var(--text-secondary); }
      .ch-body p { margin: 0 0 8px; }
      .ch-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin: 10px 0; }
      .ch-cols ol, .ch-cols ul { margin: 4px 0 0; padding-left: 18px; }
      .ch-body pre { margin: 10px 0; padding: 10px 12px; border-radius: 8px; background: var(--surface-subtle); border: 1px solid var(--border); overflow-x: auto; font-family: var(--font-mono); font-size: 12.5px; }
      .ch-meta-row { font-size: 12.5px; color: var(--text-muted); margin-top: 8px; }
    @media (max-width: 980px) {
      .shell { grid-template-columns: 1fr; padding: 16px 14px 72px; }
      .menu-btn { display: inline-flex; }
      .sidebar { display: none; position: fixed; top: var(--header-h); left: 0; right: 0; bottom: 0; max-height: none; background: var(--surface); z-index: 35; padding: 18px 20px 40px; }
      .sidebar.open { display: block; }
      .scenario-grid, .sol-grid, .glossary-grid, .ch-cols { grid-template-columns: 1fr; }
      .sol-block.deliverable { border-right: none; border-bottom: 1px solid var(--border); }
      .cmd-trigger { min-width: auto; }
      .cmd-trigger span:first-child { display: none; }
    }
  </style>
</head>
<body>
  <noscript>
    <div class="noscript-bar">当前浏览器未启用 JavaScript：全部 6 大场景包、四宿主对照表、${solutions.length} 条四段式解法与 ${glossary.length} 条术语词典均已静态输出，可完整阅读与复制。</div>
  </noscript>

  <header class="topbar">
    <div class="topbar-left">
      <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="sidebar">目录</button>
      <div class="brand">
        <span>${escHtml(meta.title)}</span>
        <span class="version-tag">v${escHtml(meta.version)} · ZCode / mCode / dsh / pi</span>
      </div>
    </div>
    <div class="topbar-right">
      <button class="cmd-trigger" id="cmdTrigger" type="button" aria-label="打开全站搜索命令面板">
        <span>搜症状、解法、宿主或术语...</span>
        <span class="kbd-pill">⌘K /</span>
      </button>
      <button class="icon-btn" id="themeBtn" type="button">深色</button>
    </div>
  </header>

  <div class="shell">
    <aside class="sidebar" id="sidebar" aria-label="工作台导航">
      <div class="toc-group-label">百科全书与实战</div>
      <ul class="toc-list">
        <li><a href="#sec-encyclopedia"><span>00A. 26 章系统百科</span><span class="toc-badge">${chapters.length}</span></a></li>
        <li><a href="#sec-examples"><span>00B. 绿地与棕地实战案例</span><span class="toc-badge">2</span></a></li>
      </ul>
      <div class="toc-group-label">快速入口</div>
      <ul class="toc-list">
        <li><a href="#sec-scenarios"><span>00. 6 大场景一键包</span><span class="toc-badge">6</span></a></li>
        <li><a href="#sec-dev"><span>01. 日常开发高频</span><span class="toc-badge">11</span></a></li>
        <li><a href="#sec-agent"><span>02. Agent 自身出问题</span><span class="toc-badge">8</span></a></li>
        <li><a href="#sec-setup"><span>03. 上手与宿主配置</span><span class="toc-badge">4</span></a></li>
      </ul>
      <div class="toc-group-label">参考与交付</div>
      <ul class="toc-list">
        <li><a href="#sec-hosts"><span>四宿主差异对照表</span><span class="toc-badge">4</span></a></li>
        <li><a href="#sec-ops"><span>04. 质量交付与进阶包</span><span class="toc-badge">5</span></a></li>
        <li><a href="#sec-glossary"><span>05. 双向互链术语词典</span><span class="toc-badge">${glossary.length}</span></a></li>
        <li><a href="#sec-verify"><span>06. 发版清单与实测状态</span></a></li>
      </ul>
      <div class="sidebar-box">
        <strong>整套拿走 · 模板与离线版</strong>
        单一真源构建，无手工漂移：
        <div class="sidebar-links">
          <a href="downloads/ade-starter-kit.zip" download>下载绿地/棕地实战练习包 (.zip)</a>
          <a href="downloads/ADE-AI协同开发小白实战手册.md" download>下载完整离线 Markdown 手册</a>
          <a href="templates/提示词卡片.md" download>下载 ${solutions.length} 条解法指令集</a>
          <a href="templates/黑话速查表.md" download>下载 ${glossary.length} 词术语速查表</a>
          <a href="ATTRIBUTIONS.md">来源署名与许可说明</a>
          <a href="LICENSE">MIT 开源许可证</a>
        </div>
      </div>
    </aside>

    <main class="main">
      <section class="workbench-header" id="sec-scenarios" data-section>
        <h1>${escHtml(meta.title)}</h1>
        <p class="workbench-sub">${escHtml(meta.subtitle)}（核验日期：${escHtml(meta.lastReviewed)}）</p>
        <div class="scenario-grid">
          ${scenariosHtml}
        </div>
      </section>

      <section id="sec-encyclopedia" data-section>
        <div class="sec-head">
          <span class="sec-num">00A</span>
          <h2>中文 AI 协同开发百科全书（Diátaxis 四象限 × 绿地/棕地双路线）</h2>
          <span class="count-badge">${chapters.length} 章</span>
        </div>
        <p class="sec-summary">人工策划审定，禁止动态采集自动覆盖。支持按「教程 / 操作指南 / 技术参考 / 原理解释」与「绿地 / 棕地路线」筛选。</p>
        <div class="filter-bar" id="chapterQuadBar" aria-label="Diátaxis 四象限筛选">
          <button class="filter-pill active" type="button" data-qfilter="all">全部象限 (${chapters.length})</button>
          <button class="filter-pill" type="button" data-qfilter="tutorial">教程 (Tutorial)</button>
          <button class="filter-pill" type="button" data-qfilter="howto">操作指南 (How-to)</button>
          <button class="filter-pill" type="button" data-qfilter="reference">技术参考 (Reference)</button>
          <button class="filter-pill" type="button" data-qfilter="explanation">原理解释 (Explanation)</button>
        </div>
        <div class="filter-bar" id="chapterRouteBar" aria-label="项目起点路线筛选">
          <button class="filter-pill active" type="button" data-rfilter="all">全部路线</button>
          <button class="filter-pill" type="button" data-rfilter="greenfield">绿地项目路线 (从 0 到 1)</button>
          <button class="filter-pill" type="button" data-rfilter="brownfield">棕地项目路线 (接管与演进)</button>
        </div>
        <div id="chaptersContainer">
          ${chaptersHtml}
        </div>
      </section>

      <section id="sec-examples" data-section>
        <div class="sec-head">
          <span class="sec-num">00B</span>
          <h2>可运行绿地与棕地实战案例</h2>
          <span class="count-badge">2 套已实测</span>
        </div>
        <div class="scenario-grid">
          <article class="scenario-card">
            <div class="scenario-head">
              <h3>绿地案例：任务清单全栈应用</h3>
              <span class="status-badge pending">已实测 (4 tests pass)</span>
            </div>
            <p class="scenario-when">目录：<code>examples/greenfield-taskboard/</code>（含 Node.js 零依赖服务端、前端 UI、4 组集成测试、Dockerfile、compose.yaml、GitHub Actions CI、AGENTS.md 与验收说明）。</p>
            <div class="scenario-steps"><a class="step-link" href="examples/greenfield-taskboard/README.md">查看绿地验收说明</a></div>
          </article>
          <article class="scenario-card">
            <div class="scenario-head">
              <h3>棕地案例：遗留计费模块安全接管</h3>
              <span class="status-badge pending">已实测 (3 tests pass)</span>
            </div>
            <p class="scenario-when">目录：<code>examples/brownfield-legacy-api/</code>（含特征测试锁行为、浮点精度与负折扣漏洞修复、回归测试、AGENTS.md、CI 与故障恢复演练）。</p>
            <div class="scenario-steps"><a class="step-link" href="examples/brownfield-legacy-api/README.md">查看棕地验收说明</a></div>
          </article>
        </div>
      </section>

      ${devSection}
      ${agentSection}
      ${setupSection}

      <section id="sec-hosts" data-section>
        <div class="sec-head">
          <span class="sec-num">HOSTS</span>
          <h2>四宿主差异统一对照表（通用指令不写宿主名）</h2>
          <span class="count-badge">4 家</span>
        </div>
        <p class="sec-summary">指令本身保持跨宿主通用；只有文件路径、扩展机制和常见坑收敛到下面这张表，按实际测试状态标明。</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>宿主</th><th>规则文件</th><th>Skills 路径</th><th>Hooks / Extensions</th><th>MCP 配置</th><th>命令 / 常见坑</th><th>实测状态</th></tr>
            </thead>
            <tbody>
              ${hostsRowsHtml}
            </tbody>
          </table>
        </div>
      </section>

      ${opsSection}

      <section id="sec-glossary" data-section>
        <div class="sec-head">
          <span class="sec-num">05</span>
          <h2>术语词典（与解法双向互链 · ${glossary.length} 词）</h2>
          <span class="count-badge">${glossary.length} 词</span>
        </div>
        <p class="sec-summary">每个词条直接关联到可执行的解法卡片，点卡片下方链接即可跳转对应解法。</p>
        <div class="filter-bar" id="glossaryFilterBar" aria-label="术语分类筛选">
          <button class="filter-pill active" type="button" data-gfilter="all">全部 (${glossary.length})</button>
          <button class="filter-pill" type="button" data-gfilter="引擎与起点">引擎与起点</button>
          <button class="filter-pill" type="button" data-gfilter="规则与沟通">规则与沟通</button>
          <button class="filter-pill" type="button" data-gfilter="协作与CI">协作与 CI/CD</button>
          <button class="filter-pill" type="button" data-gfilter="测试与质量">测试与质量</button>
          <button class="filter-pill" type="button" data-gfilter="交互与安全">交互与安全</button>
        </div>
        <div class="glossary-grid" id="glossaryContainer">
          ${glossaryHtml}
        </div>
      </section>

      <section id="sec-verify" data-section>
        <div class="sec-head">
          <span class="sec-num">06</span>
          <h2>发版门禁清单与当前实测状态</h2>
        </div>
        <div class="checklist-card" id="checklistCard">
          <div class="checklist-head">
            <strong>合并 PR / 上线前必核 6 项</strong>
            <div class="checklist-actions">
              <button class="pill-btn" id="exportChecksBtn" type="button">导出 Markdown 证据</button>
              <button class="pill-btn" id="resetChecksBtn" type="button">重置</button>
            </div>
          </div>
          <div class="storage-note" id="storageNote" role="status">提示：当前浏览器限制了本地存储，刷新后勾选状态不会保留（仍可点击「导出 Markdown 证据」）。</div>
          <label class="check-item"><input type="checkbox" data-check-id="c1" /><span>确认当前不在 <code>main</code> 分支，<code>git diff</code> 无无关文件、无 <code>.env</code> 与硬编码密钥</span></label>
          <label class="check-item"><input type="checkbox" data-check-id="c2" /><span>CI（lint / typecheck / 乱序单测 / 安全扫描）全绿，确认无 Mock 假通过</span></label>
          <label class="check-item"><input type="checkbox" data-check-id="c3" /><span>已完成真实 UI 冒烟与类人异常操作测试（连点、刷新、空数据、报错重试）</span></label>
          <label class="check-item"><input type="checkbox" data-check-id="c4" /><span>已另开干净会话做过独立对抗性 Code Review，关键变更已做过 <code>/unslop</code> 去冗余</span></label>
          <label class="check-item"><input type="checkbox" data-check-id="c5" /><span>若涉及新界面/新策略，已配好 Feature Flag 灰度/A/B 开关与回退路径</span></label>
          <label class="check-item"><input type="checkbox" data-check-id="c6" /><span>隔离 Staging 预发演练通过，生产数据库已备份且保留上一版不可变镜像 digest 随时回滚</span></label>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>验证目标</th><th>当前状态</th><th>边界说明</th></tr></thead>
            <tbody>${verifyRowsHtml}</tbody>
          </table>
        </div>
      </section>
    </main>
  </div>

  <div class="cmd-backdrop" id="cmdBackdrop" role="dialog" aria-modal="true" aria-label="全局快速检索">
    <div class="cmd-modal">
      <div class="cmd-input-row">
        <input id="cmdInput" type="search" placeholder="输入症状、解法、宿主或术语（例如：假通过 / pi / worktree / 报错）..." autocomplete="off" />
        <button class="pill-btn" id="cmdCloseBtn" type="button">ESC</button>
      </div>
      <div class="cmd-results" id="cmdResults"></div>
      <div class="cmd-footer">
        <span>已索引场景包、${solutions.length} 条解法、四宿主与 ${glossary.length} 条术语（共 ${searchIndexData.length} 条）</span>
        <span>点击跳转 · 右侧直接复制 · ESC 关闭</span>
      </div>
    </div>
  </div>

  <script>
    (function () {
      'use strict';

      const SEARCH_INDEX = ${JSON.stringify(searchIndexData).replace(/</g, '\\u003c')};
      let storageAvailable = true;
      const store = {
        get(k, fb) { try { const v = localStorage.getItem(k); return v === null ? fb : v; } catch (_) { storageAvailable = false; return fb; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (_) { storageAvailable = false; } }
      };

      async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          return;
        }
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }

      function flashButton(btn, label) {
        const prev = btn.textContent;
        btn.textContent = label || '已复制 ✓';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = prev; btn.classList.remove('copied'); }, 1500);
      }

      /* 1. Theme Toggle */
      try {
        const root = document.documentElement;
        const themeBtn = document.getElementById('themeBtn');
        const apply = (t) => {
          root.setAttribute('data-theme', t);
          if (themeBtn) themeBtn.textContent = t === 'dark' ? '浅色' : '深色';
          store.set('ade_v4_theme', t);
        };
        apply(store.get('ade_v4_theme', 'light'));
        themeBtn?.addEventListener('click', () => apply(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));
      } catch (_) {}

      /* 2. Copy Actions (Scenario Bundles, Solution Prompts, Glossary Say) */
      try {
        document.addEventListener('click', async (e) => {
          const bundleBtn = e.target.closest('.copy-bundle-btn');
          if (bundleBtn) {
            try { await copyText(bundleBtn.dataset.bundle || ''); flashButton(bundleBtn, '整套已复制 ✓'); } catch (_) {}
            return;
          }
          const solBtn = e.target.closest('.copy-sol-btn');
          if (solBtn) {
            const code = solBtn.closest('.sol-card')?.querySelector('pre code');
            if (code) { try { await copyText(code.textContent); flashButton(solBtn, '已复制 ✓'); } catch (_) {} }
            return;
          }
          const sayBtn = e.target.closest('.copy-say-btn');
          if (sayBtn) {
            try { await copyText(sayBtn.dataset.say || ''); flashButton(sayBtn, '已复制'); } catch (_) {}
          }
        });
      } catch (_) {}

      /* 3. Glossary Filter */
      try {
        const gBar = document.getElementById('glossaryFilterBar');
        const gBox = document.getElementById('glossaryContainer');
        gBar?.addEventListener('click', (e) => {
          const pill = e.target.closest('.filter-pill');
          if (!pill) return;
          const f = pill.dataset.gfilter;
          gBar.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === pill));
          gBox?.querySelectorAll('.term-item').forEach((el) => {
            el.classList.toggle('is-hidden', f !== 'all' && el.dataset.gcat !== f);
          });
        });
      } catch (_) {}

      /* 3B. Encyclopedia Quadrant & Route Filter */
      try {
        let qf = 'all', rf = 'all';
        const qBar = document.getElementById('chapterQuadBar');
        const rBar = document.getElementById('chapterRouteBar');
        const cBox = document.getElementById('chaptersContainer');
        const applyChFilter = () => {
          cBox?.querySelectorAll('.chapter-card').forEach((el) => {
            const matchQ = qf === 'all' || el.dataset.quadrant === qf;
            const matchR = rf === 'all' || el.dataset.ptype === rf || el.dataset.ptype === 'both';
            el.classList.toggle('is-hidden', !(matchQ && matchR));
          });
        };
        qBar?.addEventListener('click', (e) => {
          const pill = e.target.closest('.filter-pill');
          if (!pill) return;
          qf = pill.dataset.qfilter;
          qBar.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === pill));
          applyChFilter();
        });
        rBar?.addEventListener('click', (e) => {
          const pill = e.target.closest('.filter-pill');
          if (!pill) return;
          rf = pill.dataset.rfilter;
          rBar.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === pill));
          applyChFilter();
        });
      } catch (_) {}

      /* 4. Global Command Palette with Focus Trap & Focus Restore */
      try {
        const backdrop = document.getElementById('cmdBackdrop');
        const modal = backdrop?.querySelector('.cmd-modal');
        const input = document.getElementById('cmdInput');
        const resultsEl = document.getElementById('cmdResults');
        let lastFocused = null;

        const closeCmd = () => {
          backdrop?.classList.remove('open');
          if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
        };

        const renderCmd = (q) => {
          const query = (q || '').trim().toLowerCase();
          const list = query ? SEARCH_INDEX.filter((it) => it.search.includes(query)).slice(0, 20) : SEARCH_INDEX.slice(0, 12);
          resultsEl.replaceChildren();
          if (list.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'cmd-empty';
            empty.textContent = '没有找到匹配内容，换个关键词试试。';
            resultsEl.append(empty);
            return;
          }
          list.forEach((it) => {
            const row = document.createElement('div');
            row.className = 'cmd-item';
            const main = document.createElement('button');
            main.type = 'button';
            main.style.cssText = 'background:none;border:none;text-align:left;padding:0;cursor:pointer;flex:1;min-width:0;';
            const t = document.createElement('div');
            t.className = 'cmd-item-title';
            t.textContent = '[' + it.type + '] ' + it.title;
            const s = document.createElement('div');
            s.className = 'cmd-item-sub';
            s.textContent = it.sub;
            main.append(t, s);

            main.addEventListener('click', () => {
              closeCmd();
              document.querySelector('#glossaryFilterBar .filter-pill[data-gfilter="all"]')?.click();
              document.getElementById(it.targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
            row.append(main);

            if (it.copyValue) {
              const cBtn = document.createElement('button');
              cBtn.type = 'button';
              cBtn.className = 'pill-btn';
              cBtn.textContent = '复制';
              cBtn.addEventListener('click', async () => {
                try { await copyText(it.copyValue); flashButton(cBtn, '已复制'); } catch (_) {}
              });
              row.append(cBtn);
            }
            resultsEl.append(row);
          });
        };

        const openCmd = () => {
          lastFocused = document.activeElement;
          backdrop?.classList.add('open');
          if (input) { input.value = ''; renderCmd(''); setTimeout(() => input.focus(), 20); }
        };

        document.getElementById('cmdTrigger')?.addEventListener('click', openCmd);
        document.getElementById('cmdCloseBtn')?.addEventListener('click', closeCmd);
        backdrop?.addEventListener('click', (e) => { if (e.target === backdrop) closeCmd(); });
        input?.addEventListener('input', () => renderCmd(input.value));

        document.addEventListener('keydown', (e) => {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            backdrop?.classList.contains('open') ? closeCmd() : openCmd();
            return;
          }
          if (e.key === '/' && !backdrop?.classList.contains('open') && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) {
            e.preventDefault();
            openCmd();
            return;
          }
          if (!backdrop?.classList.contains('open')) return;
          if (e.key === 'Escape') { e.preventDefault(); closeCmd(); return; }
          if (e.key === 'Tab' && modal) {
            const focusables = Array.from(modal.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])')).filter((el) => !el.disabled);
            if (!focusables.length) return;
            const first = focusables[0], last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          }
        });
      } catch (_) {}

      /* 5. Versioned Checklist with Markdown Export & Storage Degradation Notice */
      try {
        const boxes = Array.from(document.querySelectorAll('#checklistCard input[type="checkbox"]'));
        const noteEl = document.getElementById('storageNote');
        const sync = (b) => b.closest('.check-item')?.classList.toggle('checked', b.checked);
        boxes.forEach((b) => {
          b.checked = store.get('ade_chk_v4_' + b.dataset.checkId, '0') === '1';
          sync(b);
          b.addEventListener('change', () => {
            store.set('ade_chk_v4_' + b.dataset.checkId, b.checked ? '1' : '0');
            sync(b);
            if (!storageAvailable && noteEl) noteEl.style.display = 'block';
          });
        });
        if (!storageAvailable && noteEl) noteEl.style.display = 'block';

        document.getElementById('resetChecksBtn')?.addEventListener('click', () => {
          boxes.forEach((b) => { b.checked = false; store.set('ade_chk_v4_' + b.dataset.checkId, '0'); sync(b); });
        });
        const exportBtn = document.getElementById('exportChecksBtn');
        exportBtn?.addEventListener('click', async () => {
          const md = boxes.map((b) => '- [' + (b.checked ? 'x' : ' ') + '] ' + (b.closest('.check-item')?.querySelector('span')?.textContent || '')).join('\\n');
          try { await copyText(md); flashButton(exportBtn, '已复制 Markdown ✓'); } catch (_) {}
        });
      } catch (_) {}

      /* 6. Mobile Drawer & Scroll Spy */
      try {
        const sidebar = document.getElementById('sidebar');
        const menuBtn = document.getElementById('menuBtn');
        const toggleMenu = (open) => {
          sidebar?.classList.toggle('open', open);
          menuBtn?.setAttribute('aria-expanded', String(open));
        };
        menuBtn?.addEventListener('click', () => toggleMenu(!sidebar?.classList.contains('open')));
        sidebar?.addEventListener('click', (e) => {
          if (e.target.closest('a') && window.innerWidth <= 960) toggleMenu(false);
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && sidebar?.classList.contains('open')) { toggleMenu(false); menuBtn?.focus(); }
        });

        const links = Array.from(document.querySelectorAll('.sidebar .toc-list a'));
        const map = new Map(links.map((a) => [a.getAttribute('href')?.slice(1), a]));
        if ('IntersectionObserver' in window) {
          const obs = new IntersectionObserver((entries) => {
            for (const ent of entries) {
              if (!ent.isIntersecting) continue;
              const l = map.get(ent.target.id);
              if (!l) continue;
              links.forEach((a) => a.classList.remove('active'));
              l.classList.add('active');
            }
          }, { rootMargin: '-18% 0px -70% 0px' });
          document.querySelectorAll('section[id]').forEach((s) => obs.observe(s));
        }
      } catch (_) {}
    })();
  </script>
</body>
</html>
`;
}

export function buildAllOutputs(rootDir = DEFAULT_ROOT) {
  const sources = loadSources(rootDir);
  return {
    'index.html': generateIndexHtml(sources),
    'downloads/ADE-AI协同开发小白实战手册.md': generateHandbookMd(sources),
    'templates/提示词卡片.md': generatePromptsMd(sources),
    'templates/黑话速查表.md': generateGlossaryMd(sources)
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const outputs = buildAllOutputs(DEFAULT_ROOT);
  for (const [relPath, content] of Object.entries(outputs)) {
    const abs = path.join(DEFAULT_ROOT, relPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  console.log('Build complete:', Object.keys(outputs).join(', '));
}
