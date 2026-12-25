# ADE V5.4 R3.1 设计候选

> **2026-12-25 收尾状态（先看这里）**：用户已组合审定设计（B 首页/Goal 骨架 + A 排版/字号 + C 步骤状态标签，不采用暗色主题）。阶段 B/C/D 已执行本地实现与实测，当前门禁、未通过项和下一步见 [phase-d/FINAL_DELIVERY.md](phase-d/FINAL_DELIVERY.md)、[phase-d/ACCEPTANCE_MATRIX_UPDATE.md](phase-d/ACCEPTANCE_MATRIX_UPDATE.md)、[phase-b/README.md](phase-b/README.md)、[phase-c/CONTENT_ENHANCEMENT.md](phase-c/CONTENT_ENHANCEMENT.md)。2026-12-25 用户 pwl1987 对视觉门作 `ACCEPT_WITH_LIMITS` 受限裁定（仅限已审定基线视觉一致性；不是最终人工验收通过）；系统 Safari/Firefox、真实第三方 `NOT_RUN`；独立复核 `PENDING`（Reviewer 未指定、未代填）；生产发布 `NO-GO`。
>
> **R31 收尾轮更新（2026-12-25）**：PR #2 已由 Draft 转为 **Ready for review**（未合并、未关闭，仍为 `NO-GO`）；`jsonschema 4.26.0` 安装于本地临时 venv，`verify-schema.py` 真实输出 `PASS 2 positive (draft/ready), 4 negative (empty target/AC, missing, write grant)`；系统 Safari 27.0.1 未建立 WebDriver 自动化会话（未修改系统设置）、系统 Firefox 未安装，均保持 `NOT_RUN`（未修复 profile、未安装浏览器）；设计包已按最新松散文件重打。完整记录见 [R31-收尾报告.md](R31-收尾报告.md)。独立复核仍需用户本人或独立会话提供真实 Reviewer 信息，本地 Agent 未代填。
>
> **2026-12-25 归档瘦身与本机路径脱敏（收尾后单独变更）**：设计包 ZIP 按 C④ 重打为**约 3.4MB**，不含 `phase-a/`、`phase-d/` 的 **215 张 PNG**（44,550,436 字节）；这些 PNG 仍保留在仓库松散文件，逐张路径、字节数、SHA-256 与所属阶段见 [`VISUAL_EVIDENCE_INDEX.md`](VISUAL_EVIDENCE_INDEX.md)，需要完整视觉证据时从仓库获取。包内 `content/` 仍为阶段 A 95 解法快照，根真源为 97 解法、46 章、58 术语（新增 `ui-10`、`ui-11`，保留旧 ID）。视觉门仍为 `ACCEPT_WITH_LIMITS`（仅限已审定基线视觉一致性，不是无限制 PASS）；系统 Safari、Firefox 与真实第三方仍 `NOT_RUN`；独立复核仍 `PENDING`（Reviewer 未指定、未代填）；生产发布仍 `NO-GO`。12 个文件的路径脱敏均为“仅路径替换，无语义变更”；归档条目与本机路径脱敏清单见 [`R31-10-归档瘦身与路径脱敏记录.md`](R31-10-归档瘦身与路径脱敏记录.md)。
>
> **以下为阶段 A 候选包历史说明**：其中“未实施 / 无 PR / 全部 PARTIAL”等结论是阶段 A 时点文字，已被阶段 B/C/D 的当前证据取代；最终合并/发布仍未授权。

> **2026-12-25 PR #2 合并与 Pages 状态更正（当前状态）**：PR #2 已以 Squash and merge 合并到 main，合并提交为 `164066c`（完整 `164066c9a6183f8ba48537cbc261558b7d18bc47`）。Pages 为 legacy 自动部署，源为 main 根目录 /；合并后已触发 pages-build-deployment run 51720033841 并成功。未创建 Release、未手动部署。Pages URL：<https://pwl1987.github.io/ade-handbook/>。公开可访问范围：首页、设计包 zip（3,426,403 字节）、R31 记录、phase-d 截图均通过 Pages 可访问；这是公开仓库内容的镜像，不是新增泄露。视觉门仍为 `ACCEPT_WITH_LIMITS`（仅限已审定基线 48/48、0 差异像素，不是最终人工验收通过、不是无限制 PASS）；系统 Safari、Firefox、真实第三方仍为 `NOT_RUN`；独立复核仍为 `PENDING`（Reviewer 为空、未代填）；生产发布仍为 `NO-GO`（指未 Release、未手动部署）。本次仅更正松散 Markdown 记录，未改代码、未改 Pages 设置、未重打或修改 zip、未创建 Release、未手动部署、未 force push。
>
> 上方“R31 收尾轮更新”及阶段 A 历史说明中的 PR、合并、发布状态为当时记录；当前合并与 Pages 状态以本更正为准。

打开 `ADE-V5.4-R3.1-交互原型.html`（离线独立 HTML，无服务端）；`svg/` 内 20 路由各两尺寸可编辑设计板。首页/移动 Goal PNG 是 SVG 渲染，不是浏览器截图。所有连接/模型/本地存储状态均为演示或离线规则，无真实凭证输入或真实网络。

## 包内内容与文档索引

### 规范、数据与快照

- [`设计规范.md`](设计规范.md)：设计变量与规范。
- [`content/`](content/)：阶段 A 只读语义 JSON 快照（含 95 条解法的历史快照，**不是当前真源，本轮未修改**）。
- [`内容清单.md`](内容清单.md)、[`内容清单.json`](内容清单.json)：阶段 A 快照对应的内容清单索引（95 解法/46 章/58 术语/20 路由）；**不代表当前 97 解法**。当前真源为仓库根 `content/`：97 解法、46 章、58 术语，新增 `ui-10`、`ui-11`，原 95 条解法 ID、章节 ID 与术语全部保留；对账见 [`phase-c/CONTENT_ENHANCEMENT.md`](phase-c/CONTENT_ENHANCEMENT.md)、[`phase-d/ACCEPTANCE_MATRIX_UPDATE.md`](phase-d/ACCEPTANCE_MATRIX_UPDATE.md) 与 [`phase-a/CONTENT_RECONCILIATION.md`](phase-a/CONTENT_RECONCILIATION.md)。
- [`ADE-V5.4-R3.1-增量Goal合同.md`](ADE-V5.4-R3.1-增量Goal合同.md)、[`ADE-V5.4-R3.1-验收矩阵.md`](ADE-V5.4-R3.1-验收矩阵.md)：原 R3.1 增量合同与验收矩阵（原 90 + 新 18），历史正文与条款保留。
- [`Goal.schema.json`](Goal.schema.json)、[`R3.1-data-contract.md`](R3.1-data-contract.md)、[`R3.1-data-contract.schema.json`](R3.1-data-contract.schema.json)、[`R31-04-evidence-status.schema.json`](R31-04-evidence-status.schema.json)、[`design-candidate.json`](design-candidate.json)。
- [`baseline/`](baseline/)：远程设计 SVG/复盘及历史 R2 规范与合同，仅参考，不覆盖生产。

### 实施、验收与复核记录

- `R31-00`～`R31-08` 实施与验收记录：[`R31-00-基线核对记录.md`](R31-00-基线核对记录.md)、[`R31-01-单真源与对象定义核对记录.md`](R31-01-单真源与对象定义核对记录.md)、[`R31-01-对象类型登记表.md`](R31-01-对象类型登记表.md)、[`R31-01a-对象定义与陈旧计数修正记录.md`](R31-01a-对象定义与陈旧计数修正记录.md)、[`R31-02-能力矩阵与规则决策记录.md`](R31-02-能力矩阵与规则决策记录.md)、[`R31-03-Goal合同与生成器记录.md`](R31-03-Goal合同与生成器记录.md)、[`R31-04-证据与状态协议记录.md`](R31-04-证据与状态协议记录.md)、[`R31-05-首屏与完整交互记录.md`](R31-05-首屏与完整交互记录.md)、[`R31-06-实践思维与来源治理记录.md`](R31-06-实践思维与来源治理记录.md)、[`R31-07-只读接入与授权路径记录.md`](R31-07-只读接入与授权路径记录.md)、[`R31-08-全量用户验收记录.md`](R31-08-全量用户验收记录.md)。
- [`R31-09-独立复核与接收准备记录.md`](R31-09-独立复核与接收准备记录.md)：独立复核交接与接收准备记录；Reviewer 为空、独立复核 `PENDING`（未代填）。
- [`R31-收尾报告.md`](R31-收尾报告.md)：R31 收尾轮报告（PR #2 Ready、jsonschema、Safari/Firefox、zip 重打、索引更新、测试输出、剩余阻塞）。
- [`R31-10-归档瘦身与路径脱敏记录.md`](R31-10-归档瘦身与路径脱敏记录.md)：C④ 归档瘦身、视觉证据保留位置、12 文件 35 处本机路径脱敏及复核状态。
- [`R3.1-浏览器与缺陷记录.md`](R3.1-浏览器与缺陷记录.md)、[`R3.1-设计候选冻结记录.md`](R3.1-设计候选冻结记录.md)：历史缺陷与冻结记录。

### 阶段 A/B/C/D 记录

- [`phase-a/`](phase-a/)：阶段 A 设计探索与审定材料（[`README.md`](phase-a/README.md)、[`APPROVAL.md`](phase-a/APPROVAL.md)、[`CANDIDATES.md`](phase-a/CANDIDATES.md)、[`CONTENT_RECONCILIATION.md`](phase-a/CONTENT_RECONCILIATION.md)、[`DESIGN_REVIEW.md`](phase-a/DESIGN_REVIEW.md)、[`GOAL_ACCEPTANCE_ADDENDUM.md`](phase-a/GOAL_ACCEPTANCE_ADDENDUM.md)，以及 `baseline/`、`concepts/`、`evidence/`、`scripts/`、`shared/`、`svg/`）。其中 46 张 PNG 按 C④ 移出精简 ZIP，仍保留在仓库松散文件并进行索引；空目录不进入 ZIP。
- [`phase-b/README.md`](phase-b/README.md)：阶段 B 正式工程实现记录。
- [`phase-c/CONTENT_ENHANCEMENT.md`](phase-c/CONTENT_ENHANCEMENT.md)：阶段 C 内容增强记录（97 解法、新增 `ui-10`/`ui-11`、保留旧 ID）。
- [`phase-d/`](phase-d/)：阶段 D 视觉一致性、真实构建与自动化测试记录——[`README.md`](phase-d/README.md)、[`ACCEPTANCE_MATRIX_UPDATE.md`](phase-d/ACCEPTANCE_MATRIX_UPDATE.md)、[`FINAL_DELIVERY.md`](phase-d/FINAL_DELIVERY.md)，以及 `evidence/`（功能、视觉对比、跨引擎、下载样例；17 张真实 Chrome 截图保留在 ZIP）、`tests/`、`screenshots/` 与 `visual/` 中的非 PNG 文件。169 张 PNG 截图、实际图、基线与差异图按 C④ 移出精简 ZIP，仍在仓库松散文件并由证据索引列明路径。

### 测试与证据

- [`tests/`](tests/)：测试脚本（`verify-r31.js`、`verify-data-contract.js`、`verify-browser-r31.mjs`、`verify-full-acceptance-r31.mjs`、`verify-mode-capabilities.js`、`verify-evidence-status.js`、`verify-goal-contract.js`、`verify-practice-governance.mjs`、`verify-readonly-connection.mjs`、`verify-schema.py`）、fixture 与结果文本。
- `evidence/r31-05/`、`evidence/r31-08/`：真实 Chrome 截图证据。
- [`phase-d/evidence/`](phase-d/evidence/)：`functional-report.json`、`visual-parity-report.json`、`cross-browser-report.json`、`visual-diff-before-overflow-fix.json`、下载样例。
- [`VISUAL_EVIDENCE_INDEX.md`](VISUAL_EVIDENCE_INDEX.md)：移出精简 ZIP 的 215 张 PNG 的仓库相对路径、字节数、SHA-256 与所属阶段；列出的是仓库松散文件，不是 ZIP 条目。
- [`ZIP-MANIFEST.txt`](ZIP-MANIFEST.txt) 与 [`ADE-V5.4-R3.1-完整设计包.zip`](ADE-V5.4-R3.1-完整设计包.zip)：当前精简设计包归档（约 3.4MB；202 条 = 174 文件 + 28 目录，包含清单自身、不含归档自身）及其规范清单。按 C④ 排除 `phase-a/`、`phase-d/` 的 PNG；归档不包含自身 `*.zip`。

## 复验入口（从仓库根或解压目录运行）

```text
node scripts/verify.mjs
node tests/verify-r31.js
node tests/verify-browser-r31.mjs
node tests/verify-full-acceptance-r31.mjs
node tests/verify-data-contract.js
node tests/verify-mode-capabilities.js
node tests/verify-evidence-status.js
node tests/verify-goal-contract.js
node tests/verify-practice-governance.mjs
node tests/verify-readonly-connection.mjs
python3 tests/verify-schema.py   # 需 jsonschema；本轮在 <TMP_DIR>/r31-jsonschema-venv 安装 4.26.0 后运行通过
```

这些命令的第一行 `node` 浏览器/模块测试需在仓库根使用；若仅解压设计包，纯文档/数据/JSON 可直接查看，运行脚本所需 `scripts/` 位于仓库而不是本设计包内。Node 内置模块测试不安装依赖；Chrome 脚本需要本机已有 `/Applications/Google Chrome.app`。`python3 tests/verify-schema.py` 依赖外部 `jsonschema`；本轮已用本地临时 venv 的 Python 实际运行，真实输出为 `PASS 2 positive (draft/ready), 4 negative (empty target/AC, missing, write grant)`，未安装到系统 Python，不影响系统设置。

## 阶段 A 时点结论（历史快照）

- **设计候选，不是生产发布。** `design-candidate.json` 保持设计候选身份；未部署、未合并 main、未开 PR、未批准实施。
- R31-02～07 模块与数据验证通过；R31-08 真实 Chrome 单引擎自测：六视口×20 路由、720px 等效重排、键盘 Tab/Enter、禁用存储、配置下载/导回、强制复制失败提示与无外网检查通过；修复了工具页 390/360/320 横向溢出。
- **产品验收整体 PARTIAL，不能发布。** `R31-08-全量用户验收记录.md` 的 108 行状态为 DONE 3、PARTIAL 75、BLOCKED 30。原型无 JS 仅 98 字符不可用；第二浏览器引擎未启用；真实 GitHub/模型/私库/外发网关、真实部署、独立 Reviewer 与用户批准均缺失。模拟模块/单测/设计图不替代真实生产验收。
- R31-09 仅准备独立复核材料与回滚交接；主 Agent 自测不能冒充独立复核，用户未签收。详见 `R31-09-独立复核与接收准备记录.md`。

历史内容 ID/正文、既有下载和 zip 生成规则未因本 README 更新而删除；归档瘦身与路径脱敏的范围、证据保留位置及回退边界见 [`R31-10-归档瘦身与路径脱敏记录.md`](R31-10-归档瘦身与路径脱敏记录.md) 与 R31-09 记录，不在候选上直接强推或重写历史。
