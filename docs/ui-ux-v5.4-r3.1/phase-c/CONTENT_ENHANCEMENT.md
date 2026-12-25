# ADE V5.4 R3.1 · 阶段 C：ADE 内容增强与对账

> **状态：已执行（2026-12-25）。** 95 → 97 条解法；46 章、58 术语不变；所有原 ID 保留。
> 本轮只增强已有内容并新增两个有独立价值的解法，不复制外部实践原文，不安装第三方技能，不外发项目数据。

## 1. 结果摘要

| 内容 | 阶段 A 快照 | 阶段 C 后 | 对账 |
|---|---:|---:|---|
| 解法（`content/solutions.json`） | 95 | **97** | 新增 `ui-10`、`ui-11`；未删除、未重编号、无重复 ID |
| 章节（`content/chapters.json`） | 46 | **46** | 字节哈希未变 |
| 术语（`content/glossary.json`） | 58 | **58** | 字节哈希未变 |
| 增强的既有解法 | — | `ui-02`、`ui-04`、`ui-07` | 仅补全新增字段；标题、`prompt`、ID、既有内容不变 |
| 连接政策/模式能力/实践来源 | 原样 | 原样 | 本轮未修改；实践来源机制与来源治理已有资产保留 |

当前 `content/solutions.json` SHA-256：`7947b11301f92415a642b46e44b5df2f65e3e2a200d40de6995d05105b8c5ba6`；`scripts/build.mjs` SHA-256：`a8ec3beaf03626a3275c71673302049231dfab5dc1c087d841be01d9d3e8a016`。

## 2. 增强与新增内容

### 2.1 既有条目增强

- `ui-02`「制作可点击原型并锁定设计基线」：补入 `applicable`、`notApplicable`、`steps`、`acceptance`、`failurePaths`、`sources`，强调候选先于正式 UI、用户审定门与不伪造通过。
- `ui-04`「真实浏览器 UI 测试：不能只看接口返回」：补入同一组八要素，强调正式构建的真实 HTTP、运行态检查与可复现证据。
- `ui-07`「UI 已经开发了什么：对照设计与实测」：补入同一组八要素，强调逐项对照已审定设计与实际产品，不凭截图或口头描述代替。

### 2.2 新增条目

| ID | 标题 | 独立价值 | 主要来源（完整 URL 在 JSON 中） |
|---|---|---|---|
| `ui-10` | 交互式设计探索与人工审定：先出候选再定方向 | 在正式实现前用 2–3 个实质不同的可点击方案探索；把用户审定作为独立授权门，避免把候选探索当实施许可 | pstack · Prototype；pstack · Visual Parity；Anthropic · frontend-design |
| `ui-11` | 运行态视觉回归与探索性用户测试 | 用同一环境/视口/字体/主题/数据/状态比较批准基线，建立差异图与报告；并覆盖真实旅程、键盘、导出、连接失败、权限撤销与离线恢复 | pstack · Visual Parity；verify-this；Anthropic · webapp-testing；Playwright Visual comparisons；NN/g Usability Testing 101 |

两项的 `sources` 分别有 3、5 条；`ui-02/ui-04/ui-07` 分别补到 2、3、3 条。来源仅作方法依据，不把外部原文整段复制入库；公开链接不等于已完成第三方安装或外发授权。

## 3. 八要素覆盖检查

对 `ui-02`、`ui-04`、`ui-07`、`ui-10`、`ui-11` 逐项检查，`applicable`、`notApplicable`、`prompt`、`steps`、`deliverable`、`acceptance`、`failurePaths`、`sources` 均为非空；每项 `steps` 4 条，新增两项 `acceptance` 4 条，`failurePaths` 3 条。`deliverable` 对应“输出物”，`prompt` 可直接复制，`acceptance` 给出验收方法，`failurePaths` 给出失败路径。

```text
ui-02  applicable:1 notApplicable:1 prompt:1 steps:4 deliverable:1 acceptance:3 failurePaths:3 sources:2
ui-04  applicable:1 notApplicable:1 prompt:1 steps:4 deliverable:1 acceptance:3 failurePaths:3 sources:3
ui-07  applicable:1 notApplicable:1 prompt:1 steps:4 deliverable:1 acceptance:3 failurePaths:3 sources:3
ui-10  applicable:1 notApplicable:1 prompt:1 steps:4 deliverable:1 acceptance:4 failurePaths:3 sources:3
ui-11  applicable:1 notApplicable:1 prompt:1 steps:4 deliverable:1 acceptance:4 failurePaths:3 sources:5
```

## 4. 构建与引用

- 增强字段已由 `scripts/build.mjs` 的 `solutionExtraLines` / `solutionExtraHtml` 渲染进正式页面的解法详情与生成 Markdown；这是源驱动的生成，不是手改产物。
- 当前解法/术语动态计数为 97 / 58，`index.html` 已重新生成；旧 18 个路由与旧解法 ID 继续存在。
- 原有内容 ID、章节、术语、连接政策、实践来源未删除；新增 `ui-10`、`ui-11` 未改变旧 ID 或旧链接。

## 5. 未覆盖与边界

- 外部来源的公开发布/许可只做记录与审慎改写，未逐页重新抓取或做法律意见。
- 没有安装任何第三方 Skill；没有调用商业模型或写入外部系统。
- 真实宿主中逐条运行 97 条提示词仍未验证；`testedStatus` 保持原有“待实测/已整理”含义，不能把自动检查当作内容效果实测。
