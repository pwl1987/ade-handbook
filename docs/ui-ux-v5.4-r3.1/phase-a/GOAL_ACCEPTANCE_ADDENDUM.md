# ADE V5.4 R3.1 · Goal 与验收矩阵阶段 A 增量记录

> **状态更新（2026-12-25，历史快照说明）**：本文件是 **2026-12-25 08:42 阶段 A 时点**的增量记录，不是当前状态。用户随后已明确组合审定设计，阶段 B/C/D 已执行；当前状态见 [阶段 B/C/D 验收矩阵更新](../phase-d/ACCEPTANCE_MATRIX_UPDATE.md) 与 [最终交付](../phase-d/FINAL_DELIVERY.md)。下文“等待审定 / NOT_STARTED / 未创建 UI-10、UI-11 / 唯一解除点”均为阶段 A 历史文字，已被当前证据取代；原始 90+18 项与全部有效验收要求仍保留。

> 本文件是阶段 A 的**增量增补与状态对账**，不替代、不压缩 [原始增量 Goal 合同](../ADE-V5.4-R3.1-增量Goal合同.md) 或 [原始验收矩阵](../ADE-V5.4-R3.1-验收矩阵.md)，也不改动其中任何“全部有效验收要求”。原始两份文件本轮保持原样。**本文件只作阶段 A 时点快照**；进入阶段 B 后的状态见阶段 B/C/D 报告与更新矩阵。

## 一、Goal 当前状态（截至 2026-12-25 08:42 +08:00）

| 阶段 | 目标 | 当前状态 | 证据/边界 |
|---|---|---|---|
| 基线同步 | 同步 GitHub、核对真实 HEAD/main/PR/CI/工作区写入者 | 已完成只读核对（记录于阶段 A 初始调研与 [baseline/baseline-metrics.json](baseline/baseline-metrics.json)） | 仓库 `pwl1987/ade-handbook`，分支 `design/v5.4-r3.1`，真实 HEAD `67b14f11a74d021e76ec944dcae23706d37dd11e`；PR #2 为现有入口；本阶段未强推/合并/发布 |
| **A 产品设计重新审定** | 启动应用与 R3.1 原型；比较正式与原型；给出 2–3 套可点击实质差异方案；HTML/SVG/真实截图/对比；暂停待审 | **候选已交付；等待用户审定** | [DESIGN_REVIEW.md](DESIGN_REVIEW.md)、[CANDIDATES.md](CANDIDATES.md)、[screenshots/](screenshots/)、[svg/](svg/)；自动化 186/186；DESIGN_APPROVED 未授予 |
| **B 工程实现** | 设计权威/变量/组件统一；build 与 content 单真源；保留静态/无 JS 回退；四连接模式/确定性 Goal/JSON Schema/只读授权/OpenAI 兼容 API/降级 | **NOT_STARTED（被 DESIGN_APPROVED 阻断）** | 只有原合同与后续计划，无正式产品实现或实测通过声明 |
| **C 内容增强** | 核对 95 解法/章节/技能/指令/来源；补/并 UI 运行一致、探索审定、真实验证、自动视觉回归、体验测试；每项完整八要素 | **NOT_STARTED（等待审定与后续授权）** | 95/46/58 等保留；未创建 UI-10/UI-11；仅给差距线索，不改原文 |
| **D 视觉一致性与真实产品测试** | 正式构建真实 HTTP；同环境与已审定原型对比；基线/实际/差分报告；全路由六视口；未批准差异关闭；全旅程/键盘/搜索/导航/表单/选择/导出/连接失败/权限撤销/离线降级与恢复 | **NOT_STARTED（等待 B 与审定设计）** | 阶段 A 只测阶段 A 原型；正式 `VISUAL_PARITY_PASS`/`FUNCTIONAL_PASS` 均 NOT_RUN |
| 验收与最终交付 | 独立输出四门、缺陷/未过项/独立复核、完整设计/内容对账/Goal/矩阵，等待用户批准合并与发布 | **进行中（停在用户设计审定门）** | 本增量文件即当前快照；最终四门报告待后续阶段实际完成再生成 |

## 二、阶段 A 验收项与证据（自检，不等同独立复核）

| ID | 验收条件 | 当前判定 | 证据 |
|---|---|---|---|
| A-01 | 启动现有 R3.1 原型与正式构建并真实测量、截图 | PASS | `baseline/baseline-metrics.json`；`baseline/formal-*.png`、`baseline/prototype-*.png` |
| A-02 | 输出布局、导航、颜色、字号、间距、交互、信息架构、功能差异 | PASS | [DESIGN_REVIEW.md](DESIGN_REVIEW.md) §2（含实测读数与判断） |
| A-03 | 针对首页、需求发现、Goal 提供 2–3 套有实质差异的可点击方案；解决设计不满意、步骤多、选择不完整、密度高 | PASS（三套） | [concepts/](concepts/) 三套 HTML；[CANDIDATES.md](CANDIDATES.md)；186 项交互/状态/响应检查 |
| A-04 | 保留五频道与 R2/R3 全部有效内容，不扩大边界 | PASS | [CONTENT_RECONCILIATION.md](CONTENT_RECONCILIATION.md)；`content/*.json` 哈希不变；18 路由冒烟 |
| A-05 | 桌面、移动端 HTML；可编辑 SVG；真实浏览器截图；方案对比 | PASS | `concepts/*.html`；`svg/concept-*.svg`；`screenshots/` 34 张最终候选截图 + 12 张基线；`CANDIDATES.md` |
| A-06 | 三方案在真实 HTTP 与 Chrome 下交互、键盘、响应式、无脚本回退、导出可验证且不虚报 | PASS（限于原型） | `evidence/verification-report.json`：186 passed / 0 failed / 6 informational；报告 scope 明确“非正式 Phase D、非 DESIGN_APPROVED” |
| A-07 | 用户可拒绝/组合/修改；**完成后暂停并等待审定** | **PENDING（等待用户）** | [APPROVAL.md](APPROVAL.md)；本文件即为暂停记录；未继续 B/C/D |
| A-08 | 设计通过由用户明确授予 `DESIGN_APPROVED` | **PENDING / 未授予** | 用户尚未在本会话给出审定结论；代理不代签 |
| A-09 | 不修改正式生成产物；不安装第三方技能；不外发项目数据；不自动合并/发布 | PASS | 阶段 A 仅新增 `docs/ui-ux-v5.4-r3.1/phase-a/`；原型无外部请求/无 API 调用；未安装技能；未强推/合并/发布 |

## 三、阶段 B/D 的待关闭验收（尚未开始，不得写成已过）

以下仅登记为后续门，具体测试用例与阈值在阶段 B/D 以审定设计与原始合同展开，不在此处假装已执行：

- **B 工程单真源**：设计变量/组件/交互规范统一；`scripts/build.mjs` 与 `content/` 单一权威；正式页面不再与设计原型各自维护。
- **B 功能与安全**：四种连接模式、确定性 Goal 生成、统一 JSON Schema、GitHub 只读授权、OpenAI 兼容 API、知识来源机制、失败降级、权限撤销与恢复；真实执行时才记录对应证据。
- **D 正式视觉回归**：真实 HTTP 正式构建；同一浏览器/视口/字体/主题/数据/状态；全既有路由；桌面/移动六种既定视口；可重复基线/实际/差分截图与报告；明确阈值与批准例外；未批准实质差异关闭。**不得改基线消失败。**
- **D 用户旅程与可访问性**：完整旅程、键盘、搜索、导航、表单、选择式交互、Goal 导出、连接失败、权限撤销、离线降级与恢复；未测/环境缺失标 `BLOCKED` 或 `NOT_RUN`。
- **交付门**：分别产出 `DESIGN_APPROVED`（人工）、`VISUAL_PARITY_PASS`（正式产品）、`FUNCTIONAL_PASS`（正式产品）、真实工程候选 SHA 对应 CI、未过项/缺陷/独立复核、完整设计文件/内容对账/更新后 Goal/矩阵；之后才可提交最终交付报告并等待用户批准合并与发布。

## 四、当前阻塞条件与下一步

- **唯一解除点**：用户对阶段 A 候选给出明确审定（接受哪套、组合或需修改项）。在收到前，阶段 B 不得启动。
- **下一步（审定后）**：记录用户审定 → 将选定方案固化为设计规范与阶段 B 任务 → 才实施正式工程；然后进入 C/D 与独立复核。
- **没有声称为已完成的事项**：设计审定、正式工程实施、正式视觉一致性、正式功能通过、CI 通过、独立复核、合并、部署、Release。
