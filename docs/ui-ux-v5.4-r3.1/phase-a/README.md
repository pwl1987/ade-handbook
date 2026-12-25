# ADE V5.4 R3.1 · 阶段 A：产品设计复审

> **状态：阶段 A 候选已交付并已由用户组合审定（2026-12-25）。本页保留阶段 A 候选快照。**
> 审定原文与后续执行见 [APPROVAL.md](APPROVAL.md)；阶段 B/C/D 的当前实现、内容增强、测试与门禁见 [phase-b](../phase-b/README.md)、[phase-c](../phase-c/CONTENT_ENHANCEMENT.md)、[phase-d](../phase-d/README.md) 与 [最终交付](../phase-d/FINAL_DELIVERY.md)。**本页正文中的“等待审定 / 尚未开始 / NOT_RUN”均为阶段 A 时点历史文字，不代表当前状态。**
> 本目录只增加阶段 A 设计候选与证据；没有修改正式生成产物，没有安装第三方技能，没有把项目数据发往外部服务。

## 先看什么

1. 读[方案对比与选型建议](CANDIDATES.md)，决定拒绝、组合或修改哪一套。
2. 读[审定入口与授权边界](APPROVAL.md)，按里面的简短格式回复即可。
3. 在允许本机 HTTP 预览的环境中打开三个可点击候选（任选其一）：
   - [方案 A · 暖纸编辑部 / 焦点台](concepts/focus.html)
   - [方案 B · 新粗野路标 / 寻路台](concepts/wayfinder.html)
   - [方案 C · 暗色信号台 / 驾驶舱](concepts/signal.html)

从本目录运行 `python3 -m http.server 8787` 后，也可以访问 `http://127.0.0.1:8787/concepts/focus.html`（其余同理）。请通过 HTTP 打开，不要只用 `file://`，以免浏览器安全策略导致共享脚本不加载。

## 本阶段交付索引

| 交付 | 位置 | 说明 |
|---|---|---|
| 产品复审与正式/原型差异 | [DESIGN_REVIEW.md](DESIGN_REVIEW.md) | 正式页面 vs R3.1 原型；重点问题、设计判断与真实基线依据 |
| 三套可点击候选与对比 | [CANDIDATES.md](CANDIDATES.md) | 实质差异、共享交互合同、用户旅程、取舍与建议 |
| 审定入口 | [APPROVAL.md](APPROVAL.md) | 待决问题、回复模板、阶段 B 的进入条件 |
| 内容与边界对账 | [CONTENT_RECONCILIATION.md](CONTENT_RECONCILIATION.md) | 五频道、18 路由、95/46/58 内容快照与未扩展说明 |
| 桌面/移动真实截图 | [screenshots/](screenshots/) | 共 34 张（A 11、B 11、C 12）：首页、需求发现、Goal、选择状态、连接弹层、搜索、无脚本回退等 |
| 可编辑矢量设计板 | [svg/](svg/) | A/B/C 各一板：纯矢量、无外链、无位图嵌入，可用文本/矢量编辑器打开；是归纳自原型的**概念设计板**，不是逐像素录屏，实际界面与状态以 HTML 和真实截图为准 |
| 正式构建与 R3.1 原型基线 | [baseline/baseline-metrics.json](baseline/baseline-metrics.json)、[baseline/](baseline/) | 从真实本地 HTTP 页面测得的 8 条记录与 12 张截图 |
| 阶段 A 真实验证 | [evidence/verification-report.json](evidence/verification-report.json)、[evidence/verification-summary.md](evidence/verification-summary.md) | 186/186 检查通过；仅针对阶段 A 原型，不代表正式产品验收 |
| 导出样例 | [evidence/exports/](evidence/exports/) | 三候选各一套 `.md` / `.json` 草稿与检查记录；均为 `status: draft`、未签发 |
| 可复跑脚本 | [scripts/](scripts/) | 快照构建、基线截图/测量、SVG 生成、候选验证 |

## 推荐审阅顺序

1. **先看问题证据**：`baseline/formal-home-desktop.png` 与 `baseline/prototype-home-desktop.png` 的差距，以及 `baseline/baseline-metrics.json` 的实际读数。正式首页在 1440×980 下 `scrollHeight = 113129px`、含 339 个按钮；R3.1 原型已经把首页缩到 1477px，但交互仍是“问题逐题揭示”，并存在需求预设与 Goal 人工确认的状态细节需要修正。
2. **再看三张矢量设计板**：`svg/concept-a-focus.svg`、`svg/concept-b-wayfinder.svg`、`svg/concept-c-signal.svg`。同一板内并列首页、需求发现、Goal 三个场景。
3. **实际点击**：至少各走一遍“首页 → 需求发现 → 修改选项/选择不确定 → Goal 草案 → 导出/复制”。可重点试：
   - 三个候选都能在需求发现页看到四个问题；选项可改选，可选“还不确定”，右侧/下方的“正在形成”或草稿会更新，且不把推断说成事实。
   - 方案 C 的 Goal 工作台用左步骤轨 + 右成品 Manifest；支持 `Alt + ←/→` 切换步骤，人工确认只表示“我核过这一步”，不改变 `draft` / 未签发。
   - 在任一候选页通过搜索按钮或 `⌘K` / `Ctrl+K` 打开搜索，按 `Esc` 关闭，焦点回到触发按钮。
   - 通过顶部连接状态打开连接模式说明，查看四种模式/模拟边界；连接失败或权限撤销仅以明确的模拟状态展示，不调用真实服务。
4. **读对比与授权**：按 `CANDIDATES.md` 的取舍表与 `APPROVAL.md` 回复。

## 建议优先阅读的设计结论

- 正式首页不是“内容不够”，而是**把 46 章、95 条解法、四宿主等全部同时摊开**：信息密度与按钮数量使“我现在该做什么”被淹没。阶段 A 的三套候选都把首页收敛为“一条起点选择 + 一个主动作”，把百科/指令库/环境保留在原有五个频道。
- R3.1 原型的“需求逐题揭示”降低了首屏负担，却把一次判断拆成多次翻页；三套候选统一为**一页四题 + 可改选 + 不确定就保留待确认**，并让需求简报与 Goal 初始草案联动，但不自动签发。
- Goal 的权威是**同一个确定性内核 + 同一份 JSON Schema**，导出是未签发草稿；AI/GitHub 连接开关不改变签发权和验收门。UI 的职责是把“正在形成什么、还缺什么、下一步做什么”说清楚，而不是增加聊天框。
- 三套是真正不同的产品表达与取舍（暖纸编辑部 / 新粗野路标 / 暗色信号台），不是换皮。个人倾向 **B 的路标隐喻 + A 的可读排版与人工确认可读性**（详见 CANDIDATES 末尾），但**这只是建议，不代替用户审定**。

## 证据再生成（可选）

```bash
# 从仓库根目录
TZ=Asia/Shanghai node docs/ui-ux-v5.4-r3.1/phase-a/scripts/verify-concepts.mjs
```

脚本会启动本机临时 HTTP 服务，用真实 Chrome（headless via CDP）依次验证三个候选；结果为 186 项自动检查、0 失败、6 条信息项。它不修改正式站点，也不代替用户设计审定。

## 明确未做 / 不计为通过

- **DESIGN_APPROVED**：未产生；需用户明确审定。
- **VISUAL_PARITY_PASS（正式产品）**：`NOT_RUN`。本阶段只测原型；正式构建与审定原型之间的一致性属于阶段 D，必须在阶段 B 后对真实构建产物做同环境基线/实际/差异图与报告。
- **FUNCTIONAL_PASS（正式产品）**：`NOT_RUN`。本阶段仅证明阶段 A 原型的关键交互与状态可运行；正式产品四种连接模式、GitHub 只读授权、OpenAI 兼容 API、失败恢复等工程能力尚未在本阶段实现或验收，不能由原型模拟通过推断。
- **工程 CI / 正式 PR 更新**：阶段 A 目录会随本分支提交并更新现有 PR #2 的证据；这不改变 PR 的草稿/待审定状态，也不代表任何正式验收门或合并已获批准。
- **阶段 C 内容增强与阶段 D 测试**：未开始。阶段 A 只对账现有内容快照，未修改 95 条解法原文与既有引用。

## 本轮环境与边界

- 仓库：`pwl1987/ade-handbook`；分支：`design/v5.4-r3.1`；真实 HEAD 核对为 `67b14f11a74d021e76ec944dcae23706d37dd11e`（2026-12-25 06:28:33 +08:00）；PR #2 为现有工作入口。
- 视觉基线测量使用本机 Chrome + 本机 HTTP 服务；字体与操作系统为当前机器环境，测量数值只用于本轮对比和趋势判断，不是跨机器绝对阈值。
- 无真实 GitHub 授权、无真实 AI API 调用、无凭据读取或保存；连接状态均为本机确定性模拟或界面状态说明。离线检查用 CDP 将 `navigator.onLine` 设为 `false`，验证已加载页面可继续编辑本地草稿；**不等同**于断网重载、Service Worker 离线或 PWA。
- 未安装任何第三方技能、插件或依赖；所有来源仅作公开实践研究，未复制外部原文或专有 UI 资产入库。
