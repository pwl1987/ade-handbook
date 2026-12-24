# AGENTS.md（Node.js / TypeScript 精简模板 · 30～100 行）

## 1. 精确命令
- 安装依赖：`npm ci`（严格按锁文件安装，不擅自全量升级）
- 本地启动：`npm run dev`
- 静态检查：`npm run typecheck && npm run lint`
- 单文件测试：`npm test -- path/to/file.test.ts`
- 全量验收：`npm run check`

## 2. 边界（Always / Ask First / Never）
- **Always**：先读现状与 `git status` 再动手；修 Bug 先用测试复现；改完必须运行 `npm run check` 并贴真实输出。
- **Ask First**：修改数据库 Schema、公开 API 契约、新增第三方包（防幻觉包名）或跨 3+ 模块重构前先确认。
- **Never**：不提交 `.env`/密钥；不强推 `main`；不直连生产；不通过 Mock 核心函数或删除断言制造“假通过”。

## 3. 代码与测试约定
- 优先复用已有工具函数（先删后加），禁止只用一次的过度抽象。
- 语法格式交给 ESLint/Prettier；前端渲染用户文本使用 `textContent` 或框架转义，避免未过滤 `innerHTML`。
- 局部模块出错必须做好降级隔离，不得拖垮全局。

## 4. 按需读取（Progressive Disclosure）
- 规格与进度 -> `spec.md`、`todo.md`
- 跨会话交接 -> `handoff.md`（如有）

## 5. 交付证据
结束时必须报告：1) 改动文件清单；2) 实际运行的命令与原始输出；3) 未运行项与风险。
