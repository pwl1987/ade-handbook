# AGENTS.md（通用渐进式披露模板 · 控制在 30～100 行）

> 将本文件放到项目根目录（ZCode / mCode / DeepSeek Harness / pi 均支持读取）。语言专属模板见 `templates/AGENTS-{node,python,go}.md`。请将 `<>` 替换为实际命令。

## 1. 精确命令（Commands First）
- 安装依赖：`<npm ci / uv sync --frozen / go mod download>`
- 本地启动：`<npm run dev>`
- 静态与类型检查：`<npm run typecheck && npm run lint>`
- 单元测试（单文件）：`<npm test -- path/to/file>`
- 全量验收：`<npm run check>`

## 2. 边界（Always / Ask First / Never）
- **Always（必做）**：先读现状与 `git status` 再动手；行为改动先补测试；结束前真实运行验证命令并贴出原始输出。
- **Ask First（先确认）**：修改数据库表结构、公开 API 契约、新增第三方依赖或跨 3+ 模块重构前先确认。
- **Never（红线）**：绝不提交 `.env` 或真实密钥；绝不强推 `main`；绝不直连生产；绝不通过过度 Mock 或删除断言制造测试“假通过”。

## 3. 代码约定（只写 Linter 管不到的部分）
- 优先复用现有工具与模块（先删后加），禁止只用一次的过度抽象。
- 语法风格交由项目 Linter/Formatter 强制执行，不在文字规则里写格式细则。
- 局部模块出错必须做好降级隔离，不得拖垮全局。

## 4. 按需读取文档（Progressive Disclosure）
- 规格与切片进度 -> `spec.md`、`todo.md`
- 跨会话交接 -> `handoff.md`（如有）

## 5. 交付证据
任务结束时必须汇报：1) 改动文件清单；2) 实际运行的命令与原始输出；3) 未运行项与遗留风险。
