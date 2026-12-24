# ADE 中文 AI 协同开发百科全书（V5.3）

> **定位**：面向人的中文 AI 协同开发百科全书（Diátaxis 四象限 · 绿地/棕地双路线 · 46 章 · 95 条通用指令（不要求安装 Skill） · 可运行实战案例）。人工策划审定，禁止未经审核的动态知识自动覆盖。

## 在线工作台

**[打开 GitHub Pages 工作台](https://pwl1987.github.io/ade-handbook/)**（支持 15 条场景路线与按需复制、三档阅读字号、无 JS 静态完整阅读、`⌘K` / `/` 全局检索、双向互链术语词典与明暗主题切换）。

首页按困惑进入：不知道下一步、需求模糊、功能取舍、UI 设计、Goal 分解、Agent 进度及通俗反馈。新增 pstack 任务型 Skill 对照、BMAD / SDD 和工具推荐。

新增 [土豆姐与工程实践图谱](https://pwl1987.github.io/ade-handbook/#sec-atlas)：原始研究材料完整保留，36 个任务型技能、24 个工程原则、22 个场景剧本均提供中文方法对照；补充限制步骤、确定性治理、验证 CLI、性能基准、多 Agent 交接、自主循环和知识治理。

参考原文：[poteto-and-vibe-coding-handbook.md](docs/poteto-and-vibe-coding-handbook.md)。人物归属、排名和实效数字未逐项独立验证，不作为 ADE 的效果保证。

普通对话可直接使用指令；无须安装任何 Skill。路线只提供候选步骤，不扩大授权。

## 单一真源流水线（`content/` → 产物）

```bash
node scripts/build.mjs    # 从 content/ 生成 index.html、离线手册与 templates 卡片
node scripts/verify.mjs   # 运行 7 层门禁校验（真源一致、零【】占位符、无 JS 可读、互链与 CI 安全）
```

- **真源目录（只改这里）**：
  - [content/meta.json](content/meta.json) —— v5.3.0 元数据、15 条场景路线、四宿主差异对照表与实测状态
  - [content/chapters.json](content/chapters.json) —— 46 章系统百科全书（Diátaxis 四象限 × 绿地/棕地双路线 × 操作与验证要素）
  - [content/solutions.json](content/solutions.json) —— 95 条可复制通用指令：覆盖技术选型、UI/UX、功能测试、规则与文档治理、项目整理、重构和部署；未逐宿主实测
  - [content/glossary.json](content/glossary.json) —— 58 条双向互链术语词典
- **可运行实战案例与练习包**：
  - [examples/greenfield-taskboard/](examples/greenfield-taskboard/README.md) —— 绿地全栈任务清单案例（4 组测试实测通过）
  - [examples/brownfield-legacy-api/](examples/brownfield-legacy-api/README.md) —— 棕地遗留计费改造案例（3 组特征与回归测试实测通过）
  - [downloads/ade-starter-kit.zip](downloads/ade-starter-kit.zip) —— 实战案例与模板离线打包
- **自动生成产物（请勿手工修改）**：
  - [index.html](index.html) · [downloads/ADE-AI协同开发小白实战手册.md](downloads/ADE-AI协同开发小白实战手册.md) · [templates/提示词卡片.md](templates/提示词卡片.md) · [templates/黑话速查表.md](templates/黑话速查表.md)

## 整套拿走的模板包（[templates/](templates/)）

- **项目规格与交接**：[spec.md](templates/spec.md)、[todo.md](templates/todo.md)、[handoff.md](templates/handoff.md)、[pull_request_template.md](templates/pull_request_template.md)、[项目执行清单.md](templates/项目执行清单.md)
- **分语言精简 `AGENTS.md`（30～100 行）**：[AGENTS.md](templates/AGENTS.md)、[AGENTS-node.md](templates/AGENTS-node.md)、[AGENTS-python.md](templates/AGENTS-python.md)、[AGENTS-go.md](templates/AGENTS-go.md)
- **Hooks / MCP / Skills**：[pi-safety-hook.ts](templates/pi-safety-hook.ts)、[mcp-readonly-example.json](templates/mcp-readonly-example.json)、[verify-before-merge/SKILL.md](templates/skills/verify-before-merge/SKILL.md)、[adversarial-review/SKILL.md](templates/skills/adversarial-review/SKILL.md)
- **安全与 CI/CD 参考模板**：[gitignore-starter.txt](templates/gitignore-starter.txt)、[env-example-starter.txt](templates/env-example-starter.txt)、[ci-node-starter.yml](templates/ci-node-starter.yml)、[ci-python-starter.yml](templates/ci-python-starter.yml)、[ci-go-starter.yml](templates/ci-go-starter.yml)、[ci-parallel-matrix.yml](templates/ci-parallel-matrix.yml)、[ci-self-hosted-cd.yml](templates/ci-self-hosted-cd.yml)

## 许可与署名

- 代码、脚本与模板采用 [MIT License](LICENSE)；文字与结构化知识内容采用 **CC BY 4.0**。上游来源与改编说明见 [ATTRIBUTIONS.md](ATTRIBUTIONS.md)。
