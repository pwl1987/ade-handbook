# AGENTS.md（渐进式披露规范模板 · 控制在 40～100 行）

> 将本文件放到项目根目录（ZCode / mCode 等主流 ADE 会自动读取）。Monorepo 可在子包目录再放局部 `AGENTS.md`。请将 `<>` 替换为实际命令。

## 1. 精确命令（Commands First）
- 安装依赖：`<npm ci / pnpm install --frozen-lockfile / uv sync>`
- 本地启动：`<npm run dev>`
- 静态与类型检查：`<npm run typecheck && npm run lint>`
- 单元测试（单文件）：`<npm test -- path/to/file.test.ts>`
- 全量验证：`<npm run check>`

## 2. 权限与安全边界（Always / Ask First / Never）
- **Always（必做）**：先读相关代码与 `git status` 再动手；行为改动先补/改测试；结束前必须实际运行验证命令并贴出真实输出。
- **Ask First（先确认）**：修改数据库表结构、对外公开 API 契约、新增第三方依赖、或重构超过 3 个核心模块前，必须先停下来方案对齐。
- **Never（红线）**：绝不提交 `.env` 或真实密钥；绝不强推主分支；绝不直连修改生产环境；绝不通过删除断言或过度 Mock 制造测试“假通过”。

## 3. 代码约定（只写 Linter 管不到的部分）
- 优先复用现有工具与模块（先删后加），避免制造只用一次的过度抽象。
- 公共接口与状态流转使用显式类型定义，局部报错必须做好降级隔离，不得拖垮全局。
- 格式化与语法风格交由项目 Linter/Formatter 自动检查，不靠人工口头约定。

## 4. 按需加载文档（Progressive Disclosure）
> 以下文档不要一次性全读，仅在涉及对应领域时再读取：
- 架构与模块边界 -> `docs/ARCHITECTURE.md`（如有）
- 数据库表与迁移规范 -> `docs/DATABASE.md`（如有）
- 发布与回滚预案 -> `docs/DEPLOY.md`（如有）

## 5. 交付证据格式
任务结束时必须汇报：1) 改动文件清单；2) 实际运行的命令与退出码/关键输出；3) 未运行的验证项与遗留风险。
