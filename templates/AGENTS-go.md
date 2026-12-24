# AGENTS.md（Go 精简模板 · 30～100 行）

## 1. 精确命令
- 下载依赖：`go mod download`
- 本地启动：`go run ./cmd/server`（按项目实际入口调整）
- 静态检查：`go vet ./...`
- 单包测试：`go test -v ./internal/target/...`
- 竞态与乱序全测：`go test -race -shuffle=on -count=1 ./...`

## 2. 边界（Always / Ask First / Never）
- **Always**：先读现状与 `git status`；所有改动必须通过 `go vet` 与 `-race` 测试并贴真实输出。
- **Ask First**：修改数据库迁移、对外接口契约或引入新 `go.mod` 依赖前先确认。
- **Never**：不提交 `.env`/密钥；不强推 `main`；不直连生产；不忽略 `err` 返回值或删减断言。

## 3. 代码约定
- 遵循 Go 惯例：小接口、显式错误包装（`fmt.Errorf("...: %w", err)`）、通过 `gofmt` 保持格式统一。
- 优先复用现有包与工具函数（先删后加），避免提前抽象。

## 4. 按需读取（Progressive Disclosure）
- 规格与进度 -> `spec.md`、`todo.md`
- 跨会话交接 -> `handoff.md`（如有）

## 5. 交付证据
结束时必须报告：1) 改动文件清单；2) 实际运行的命令与原始输出；3) 未运行项与风险。
