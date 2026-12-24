# 绿地项目实战案例：我的任务清单（Greenfield Taskboard）

> 状态：**已实测**（`npm run check` 本地通过） | 容器化与 CI：已提供配置（待目标 Docker/Runner 环境演练）

## 1. 环境配置
- Node.js >= 22（零第三方依赖）
- 复制 `.env.example` 为 `.env`（可选，默认 `127.0.0.1:3000`）

## 2. Agent 启动指令（可直接复制）
```text
请先只读检查当前仓库的 package.json、src/server.js 和 test/server.test.js，运行 npm run check 确认基线全部通过。随后在不破坏现有测试的前提下，为任务清单新增“按完成状态过滤（all/active/done）”的查询参数支持，先写失败测试再实现，最后运行 npm run check 输出完整结果。
```

## 3. 基线测试与运行
```bash
npm run check
npm start
```

## 4. 故障修复与回滚演练
- 若误改导致测试失败：运行 `git diff` 定位改动，使用 `git checkout -- src/server.js` 恢复后再重跑 `npm run check`。

## 5. 实际验收标准
- `npm run check` 退出码为 0，4 组测试全通过。
- 访问 `http://127.0.0.1:3000/healthz` 返回 `{"status":"ok"}`。
