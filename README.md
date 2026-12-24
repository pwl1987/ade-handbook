# ADE 中文 AI 协同开发百科全书（V5.0）

> **定位**：面向人的中文 AI 协同开发百科全书（Diátaxis 四象限 · 绿地/棕地双路线 · 26 主题全覆盖 · 四宿主零占位符速查 · 可运行实战案例）。人工策划审定，禁止未经审核的动态知识自动覆盖。

## 在线工作台

**[打开 GitHub Pages 工作台](https://pwl1987.github.io/ade-handbook/)**（支持 6 大场景包一键复制整套、无 JS 静态完整阅读、`⌘K` / `/` 全局检索、双向互链术语词典与明暗主题切换）。

## 单一真源流水线（`content/` → 产物）

```bash
node scripts/build.mjs    # 从 content/ 生成 index.html、离线手册与 templates 卡片
node scripts/verify.mjs   # 运行 7 层门禁校验（真源一致、零【】占位符、无 JS 可读、互链与 CI 安全）
```

- **真源目录（只改这里）**：
  - [content/meta.json](content/meta.json) —— v5.0.0 元数据、6 大场景路由包、四宿主差异对照表与实测状态
  - [content/chapters.json](content/chapters.json) —— 26 章系统百科全书（Diátaxis 四象限 × 绿地/棕地双路线 × 11 要素）
  - [content/solutions.json](content/solutions.json) —— 28 条零占位符四段式解法（日常开发 11 · Agent 自身问题 8 · 上手配置 4 · 质量与进阶 5）
  - [content/glossary.json](content/glossary.json) —— 24 条双向互链术语词典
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
