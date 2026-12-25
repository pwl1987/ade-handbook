# ADE V5.4 R3.1 设计候选

> **2026-12-25 状态更新（先看这里）**：用户已组合审定设计（B 首页/Goal 骨架 + A 排版/字号 + C 步骤状态标签，不采用暗色主题）。阶段 B/C/D 已执行本地实现与实测，当前门禁、未通过项和下一步见 [phase-d/FINAL_DELIVERY.md](phase-d/FINAL_DELIVERY.md)、[phase-d/ACCEPTANCE_MATRIX_UPDATE.md](phase-d/ACCEPTANCE_MATRIX_UPDATE.md)、[phase-b/README.md](phase-b/README.md)、[phase-c/CONTENT_ENHANCEMENT.md](phase-c/CONTENT_ENHANCEMENT.md)。2026-12-25 用户 pwl1987 对视觉门作 `ACCEPT_WITH_LIMITS` 受限裁定（仅限已审定基线视觉一致性；不是最终人工验收通过）；系统 Safari/Firefox、真实第三方 `NOT_RUN`；独立复核待定；生产发布 `NO-GO`；PR #2 保持 Draft。
>
> **以下为阶段 A 候选包历史说明**：其中“未实施 / 无 PR / 全部 PARTIAL”等结论是阶段 A 时点文字，已被阶段 B/C/D 的当前证据取代；最终合并/发布仍未授权。

打开 `ADE-V5.4-R3.1-交互原型.html`（离线独立 HTML，无服务端）；`svg/` 内 20 路由各两尺寸可编辑设计板。首页/移动 Goal PNG 是 SVG 渲染，不是浏览器截图。所有连接/模型/本地存储状态均为演示或离线规则，无真实凭证输入或真实网络。

## 包内内容

- `设计规范.md`、`content/` 固定语义 JSON 副本、原 R3.1 增量 Goal 合同/验收矩阵（原 90 + 新 18）、`Goal.schema.json`、R31-04 证据状态 schema、`内容清单.md/json`。
- `baseline/`：远程设计 SVG/复盘及历史 R2 规范与合同，仅参考，不覆盖生产。
- `R31-00`～`R31-08` 实施与验收记录；`tests/` 测试脚本、fixture、结果文本；`evidence/r31-05` 与 `evidence/r31-08` 的真实 Chrome 截图。
- `ZIP-MANIFEST.txt`：本压缩包 124 条条目（117 文件 + 7 目录）的规范清单；`ADE-V5.4-R3.1-完整设计包.zip` 自身不在归档内。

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
python tests/verify-schema.py   # 需 jsonschema；本机未安装，未运行
```

这些命令的第一行 `node` 浏览器/模块测试需在仓库根使用；若仅解压设计包，纯文档/数据/JSON 可直接查看，运行脚本所需 `scripts/` 位于仓库而不是本设计包内。Node 内置模块测试不安装依赖；Chrome 脚本需要本机已有 `/Applications/Google Chrome.app`。`python tests/verify-schema.py` 仍需外部 `jsonschema`，本机记录为 NOT_RUN，不得写成通过。

## 阶段 A 时点结论（历史快照）

- **设计候选，不是生产发布。** `design-candidate.json` 保持设计候选身份；未部署、未合并 main、未开 PR、未批准实施。
- R31-02～07 模块与数据验证通过；R31-08 真实 Chrome 单引擎自测：六视口×20 路由、720px 等效重排、键盘 Tab/Enter、禁用存储、配置下载/导回、强制复制失败提示与无外网检查通过；修复了工具页 390/360/320 横向溢出。
- **产品验收整体 PARTIAL，不能发布。** `R31-08-全量用户验收记录.md` 的 108 行状态为 DONE 3、PARTIAL 75、BLOCKED 30。原型无 JS 仅 98 字符不可用；第二浏览器引擎未启用；真实 GitHub/模型/私库/外发网关、真实部署、独立 Reviewer 与用户批准均缺失。模拟模块/单测/设计图不替代真实生产验收。
- R31-09 仅准备独立复核材料与回滚交接；主 Agent 自测不能冒充独立复核，用户未签收。详见 `R31-09-独立复核与接收准备记录.md`。

历史内容 ID/正文、既有下载和 zip 生成规则未因本 README 更新而删除；如需回退，参见 R31-09 记录中的只读回滚路径，不在候选上直接强推或重写历史。
