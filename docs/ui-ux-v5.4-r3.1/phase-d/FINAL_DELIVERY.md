# ADE V5.4 R3.1 · 最终交付报告（本地实施与验证）

日期：2026-12-25（Asia/Shanghai）  
仓库：`pwl1987/ade-handbook`  
分支：`design/v5.4-r3.1`  
PR：#2（Draft）  
用户设计审定：`m01393` 原话“组合：接受 B 的首页与 Goal 骨架 + A 的排版/字号变量 + C 的步骤状态标签；不采用暗色主题。”

> **先看结论**：阶段 B 工程实现、阶段 C 内容增强与阶段 D 的本地自动化验证已完成并提交，候选提交的 CI 已成功；另以 Playwright WebKit 27.2 完成 15/15 跨引擎补充检查（非系统 Safari）。2026-12-25 用户 pwl1987 对视觉门作受限裁定：`VISUAL_PARITY_PASS` = `ACCEPT_WITH_LIMITS`（仅限已审定基线视觉一致性；不是最终人工验收通过）。原 90+18 项中的多项仍为 PARTIAL / NOT_RUN，真实第三方授权/模型、系统 Firefox/Safari、独立复核与最终合并发布均未完成或未获授权。请勿将“70/70 本地检查”“WebKit 15/15”“48/48 已审定基线视觉对比”或“CI 成功”写成全部合同通过。

## 1. 门禁与交付结论

| 交付门/项 | 当前结论 | 证据与边界 |
|---|---|---|
| **DESIGN_APPROVED** | **PASS（人工）** | 用户 m01393 明确组合审定；原文、采用/不采用范围见 [`phase-a/APPROVAL.md`](../phase-a/APPROVAL.md) |
| **VISUAL_PARITY_PASS** | **ACCEPT_WITH_LIMITS（仅限已审定基线视觉一致性；不是最终人工验收通过）** | 用户 pwl1987 于 2026-12-25 裁定。范围：已审定基线 48/48、0 差异像素；6 视口 × 8 状态；Chrome 70/70、Playwright WebKit 15/15。基线来自已批准原型与设计变量，不是独立历史基线；不覆盖系统 Safari、Firefox、真实第三方授权/模型。详见 §1.1 与 [`phase-d/README.md`](README.md) §2–3 |
| 已审定基线 vs 当前实际（补充证据） | **已比对：48/48 对、0 差异像素** | 6 视口 × 8 状态；baseline/actual 的 `indexSha256` 不同（见 §1.1 证据清单），**不是同构建重复捕获**；[`visual-parity-report.json`](evidence/visual-parity-report.json) |
| **FUNCTIONAL_PASS** | **PASS（本地自动化范围 70/70）；完整合同 PARTIAL** | 真实 HTTP 正式构建，0 运行时错误；连接相关为本地 mock。原 90+18 项/30 条旅程未逐条重签；[`functional-report.json`](evidence/functional-report.json) |
| 跨引擎补充（WebKit 27.2，本地自动化） | **PASS（15/15；非系统 Safari）** | 同一正式 HTTP 构建；6 视口×5 频道、Goal/schema/导出、搜索、AI/GitHub mock、无 JS 回退；[`cross-browser-report.json`](evidence/cross-browser-report.json) |
| **工程候选 SHA 的 CI** | **PASS** | 最终工程候选 `78200d90ebc49d9678653621f4c737d88d60de35`；GitHub Actions run `51706391269`（`Site & Single-Source Check`，job `verify`）成功：[run](https://github.com/pwl1987/ade-handbook/actions/runs/51706391269)。初版工程候选 `cd87685` 的 run `51704001067` 也成功 |
| **独立复核** | **PENDING（待定）** | 尚未指定独立 Reviewer/签署，不写“已复核”。此前独立代理只读复核仅为整改参考，不构成最终独立复核，见 §6 |
| **用户最终批准合并/发布** | **NO-GO** | 用户 pwl1987 于 2026-12-25 明确不批准合并 main、GitHub Pages 发布、创建 Release、部署；PR #2 保持 Draft（可转 Ready 供评审，但不合并） |

### 1.1 人工验收门正式裁定（签发人：pwl1987；日期：2026-12-25）

1. **受限 VISUAL_PARITY_PASS（ACCEPT_WITH_LIMITS，仅限已审定基线视觉一致性）**：已审定基线 48/48、0 差异像素；6 视口 × 8 状态；Chrome 70/70、Playwright WebKit 15/15。基线来自已批准原型与设计变量，不是独立历史基线；不覆盖系统 Safari、Firefox、真实第三方授权/模型环境。**不写成最终人工验收通过，不写成无限制 PASS。**
2. **Safari / Firefox / 真实第三方**：系统 Safari = `NOT_RUN`（原因：“需开启系统远程自动化，未改系统设置”）；Firefox 162.0.1 = `NOT_RUN`（原因：“本机 profile 错误 Could not find profile folder，未安装/修复环境”）；真实第三方授权与模型环境 = `NOT_RUN`（原因：“未授权、未联网、未配置凭据”）。本轮不要求补做；这些 NOT_RUN 阻塞生产发布，不阻塞设计/实现候选结论。
3. **合并与发布**：不批准合并 main；不批准 GitHub Pages 发布；不批准创建 Release；不批准部署。PR #2 保持 Draft；如需要可转 Ready 供评审，但不合并。**生产发布仍 NO-GO。**

**48/48 证据清单**：清单来源为 `phase-d/visual/baseline/manifest.json` 与 `phase-d/visual/actual/manifest.json`（各 48 张，6 视口 × 8 状态）；截图位于 `phase-d/visual/baseline/` 与 `phase-d/visual/actual/`；差异报告为 `phase-d/evidence/visual-parity-report.json`（48/48 对、0 changed pixels）；修复前旧缺陷的 24 张差异图与 `phase-d/evidence/visual-diff-before-overflow-fix.json` 保留。零差异时 `diffImage` 为 null，不生成新差异图。

**基线生成方式与指纹**：在本地 HTTP 正式构建上，用 `phase-d/tests/capture-visual.mjs baseline` / `actual` 以 Chrome headless CDP 捕获，再由 `phase-d/tests/visual-diff.py` 比较。`baselineProvenance` 记录：阶段 A 用户组合审定没有单一组合原型文件，阶段 B 将“B 骨架 + A 排版/字号 + C 步骤状态标签、浅色唯一主题”的正式实现冻结为组合参考基线；不是独立历史基线，也不替代最终人工验收。manifest 指纹：基线 `indexSha256=5d6237678134548bf05d0a0f95875bfd57e3e3addf89e0411718cfb032cff383`（`gitHead=9d2e5f0...`），实际 `indexSha256=1c8d17801d5352427c0c03d74329e5bc6f15b0d0b56c89d1ef870b534219f04b`（`gitHead=4cfd609...`）；当前 `index.html` 为 `1c8d178...`，与 actual 一致。`gitHead` 是捕获时 HEAD 标签，`indexSha256` 才是构建指纹。**两者不是同构建重复捕获**，因此不再沿用“同构建重复捕获一致性”的表述；48/48 是已审定组合参考基线与当前正式构建的视觉对比结果。

## 2. 用户审定组合与实现落点

## 2. 用户审定组合与实现落点

- **B 首页与 Goal 骨架**：五频道首页任务入口、需求发现到 Goal 的路径、Goal 工作台字段/缺口/实时预览/导出。
- **A 排版/字号变量**：暖纸浅色令牌、正文尺度与可持久化阅读字号。
- **C 步骤状态标签**：需求发现/Goal 的「未确认 / 已确认 / 未签发」等步骤状态与摘要表达。
- **未采用**：暗色主题。正式页面只保留浅色主题。

实现真源：`scripts/r31/design.css`、`scripts/r31/shell.html`、`scripts/r31/app.js`、`scripts/r31/goal-builder.js`、`scripts/r31/questions.json`、`scripts/r31/integrate.mjs`。`scripts/build.mjs` 调用 `integrateIndexHtml(generateIndexHtml(...), sources)` 生成 `index.html`；没有手改生成产物作为长期方案。详见 [`phase-b/README.md`](../phase-b/README.md)。

## 3. 工程、内容与保留范围

- 阶段 B：保留五频道、23 个 section 路由（5 频道 + 18 旧 `sec-*`）与旧别名；静态 GitHub Pages、无 AI 基础能力、禁用 JavaScript 时旧内容回退保持；未新增 npm 依赖或框架。
- 四种连接模式、确定性 Goal（`schemaVersion 1.0`，`status: DRAFT`）、统一 JSON Schema/合同校验、GitHub 只读授权、OpenAI 兼容 API、知识来源与失败降级路径已实现；连接类端到端使用本地 mock，不冒充真实第三方。
- 阶段 C：解法 95 → 97（新增 `ui-10`、`ui-11`，增强 `ui-02`、`ui-04`、`ui-07`）；章节 46、术语 58 字节未变；原有 ID 无删除/重复。五项八要素（适用/不适用/可复制提示词/操作/输出物/验收/失败路径/来源）均非空；没有复制外部原文、未安装第三方 Skill、未外发项目数据。详见 [`phase-c/CONTENT_ENHANCEMENT.md`](../phase-c/CONTENT_ENHANCEMENT.md)。
- 旧 18 个 `sec-*` 路由和旧别名均保留；无 JS 测试显示旧内容可读、增强层隐藏，`ui-10` 也在静态内容中。

## 4. 真实产品测试证据与限制

**环境与入口**：macOS 27.0.1、Node v26.13.0、Google Chrome 159.0.8154.113（headless CDP）；本地 HTTP `http://127.0.0.1:4174/` 提供正式构建，不是 `file://`，不是独立原型 HTML。补充检查使用 Playwright WebKit 27.2 headless（不是系统 Safari）；Firefox 162.0.1 启动失败，系统 Safari 27.0.1 未开启远程自动化。

**视觉回归**：

- 视口：1440×980、1280×900、1024×800、390×844、360×800、320×700；每视口 8 个状态，共 48 对。
- 阈值：单通道差 `>2/255` 计变化；变化像素比例 `≤0.0001`；平均绝对通道差 `≤0.02`；依据记录在报告 `thresholds.justification`。
- 缺陷修复留档：修复前基线 vs 修复后实际为 **24/48 失败**，全部是 320/360/390 移动视口的长 URL 横向溢出；在 `scripts/r31/design.css` 给 legacy 文本补 `overflow-wrap:anywhere` 后修复。旧基线与 24 张差异图保留在 `phase-d/visual/baseline-v1-before-mobile-overflow-fix/`、`phase-d/visual/diff-v1-before-overflow-fix/`，没有为消除失败篡改旧基线。
- 修复后重新冻结「组合参考实现」基线；48 对 0 差异是已审定组合参考基线与当前正式构建的视觉对比，**不是同构建重复捕获，也不等于最终人工验收通过**。用户 pwl1987 于 2026-12-25 受限接受为 `ACCEPT_WITH_LIMITS`（仅限已审定基线视觉一致性）；基线来自已批准原型与设计变量，不是独立历史基线，不覆盖系统 Safari、Firefox、真实第三方。

**功能与用户旅程**（本地自动化）：

- `functional-report.json`：**70/70 PASS，0 failed，0 runtime errors**；23 个路由 ID × 6 视口可达且无横向溢出；720×490 等效 200% 缩放五频道无溢出。
- 覆盖：五频道、97 解法/58 术语/46 章、同页链接、旧别名、四题需求发现（原话/未知/约束→可编辑简报）、Goal 刷新恢复/确定性/schema/合同/复制与 JSON+Markdown 下载、`Ctrl+K`/`/`/Escape/Enter/Tab`、XSS 转义、字号持久化、四连接模式、AI 端点安全、未授权不外发、500/429 保留、401 清会话、GitHub 只读 GET 与固定 SHA、403 不猜 SHA、撤销、离线降级/恢复、无 JS 回退。
- 下载断言已加强：Chrome 未把文件落到磁盘时直接 FAIL；复跑 70/70 通过。
- **严格区分**：`mode` 为“真实 HTTP 本地构建 + 本地 mock AI + 页面内 mock GitHub 只读”，`mockCalls` 9 次；没有真实 GitHub 私库/账号授权、没有真实 OpenAI 兼容服务/收费模型调用、没有外部数据外发。
- 跨引擎补充：[`cross-browser-report.json`](evidence/cross-browser-report.json) 记录 WebKit 27.2 **15/15 PASS、0 failed、1 NOT_RUN**（Firefox 启动失败）。覆盖 6 视口×5 频道无横向溢出、12 个旧别名、四题需求发现→Goal、DRAFT/schema/contract/确定性、JSON+MD 下载、`Meta+K` 搜索与焦点归还、AI 成功/撤销/500 清凭据、GitHub 只读 GET 与 SHA、无 JS 回退、0 未捕获运行时错误。预期 mock 500 的网络 console 错误与未捕获 JS 错误分开记录。**此结果不等同系统 Safari、Firefox 或人工验收。**

详见 [`phase-d/README.md`](README.md) 与 [`phase-d/evidence/`](evidence/)。

## 5. 未通过项、未运行项与残余缺陷

### 5.1 未通过 / 未运行 / 阻塞

| 项 | 状态 | 原因或影响 |
|---|---|---|
| 已审定基线视觉一致性（`VISUAL_PARITY_PASS`） | **ACCEPT_WITH_LIMITS（仅已审定基线视觉一致性；非最终人工验收）** | 用户 pwl1987 2026-12-25 裁定：48/48、0 差异像素；6 视口 × 8 状态；Chrome 70/70、Playwright WebKit 15/15；基线来自已批准原型与设计变量，不是独立历史基线；不覆盖系统 Safari、Firefox、真实第三方。详见 §1.1 |
| 真实 GitHub 账号/私库 OAuth 与真实 API 端到端 | **NOT_RUN** | 未授权、未联网、未配置凭据；无用户授权凭证与私库访问；仅本地 mock 验证协议边界 |
| 真实 OpenAI 兼容 API、真实模型/计费与外发同意端到端 | **NOT_RUN** | 未授权、未联网、未配置凭据；未调用真实模型或外部服务 |
| 系统 Firefox / Safari 真实回归 | **NOT_RUN** | 系统 Safari：需开启系统远程自动化，未改系统设置；Firefox 162.0.1：本机 profile 错误 `Could not find profile folder.`，未安装/修复环境。WebKit 27.2 是 Playwright headless 的 Safari 同引擎内核，不是系统 Safari；不得写成系统 Firefox/Safari 已通过 |
| 人工屏幕阅读器、真实用户探索性测试、独立人工验收 | **NOT_RUN / PENDING** | 自动断言与独立代理复核不能替代人工；用户裁定明确“不写成最终人工验收通过” |
| 独立复核 | **PENDING（待定）** | 尚未指定独立 Reviewer/签署，不写“已复核”；此前独立代理只读复核仅为整改参考，见 §6 |
| 原 90 项 + 新增 18 项全部逐条重签、30 条旅程 J01–J30、97 条提示词真实宿主逐条效果 | **PARTIAL / NOT_RUN** | 本轮 70 项自动化不是原 108 项全量通过；详见 [`ACCEPTANCE_MATRIX_UPDATE.md`](ACCEPTANCE_MATRIX_UPDATE.md) §2–3 |
| 最终合并 main、Pages 部署、Release、部署 | **NO-GO / 未执行** | 用户 pwl1987 2026-12-25 明确不批准；PR #2 保持 Draft（可转 Ready 供评审，但不合并） |
| 真实第三方内容/来源抓取与许可审计、第三方 Skill 安装 | **NOT_RUN** | 来源仅记录与方法依据；未安装任何第三方 Skill |

### 5.2 缺陷清单

- **已修复（高影响真实产品缺陷）**：移动端 320/360/390 长 URL 导致横向溢出；旧基线 24/48 失败，修复后全部 6 视口无溢出，旧基线与差异图保留。
- **已修复（测试健壮性）**：下载断言原先在文件未落盘时仍可能通过；已改为必须落盘并逐字节比对，复跑 70/70。
- **已修复（交付/文档）**：视觉门禁夸大、阶段 A `GOAL_ACCEPTANCE_ADDENDUM.md` 过期且自称当前快照、缺失最终交付文件、复跑命令缺 HTTP 服务步骤、引用不存在的 `visual/diff/` 目录；均已按独立复核意见整改。
- **已修复（安全收尾）**：AI 连接验证失败（如 `/v1/models` 返回 500）时，此前只置 `connected=false`，旧 session 密钥仍留在 `sessionStorage`。现已在失败分支同步清除内存密钥、session 密钥、外发同意和表单输入，保留 Goal 草稿；回归断言覆盖并通过。
- **已修复（跨引擎测试健壮性）**：初版把预期 mock 500 的网络 console 错误误计为“未捕获运行时错误”；现区分 `pageerror`/非网络 console 与预期网络错误，WebKit 复跑 15/15。Firefox 启动失败保留为 `NOT_RUN`，不冒充通过。
- 在本轮已覆盖范围内未发现其他未关闭的高/中严重度功能或视觉缺陷；覆盖外项目不得据此推定通过。

## 6. 独立复核状态与此前只读复核（参考）

**正式独立复核状态：PENDING（待定）。** 尚未指定独立 Reviewer，未填复核日期/签名，不写“已复核”。以下为此前一次独立代理只读复核的整改参考，基线为 `cd87685`/`d900731`，不构成最终独立复核签署，也未覆盖后续安全收尾、跨引擎提交和 2026-12-25 人工裁定。

此前独立代理只读复核了候选提交、临时副本重建与复跑、内容/Goal 校验、真实 Chrome 测试、48 对截图复算，并核对文档一致性；在 `/tmp` 临时副本复跑，不修改工作区。当时结论：**PASS_WITH_LIMITS**。主要发现与整改：

1. **高 — 视觉门禁口径**：将“同构建重复捕获一致”误呈现为 `VISUAL_PARITY_PASS`；当时已把门禁降级为 **NOT_ACHIEVED / 待人工审定**，并把“回归稳定性 PASS”拆为补充证据。2026-12-25 用户 pwl1987 受限裁定后，当前门为 **ACCEPT_WITH_LIMITS（仅限已审定基线视觉一致性）**。
2. **高 — 过期阶段 A 快照**：`phase-a/GOAL_ACCEPTANCE_ADDENDUM.md` 仍称 B/C/D NOT_STARTED；已加历史快照说明并指向当前矩阵。
3. **高 — 缺失最终交付文件**：本文件已创建，修复 6 处断链。
4. **中 — 复跑步骤缺失**：`phase-d/README.md` 与 `phase-b/README.md` 已补本地 HTTP 服务启动步骤。
5. **中 — 不存在的 `visual/diff/` 引用**：已更正为零差异不生成 diff 图，旧缺陷 24 张差异图位于 `visual/diff-v1-before-overflow-fix/`。
6. **低 — 下载断言与 AI 重连失败残留密钥**：下载断言已修正；AI 连接失败残留密钥随后也在 `78200d9` 中修复并加回归断言（见 §5.2）。

**2026-12-25 记录校正**：核对 manifest 发现 baseline `indexSha256=5d62...` 与 actual `indexSha256=1c8d...` 不同，此前“同构建重复捕获”的表述不准确；现已按事实写为“已审定组合参考基线 vs 当前正式构建”的 48 对比较，0 差异像素结论不变。该比较不是独立历史基线，也不是最终人工验收通过。

**整改后复检（独立代理，只读，基线 `d900731`）**：结论仍为 **PASS_WITH_LIMITS**；上述高/中严重度文档与证据口径问题均已关闭，`index.html`、`content/`、`scripts/build.mjs`、`scripts/r31/` 相对 `cd87685` 当时未变。复检另指出两处低风险：README 对截图脚本的注释不准确（已在 `4cfd609` 更正）；下载等待 3 秒偶发不足（已延长至 10 秒并复跑 70/70）。AI 重连失败残留旧 session 密钥随后也在 `78200d9` 修复并加回归断言；该安全收尾未再送独立代理复检，但已重跑 `node scripts/verify.mjs` 7 门、正式 HTTP 功能检查 70/70 与 48/48 视觉回归。该次复检仅为整改参考，不是当前正式独立复核（正式独立复核仍 PENDING），也不等同人工验收。

**独立复核不等同人工验收，也不替代用户最终批准。**

## 7. 交付物索引

- 阶段 A 审定记录与原文：[`phase-a/APPROVAL.md`](../phase-a/APPROVAL.md)
- 阶段 B 工程实现：[`phase-b/README.md`](../phase-b/README.md)
- 阶段 C 内容增强：[`phase-c/CONTENT_ENHANCEMENT.md`](../phase-c/CONTENT_ENHANCEMENT.md)
- 阶段 D 真实构建测试：[`phase-d/README.md`](README.md)
- 逐项诚实对账：[`phase-d/ACCEPTANCE_MATRIX_UPDATE.md`](ACCEPTANCE_MATRIX_UPDATE.md)
- 原完整验收矩阵（保留 90+18 项）：[`ADE-V5.4-R3.1-验收矩阵.md`](../ADE-V5.4-R3.1-验收矩阵.md)
- 原完整 Goal 合同（含 2026-12-25 状态更新）：[`ADE-V5.4-R3.1-增量Goal合同.md`](../ADE-V5.4-R3.1-增量Goal合同.md)
- 功能证据：[`phase-d/evidence/functional-report.json`](evidence/functional-report.json)
- 跨引擎补充证据：[`phase-d/evidence/cross-browser-report.json`](evidence/cross-browser-report.json)
- 视觉回归证据：[`phase-d/evidence/visual-parity-report.json`](evidence/visual-parity-report.json)
- 视觉基线/实际清单：[`phase-d/visual/baseline/manifest.json`](visual/baseline/manifest.json)、[`phase-d/visual/actual/manifest.json`](visual/actual/manifest.json)
- 修复前缺陷差异报告：[`phase-d/evidence/visual-diff-before-overflow-fix.json`](evidence/visual-diff-before-overflow-fix.json)
- 测试脚本：[`phase-d/tests/verify-formal.mjs`](tests/verify-formal.mjs)、[`phase-d/tests/verify-cross-browser.mjs`](tests/verify-cross-browser.mjs)、[`phase-d/tests/capture-visual.mjs`](tests/capture-visual.mjs)、[`phase-d/tests/visual-diff.py`](tests/visual-diff.py)

## 8. 下一步与授权边界

1. 2026-12-25 用户 pwl1987 已作人工验收门受限裁定：视觉一致性 `ACCEPT_WITH_LIMITS`（仅限已审定基线视觉一致性）；系统 Safari/Firefox、真实第三方授权/模型仍 `NOT_RUN`；独立复核仍 `PENDING`。本裁定不是最终人工验收通过。
2. 生产发布仍 **NO-GO**：不批准合并 main、GitHub Pages 发布、创建 Release、部署。PR #2 保持 Draft；如需要可转 Ready 供评审，但不合并。
3. 如需关闭真实第三方/私库/模型门或系统浏览器门，需用户另行授权/提供可控环境与凭证；本轮没有使用或请求真实密钥。
4. 最终工程候选 `78200d9` 的 CI 已成功（run `51706391269`）；当前记录基线 HEAD `8bb6604` 的 CI 已成功（run `51708066198`）。后续记录类文档提交如再触发 CI，以 PR 页面该 SHA 的检查结果为准，不用旧 SHA 的结果冒充新 SHA。
5. 本次记录更新只修改记录文档，不修改代码、原型、content、schema、zip、CI 或 workflow；在用户确认前不 commit、不 push。
