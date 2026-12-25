import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAllOutputs, loadSources } from './build.mjs';
import { loadModeCapabilities } from './mode-capabilities.mjs';
import { loadEvidenceStatusSchema } from './evidence-status.mjs';
import { GOAL_SCHEMA } from './goal-contract.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function assert(cond, msg) {
  if (!cond) {
    throw new Error('VERIFY FAILED: ' + msg);
  }
}

const sources = loadSources(ROOT);
const expected = buildAllOutputs(ROOT);
const modeCapabilities = loadModeCapabilities();
const evidenceStatusSchema = loadEvidenceStatusSchema();
assert(modeCapabilities.modes.length === 4, 'Mode capability rules must cover four modes');
assert(modeCapabilities.capabilities.length === 9, 'Mode capability rules must cover nine capability rows');
assert(
  modeCapabilities.capabilities.every((row) =>
    Object.values(row.cells).every((cell) => cell.level === 'unspecified')),
  'Mode capability levels must remain unspecified',
);
assert(
  evidenceStatusSchema.$defs.dimensions.required.length === 4,
  'Evidence protocol must define four independent status dimensions',
);
assert(
  GOAL_SCHEMA.properties.status.enum.length === 3
    && GOAL_SCHEMA.required.includes('revision')
    && GOAL_SCHEMA.properties.authorization.properties.allowed.const[0] === 'read',
  'Goal contract schema must define three lifecycle states, revision, and read-only grants',
);

// 1. 单一真源 4 个生成物逐字节一致性校验
for (const [relPath, expectedContent] of Object.entries(expected)) {
  const diskPath = path.join(ROOT, relPath);
  assert(fs.existsSync(diskPath), `Missing generated file: ${relPath}`);
  const actualContent = fs.readFileSync(diskPath, 'utf8');
  assert(actualContent === expectedContent, `Generated file out of sync with content/: ${relPath}. Run: node scripts/build.mjs`);
}

// 2. 零【】占位符强制门禁
for (const [label, entries] of [['solutions', sources.solutions], ['chapters', sources.chapters], ['glossary', sources.glossary], ['scenarios', sources.meta.scenarios]]) {
  assert(entries.every(e => (typeof e.id === 'string' || Number.isInteger(e.id)) && /^[a-z0-9-]+$/.test(String(e.id))), `Invalid ID in ${label}`);
  assert(new Set(entries.map(e => e.id)).size === entries.length, `Duplicate ID in ${label}`);
}
for (const s of sources.solutions) {
  assert(typeof s.prompt === 'string' && s.prompt.trim().length > 0, `Missing prompt: ${s.id}`);
  assert(!s.prompt.includes('【') && !s.prompt.includes('】'), `Solution ${s.id} prompt still contains 【】 placeholder`);
}

// 2B. 百科全书完整性与 11 要素结构门禁
assert(Array.isArray(sources.chapters) && sources.chapters.length >= 26, 'Expected at least 26 encyclopedia chapters');
for (const ch of sources.chapters) {
  for (const field of ['what', 'why', 'whenToUse', 'whenNotToUse', 'toolChoice', 'commands', 'expectedResult', 'verification', 'alternatives']) {
    assert(typeof ch[field] === 'string' && ch[field].trim().length > 0, `Chapter ${ch.id} missing ${field}`);
  }
  assert(Array.isArray(ch.officialSources) && ch.officialSources.length > 0, `Chapter ${ch.id} missing officialSources`);
  assert(Array.isArray(ch.steps) && ch.steps.length > 0, `Chapter ${ch.id} missing steps`);
  assert(Array.isArray(ch.commonErrors) && ch.commonErrors.length > 0, `Chapter ${ch.id} missing commonErrors`);
}
assert(fs.existsSync(path.join(ROOT, 'downloads/ade-starter-kit.zip')), 'Missing downloads/ade-starter-kit.zip');

// 3. 无 JS 静态可读性校验
const html = expected['index.html'];
const htmlWithoutScripts = html.replace(/<script>[\s\S]*?<\/script>/g, '');
for (const ch of sources.chapters) {
  assert(htmlWithoutScripts.includes(`id="ch-${ch.id}"`), `Chapter ch-${ch.id} missing from static HTML`);
  assert(expected['downloads/ADE-AI协同开发小白实战手册.md'].includes(ch.title), `Chapter ${ch.id} missing from offline Markdown`);
}
for (const s of sources.solutions) {
  assert(htmlWithoutScripts.includes(`id="sol-${s.id}"`), `Solution sol-${s.id} missing from static HTML`);
  assert(expected['downloads/ADE-AI协同开发小白实战手册.md'].includes(s.title), `Solution ${s.id} missing from offline Markdown`);
}
for (const g of sources.glossary) {
  assert(htmlWithoutScripts.includes(`id="term-${g.id}"`), `Glossary term-${g.id} missing from static HTML`);
  assert(expected['downloads/ADE-AI协同开发小白实战手册.md'].includes(g.name), `Glossary ${g.name} missing from offline Markdown`);
}

// 4. 内联 JS 语法、锚点与本地链接校验
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert(scripts.length > 0, 'No inline script found in index.html');
for (const s of scripts) {
  new Function(s[1]);
}
const staticIds = new Set([...htmlWithoutScripts.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
for (const m of html.matchAll(/href="#([^"]+)"/g)) {
  assert(staticIds.has(m[1]), `Broken internal anchor #${m[1]}`);
}
for (const m of html.matchAll(/href="([^"]+)"/g)) {
  const href = m[1];
  if (href.startsWith('#') || /^https?:\/\//.test(href)) continue;
  const decoded = decodeURIComponent(href.split('#')[0].split('?')[0]);
  assert(fs.existsSync(path.join(ROOT, decoded)), `Missing local linked file: ${decoded}`);
}

// 5. 场景包与双向互链完整性校验
const solIds = new Set(sources.solutions.map((s) => s.id));
const termIds = new Set(sources.glossary.map((g) => g.id));
// Decision-first navigation: every card, stage, tool, and native-skill mapping resolves to a usable prompt.
for (const ref of [...sources.meta.guidance, ...sources.meta.workflow]) {
  assert(solIds.has(ref.id), `Navigation references unknown solution ${ref.id}`);
  assert(html.includes(`#sol-${ref.id}`), `Navigation target missing ${ref.id}`);
}
for (const tool of sources.meta.toolkit) {
  assert(/^https:\/\//.test(tool.url), `Bad tool source ${tool.name}`);
  assert(tool.ids.every(id => solIds.has(id)), `Unknown tool mapping ${tool.name}`);
}
assert(new Set(sources.meta.pstackSkills.map(x=>x[0])).size === sources.meta.pstackSkills.length, 'Duplicate pstack skill');
for (const [name, use, id] of sources.meta.pstackSkills) {
  assert(/^[a-z0-9-]+$/.test(name) && use && solIds.has(id), `Invalid pstack mapping ${name}`);
}
const atlas = sources.meta.engineeringAtlas;
assert(atlas && /^https:\/\/github\.com\/pwl1987\/ade-handbook\/blob\/[a-f0-9]{40}\/docs\//.test(atlas.source), 'Atlas must cite immutable original research');
assert(fs.existsSync(path.join(ROOT, 'docs/poteto-and-vibe-coding-handbook.md')), 'Missing original research');
assert(staticIds.has('sec-atlas'), 'Missing atlas section');
assert(atlas.principles.length === 24 && atlas.playbooks.length === 22, 'Missing pstack principle or playbook mappings');
for (const [key, list] of [['principles',atlas.principles],['playbooks',atlas.playbooks]]) {
  assert(new Set(list.map(x=>x[0])).size === list.length, 'Duplicate atlas '+key);
  for (const [name, desc, id] of list) {
    assert(/^[a-z0-9-]+$/.test(name) && desc && solIds.has(id), 'Invalid atlas mapping '+name);
    assert(expected['downloads/ADE-AI协同开发小白实战手册.md'].includes(name), 'Missing offline atlas mapping '+name);
  }
}
for (const [name,desc,ids] of atlas.topics) {
  assert(name && desc && ids.length && ids.every(id=>solIds.has(id)), 'Invalid atlas topic '+name);
}
for (const ch of sources.chapters) {
  if (ch.solutionId) assert(solIds.has(ch.solutionId), 'Invalid chapter solution '+ch.id);
}
assert(fs.existsSync(path.join(ROOT, 'templates/项目导航与Goal合同.md')), 'Missing Goal contract template');

for (const sc of sources.meta.scenarios) {
  assert(sc.solutionIds.length >= 2, `Scenario ${sc.id} has fewer than 2 solutions`);
  for (const sid of sc.solutionIds) {
    assert(solIds.has(sid), `Scenario ${sc.id} references unknown solution ${sid}`);
  }
}
for (const s of sources.solutions) {
  for (const tid of s.relatedTerms || []) {
    assert(termIds.has(tid), `Solution ${s.id} references unknown term ${tid}`);
  }
}
for (const g of sources.glossary) {
  assert((g.relatedSolutions || []).length > 0, `Glossary ${g.name} has no relatedSolutions`);
  for (const sid of g.relatedSolutions) {
    assert(solIds.has(sid), `Glossary ${g.name} references unknown solution ${sid}`);
  }
}

// 6. 无障碍、合规文件与禁用词校验
assert(html.includes('prefers-reduced-motion'), 'Missing prefers-reduced-motion media query');
assert(html.includes('aria-expanded='), 'Missing aria-expanded on mobile menu');
assert(html.includes('<noscript>'), 'Missing <noscript> fallback notice');
assert(html.includes('role="dialog"'), 'Missing role="dialog" on command palette');
assert(fs.existsSync(path.join(ROOT, 'LICENSE')), 'Missing LICENSE');
assert(fs.existsSync(path.join(ROOT, 'ATTRIBUTIONS.md')), 'Missing ATTRIBUTIONS.md');

const forbiddenPhrases = ['第一性原则', '3～4 倍提速', '30 秒回滚'];
for (const [relPath, content] of Object.entries(expected)) {
  for (const phrase of forbiddenPhrases) {
    assert(!content.includes(phrase), `Forbidden phrase "${phrase}" found in ${relPath}`);
  }
}

// 7. CI/CD 模板安全与回滚路径校验
const workflowFiles = [
  ...fs.readdirSync(path.join(ROOT, '.github/workflows')).filter((f) => f.endsWith('.yml')).map((f) => path.join(ROOT, '.github/workflows', f)),
  ...fs.readdirSync(path.join(ROOT, 'templates')).filter((f) => f.startsWith('ci-') && f.endsWith('.yml')).map((f) => path.join(ROOT, 'templates', f))
];
for (const wfPath of workflowFiles) {
  const yml = fs.readFileSync(wfPath, 'utf8');
  for (const line of yml.split(/\r?\n/)) {
    if (/^\s*run:\s*[^|]/.test(line)) {
      assert(!line.includes('${{'), `Unsafe inline \${{ }} interpolation in single-line run: ${path.relative(ROOT, wfPath)}`);
    }
  }
  const runBlocks = [...yml.matchAll(/run:\s*\|([\s\S]*?)(?=\n\s*[a-zA-Z0-9_-]+:|\n*$)/g)].map((m) => m[1]);
  for (const rb of runBlocks) {
    assert(!/\$\{\{\s*(inputs|github\.event)\./.test(rb), `Unsafe \${{ inputs.* / github.event.* }} interpolation inside run: block in ${path.relative(ROOT, wfPath)}`);
  }
}
const cdYml = fs.readFileSync(path.join(ROOT, 'templates/ci-self-hosted-cd.yml'), 'utf8');
assert(cdYml.includes('docker push'), 'Self-hosted CD template missing docker push');
assert(cdYml.includes('docker pull'), 'Self-hosted CD template missing docker pull');
assert(cdYml.includes("inputs.rollback_ref != ''"), 'Self-hosted CD template missing independent rollback condition');

const searchMatch = html.match(/const SEARCH_INDEX = (\[[\s\S]*?\]);/);
assert(searchMatch, 'SEARCH_INDEX missing');
const searchItems = JSON.parse(searchMatch[1]);

console.log(
  `ALL 7 VERIFICATION GATES PASSED | v${sources.meta.version} | Scenarios: ${sources.meta.scenarios.length} | Hosts: ${sources.meta.hosts.length} | Solutions: ${sources.solutions.length} | Glossary: ${sources.glossary.length} | SearchIndex: ${searchItems.length}`
);
