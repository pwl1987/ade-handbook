---
name: verify-before-merge
description: Run real automated checks, smoke tests, and anti-fake-pass verification before committing or opening a PR.
---

# 合并前真实验证技能（复制到 .zcode/skills/verify-before-merge/SKILL.md）

1. 检查 `git status` 与 `git diff --stat`，确认当前不在 `main` 分支，且无 `.env`、密钥或无关文件混入。
2. 运行项目 `AGENTS.md` 中声明的静态检查、类型检查与自动化测试，如实记录退出码与原始输出。
3. **防假通过核查**：检查本次新增/修改的测试，确认没有为了凑绿而写死返回值、删掉原有断言或过度 Mock 核心逻辑。
4. 启动真实服务或执行真实 CLI 命令，跑通 1 次主流程 + 1 次非法输入边界检查，验证真实行为。
5. 清理自己启动的临时进程，输出简洁的验收证据报告（命令、退出码、改动文件、未运行项与风险）。
