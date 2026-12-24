---
name: adversarial-review
description: Perform a strict, read-only adversarial code review on the current git diff to catch bugs, security issues, and fake-passing tests.
---

# 独立对抗性审查技能（复制到 .zcode/skills/adversarial-review/SKILL.md）

1. **严格只读**：不得修改任何业务文件或测试文件。
2. 获取当前分支相对主分支的完整 `git diff`，逐文件分析真实风险：
   - 业务逻辑漏洞、空值/并发/重试/超时边界异常；
   - 权限越权、注入风险、敏感信息硬编码或日志泄露；
   - 局部异常未捕获导致拖垮全局；
   - 测试断言缺失或过度 Mock 导致的“假通过”。
3. 每条发现必须附带：**文件路径与行号、复现方式、预期 vs 实际、严重等级（P0/P1/P2）**。
4. 没有复现依据的仅标为“待核查风险”；不要因为主观格式偏好阻塞合并。
