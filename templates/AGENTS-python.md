# AGENTS.md（Python / uv 精简模板 · 30～100 行）

## 1. 精确命令
- 同步环境：`uv sync --frozen`
- 本地启动：`uv run uvicorn app.main:app --reload`（按项目实际入口调整）
- 静态检查：`uv run ruff check .`
- 单文件测试：`uv run pytest tests/test_target.py -q`
- 乱序全量测试：`uv run pytest --random-order -q`

## 2. 边界（Always / Ask First / Never）
- **Always**：使用 `uv` 隔离环境，不污染系统 Python；先读现状与 `git status`；修 Bug 先写失败测试复现。
- **Ask First**：修改数据模型迁移、公开接口契约或新增依赖前先确认。
- **Never**：不提交 `.env` 与 `.venv/`；不强推 `main`；不直连生产；不通过过度 Mock 或吞异常绕过失败。

## 3. 代码与安全约定
- 优先使用标准库与现有模块（先删后加）；SQL 一律参数化查询，禁止字符串拼接。
- 格式与 Lint 交给 `ruff` 强制执行，不在文字规则里写缩进/空格规范。

## 4. 按需读取（Progressive Disclosure）
- 规格与进度 -> `spec.md`、`todo.md`
- 跨会话交接 -> `handoff.md`（如有）

## 5. 交付证据
结束时必须报告：1) 改动文件清单；2) 实际运行的命令与原始输出；3) 未运行项与风险。
