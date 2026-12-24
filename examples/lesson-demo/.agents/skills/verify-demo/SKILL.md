---
name: verify-demo
description: Verify the running task-list demo after changes to API, UI, or startup. Use when asked to prove behavior before merging.
---
# 验证练习项目
1. 检查当前目录、Git 状态和 `node -v`，确认使用项目 Node 24。
2. 执行 `npm ci`、`npm run check`；任何失败如实报告。
3. 在独立端口启动应用；请求 `/healthz`，验证响应，再执行用户操作。已安装 Playwright 时运行 `npx playwright test`；否则明确标记浏览器验证未执行，并提供人工操作清单。
4. 记录命令、退出码、SHA、HTTP 响应及可用的截图/trace 路径；不能仅凭代码推断通过。
5. 停止自己创建的服务，不影响已有进程或删除用户数据。
