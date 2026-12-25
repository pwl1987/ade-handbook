# ADE V5.4 R3.1 · 阶段 B/C/D 验收矩阵更新（2026-12-25）

> 本文件是增量状态对账，不删除、不替换 [原始验收矩阵](../ADE-V5.4-R3.1-验收矩阵.md) 中的原 90 项 + 新增 18 项。原表开头与“设计检查”列是 2026-12-24 阶段 A 历史快照；2026-12-25 已获得用户组合审定并完成阶段 B/C/D 的本地实施与实测。用户 pwl1987 于 2026-12-25 对视觉门作 `ACCEPT_WITH_LIMITS` 受限裁定（仅限已审定基线视觉一致性；不是最终人工验收通过）。系统 Safari/Firefox、真实第三方 `NOT_RUN`；独立复核 `PENDING`；生产发布 `NO-GO`。**仍不得把未执行项写成通过。**

## 1. 门禁快照

| 交付门 | 当前结论 | 证据 / 边界 |
|---|---|---|
| **DESIGN_APPROVED** | **PASS（人工）** | 用户 m01393：“组合：接受 B 的首页与 Goal 骨架 + A 的排版/字号变量 + C 的步骤状态标签；不采用暗色主题。”见 [`phase-a/APPROVAL.md`](../phase-a/APPROVAL.md) |
| **VISUAL_PARITY_PASS** | **ACCEPT_WITH_LIMITS（仅限已审定基线视觉一致性；不是最终人工验收通过）** | 用户 pwl1987 2026-12-25 裁定。范围：48/48、0 差异像素；6 视口 × 8 状态；Chrome 70/70、Playwright WebKit 15/15。基线来自已批准原型与设计变量，不是独立历史基线；不覆盖系统 Safari、Firefox、真实第三方授权/模型。详见 §1.1 与 [`phase-d/README.md`](../phase-d/README.md) §2–3 |
| 已审定基线 vs 当前实际（补充证据） | **已比对：48/48 对、0 差异像素** | baseline/actual 的 `indexSha256` 不同，**不是同构建重复捕获**；[`visual-parity-report.json`](../phase-d/evidence/visual-parity-report.json) |
| **FUNCTIONAL_PASS（本地自动化）** | **PASS（本地范围）** | [`phase-d/evidence/functional-report.json`](../phase-d/evidence/functional-report.json)：70/70；23 路由 × 6 视口；0 运行时错误；连接相关为本地 mock。另 [`cross-browser-report.json`](../phase-d/evidence/cross-browser-report.json)：Playwright WebKit 27.2 15/15（非系统 Safari）。真实第三方授权、私库、真实模型、系统 Firefox/Safari 与人工测试为 NOT_RUN/BLOCKED（见 §4） |
| **工程候选 SHA 的 CI** | **PASS** | 最终工程候选 `78200d90ebc49d9678653621f4c737d88d60de35` 的 GitHub Actions run `51706391269`（`Site & Single-Source Check`，job `verify`）成功；本地 `node scripts/verify.mjs` 7 门通过；详见 [`FINAL_DELIVERY.md`](FINAL_DELIVERY.md) |
| **独立复核** | **PENDING（待定）** | 尚未指定独立 Reviewer/签署；不写“已复核”。此前独立代理只读复核仅为整改参考，见 [`FINAL_DELIVERY.md`](FINAL_DELIVERY.md) §6 |
| **用户最终批准合并/发布** | **NO-GO** | 用户 pwl1987 2026-12-25 明确不批准合并 main、GitHub Pages 发布、创建 Release、部署；PR #2 保持 Draft（可转 Ready 供评审，但不合并） |

### 1.1 用户人工验收门裁定（pwl1987，2026-12-25）

- 签发人：pwl1987；日期：2026-12-25。
- **视觉**：`VISUAL_PARITY_PASS` = `ACCEPT_WITH_LIMITS`（仅限已审定基线视觉一致性）。范围：48/48、0 差异像素；6 视口 × 8 状态；Chrome 70/70、Playwright WebKit 15/15。基线来自已批准原型与设计变量，不是独立历史基线；不覆盖系统 Safari、Firefox、真实第三方授权/模型；**不是最终人工验收通过，不写成无限制 PASS**。
- **Safari / Firefox / 真实第三方**：系统 Safari = `NOT_RUN`（原因：“需开启系统远程自动化，未改系统设置”）；Firefox 162.0.1 = `NOT_RUN`（原因：“本机 profile 错误 Could not find profile folder，未安装/修复环境”）；真实第三方授权与模型环境 = `NOT_RUN`（原因：“未授权、未联网、未配置凭据”）。本轮不要求补做；这些 NOT_RUN 阻塞生产发布，不阻塞设计/实现候选结论。
- **合并与发布**：不批准合并 main；不批准 GitHub Pages 发布；不批准创建 Release；不批准部署。PR #2 保持 Draft；如需要可转 Ready 供评审，但不合并。**生产发布仍 NO-GO。**
- **独立复核**：`PENDING`（待定）；不填 Reviewer、不写“已复核”。
- **48/48 证据与基线生成方式**：清单来源为 `phase-d/visual/baseline/manifest.json` 与 `phase-d/visual/actual/manifest.json`（各 48 张，6 视口 × 8 状态）；截图在 `phase-d/visual/baseline/` 与 `phase-d/visual/actual/`；差异报告 `phase-d/evidence/visual-parity-report.json`（48/48 对、0 changed pixels）；旧缺陷 24 张差异图与 `visual-diff-before-overflow-fix.json` 保留。基线由本地 HTTP 正式构建在 Chrome headless CDP 捕获（`capture-visual.mjs`），再由 `visual-diff.py` 比较；阶段 A 没有单一组合原型文件，阶段 B 将“B 骨架 + A 排版/字号 + C 步骤状态标签、浅色唯一主题”的正式实现冻结为组合参考基线。manifest 指纹：baseline `indexSha256=5d623767...`（`gitHead=9d2e5f0...`），actual `indexSha256=1c8d1780...`（`gitHead=4cfd609...`），当前 `index.html` 与 actual 一致；`gitHead` 是捕获时 HEAD 标签，`indexSha256` 才是构建指纹；**两者不是同一构建**，所以此处记录为已审定基线 vs 当前实际，而不是“同构建重复捕获”。

## 2. 新增 18 项逐条对账（当前诚实状态）

| ID | 本轮可观察证据 | 当前状态 | 未满足/限制 |
|---|---|---|---|
| R31-P0-01 真源/版本 | `node scripts/verify.mjs` 7 门通过；`scripts/build.mjs` 单入口；97 解法/46 章/58 术语；ID 无删除 | **PASS** | 原 108 行历史状态未逐条重签 |
| R31-P0-02 四模式 | `functional-report.json`：basic/ai/github/smart、离线、未授权、撤销、失败回基础 | **PASS（本地 mock）** | 真实 OAuth/API/私库 NOT_RUN |
| R31-P0-03 基础 Goal | 无 AI/GH 的基础模式可生成确定性 DRAFT；四题需求简报交接 Goal；刷新保留 | **PASS** | 真实用户可用性未人工测试 |
| R31-P0-04 Schema | 示例 Goal 通过 `validateGoalSchema` 与 `validateGoalContract`；导出 JSON/MD 与预览一致 | **PARTIAL** | 本轮没有重跑所有非法输入/权限冲突负例；不能写成“完整验证器全部负例通过” |
| R31-P0-05 术语定义 | 58 术语保留；知识库与搜索可达；术语入口检查通过 | **PARTIAL** | 没有重做全量术语定义质量/关联审查 |
| R31-P0-06 完整清单 | 23 路由 × 6 视口可达；旧 ID、旧别名与同页目标存在；97/58 保留 | **PASS（结构/可达性）** | 旧 18 路由的语义内容质量未重新人工审读 |
| R31-P1-07 诊断四段 | 需求发现/Goal 流程已实现，但没有 E01 固定 SHA 诊断、推断引用、未知覆盖的完整四段验收 | **NOT_RUN / PARTIAL** | 本轮未完成该项，不能以新首页替代 |
| R31-P1-08 15 思维方法 | 原内容保留；未做 15 方法逐项适用/不适用/输出/章节/AI 依赖映射验证 | **PARTIAL** | 原内容存在不等于验收通过 |
| R31-P1-09 状态枚举 | Goal `DRAFT`、步骤状态标签、连接状态已实现；四维证据状态协议未集成进新 UI | **PARTIAL** | 全量旧文案迁移与四维共存未做 |
| R31-P1-10 推荐依据 | 首页/需求发现给出下一步；未做“最多 2 备选 + 理由 + 不选其他 + 验收”的逐目标推荐验收 | **PARTIAL** | 推荐逻辑的完整规则未覆盖 |
| R31-P1-11 权限 | 本地 mock 覆盖未授权不外发、同意、撤销、401/403、失败保留草稿；`sessionStorage` 密钥边界 | **PASS（本地 mock）** | 真实 GitHub/私库/模型未验证 |
| R31-P1-12 移动完整 | 6 视口无溢出；23 路由可达；主流程自动化在本地完成 | **PARTIAL** | 未逐条验证移动端所有输入/选择/证据/导出/撤销/异常恢复，未做键盘+200% 的真实全旅程 |
| R31-P2-13 首页减载 | 新首页、五频道、三入口式任务起点；无 339 按钮旧密度 | **PASS** | 真实用户“≤3 次找到动作”未人工测试 |
| R31-P2-14 场景去重 | 原 15 场景/14 guidance/8 阶段保留 | **PARTIAL** | 未做去重或按困惑优先重排；不得声称完成 |
| R31-P2-15 章节卡 | 46 章内容与旧页面保留 | **PARTIAL** | 未做统一章节卡字段/组件验收 |
| R31-P2-16 来源影响 | 内容来源保留；新增内容带来源；未做来源停用/影响映射的正式 UI 验收 | **PARTIAL** | 真实来源未重新抓取/审计 |
| R31-P2-17 退出条件 | 基础模式可无 AI/GH 使用，Goal 可导出；未实现三档复杂度完整路由与退出验收 | **PARTIAL** | 不能把基础模式可用当作全部退出条件通过 |
| R31-P2-18 人工决策 | 设计由用户明确审定；Goal 为 DRAFT，人工确认不签发；最终合并/发布待用户批准 | **PASS（本轮范围）** | 生产/发布动作未实现也未授权 |

### 2.1 内容对账（2026-12-25 当前）

- 当前真源：`content/solutions.json` = **97** 条，`content/chapters.json` = **46** 章，`content/glossary.json` = **58** 个术语。
- 变更来源：阶段 C 内容增强新增 `ui-10`、`ui-11`，并增强 `ui-02`、`ui-04`、`ui-07`；原有 95 条解法 ID、章节 ID 与术语均保留，无删除/重命名。详见 [`phase-c/CONTENT_ENHANCEMENT.md`](../phase-c/CONTENT_ENHANCEMENT.md) 与 [`phase-a/CONTENT_RECONCILIATION.md`](../phase-a/CONTENT_RECONCILIATION.md)（阶段 A 95 条快照 + 当前计数说明）。
- 注：`docs/ui-ux-v5.4-r3.1/content/` 是阶段 A 只读快照（95 条），不是当前真源，也不在本次记录更新中修改。

## 3. 原 90 项 / 30 旅程 / 108 行

- 原 90 项全文、原 30 条用户旅程 J01–J30 与原 108 行历史状态**保留在原始矩阵与历史记录中**；本轮没有逐条重签 108 行，因此不能宣称原 108 行全部通过。
- 本轮 70 项自动化主要覆盖五频道、路由/视口、需求发现、Goal、搜索/键盘、连接模式（mock）、离线/撤销/恢复、无 JS 回退与导出；不能覆盖原矩阵中所有内容治理、诊断、证据状态、真实接口与人工验收条款。
- 任何本轮未执行的项保持 **PARTIAL / NOT_RUN / BLOCKED**，不是 PASS。详见 [`phase-d/README.md`](../phase-d/README.md) §5。

## 4. 未通过项 / 缺陷 / 阻塞

| 项 | 状态 | 说明 |
|---|---|---|
| 已审定基线视觉一致性（`VISUAL_PARITY_PASS`） | **ACCEPT_WITH_LIMITS（仅已审定基线视觉一致性；非最终人工验收）** | 用户 pwl1987 2026-12-25 裁定：48/48、0 差异像素；6 视口 × 8 状态；Chrome 70/70、Playwright WebKit 15/15；基线来自已批准原型与设计变量，不是独立历史基线；不覆盖系统 Safari、Firefox、真实第三方 |
| 真实 GitHub 只读授权、真实私库端到端 | **NOT_RUN** | 未授权、未联网、未配置凭据；无授权凭证与私库访问；只用本地 mock 验证协议边界 |
| 真实 OpenAI 兼容 API 与真实外发同意 | **NOT_RUN** | 未授权、未联网、未配置凭据；未调用真实模型或外部服务 |
| 跨引擎补充（Playwright WebKit 27.2） | **PASS（本地自动化 15/15）** | 同一正式 HTTP 构建；6 视口×5 频道、Goal/schema/导出、搜索、AI/GitHub mock、无 JS 回退；[`cross-browser-report.json`](../phase-d/evidence/cross-browser-report.json)。**不是系统 Safari，也不替代真实浏览器人工验收** |
| 系统 Firefox / Safari 真实回归 | **NOT_RUN** | 系统 Safari：需开启系统远程自动化，未改系统设置；Firefox 162.0.1：本机 profile 错误 `Could not find profile folder`，未安装/修复环境；不得写成系统 Firefox/Safari 已通过 |
| 人工屏幕阅读器、探索性用户测试、独立人工验收 | **NOT_RUN / PENDING** | 自动检查与独立代理复核不能替代人工；用户裁定明确不是最终人工验收通过 |
| 独立复核 | **PENDING（待定）** | 尚未指定独立 Reviewer/签署；不写“已复核” |
| 原 R31-P1-07/P1-08/P1-09/P1-10/P1-12/P2-14/P2-15/P2-16/P2-17 等 | **PARTIAL / NOT_RUN** | 见 §2；不冒充全量通过 |
| 最终合并、Pages 部署、Release、部署 | **NO-GO / 未执行** | 用户 pwl1987 2026-12-25 明确不批准；PR #2 保持 Draft（可转 Ready 供评审，但不合并） |

## 5. 证据索引

- 工程实现：[`phase-b/README.md`](../phase-b/README.md)
- 内容增强：[`phase-c/CONTENT_ENHANCEMENT.md`](../phase-c/CONTENT_ENHANCEMENT.md)
- 阶段 D 测试：[`phase-d/README.md`](../phase-d/README.md)、[`phase-d/evidence/functional-report.json`](../phase-d/evidence/functional-report.json)、[`phase-d/evidence/visual-parity-report.json`](../phase-d/evidence/visual-parity-report.json)、[`phase-d/evidence/cross-browser-report.json`](../phase-d/evidence/cross-browser-report.json)、[`phase-d/tests/verify-cross-browser.mjs`](../phase-d/tests/verify-cross-browser.mjs)
- 视觉基线/实际清单：[`phase-d/visual/baseline/manifest.json`](../phase-d/visual/baseline/manifest.json)、[`phase-d/visual/actual/manifest.json`](../phase-d/visual/actual/manifest.json)
- 最终交付与候选 SHA：[`phase-d/FINAL_DELIVERY.md`](FINAL_DELIVERY.md)
