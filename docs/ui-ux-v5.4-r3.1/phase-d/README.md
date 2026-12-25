# ADE V5.4 R3.1 · 阶段 D：视觉一致性与真实产品测试

> **状态：本地正式构建与自动化实测完成（2026-12-25）；用户 pwl1987 于 2026-12-25 对视觉门作 `ACCEPT_WITH_LIMITS` 受限裁定（仅限已审定基线视觉一致性；不是最终人工验收通过）。** `functional-report.json` 70/70 PASS；另以 Playwright WebKit 27.2 通过 15/15 跨引擎补充检查（不是系统 Safari）。`visual-parity-report.json` 的 48/48 对、0 差异像素是已审定组合参考基线与当前正式构建的视觉对比，**不是无限制 PASS，也不是最终人工验收通过**；独立复核待定，系统 Firefox/Safari 与真实第三方授权/模型 `NOT_RUN`；生产发布 `NO-GO`。
>
> **设计包截图路径说明（2026-12-25 归档瘦身，C④）**：精简设计包 ZIP 约 3.4MB，不含 `phase-a/`、`phase-d/` 的 215 张 PNG（其中 `phase-d/` 169 张，包含本目录 `screenshots/` 与 `visual/` 下 baseline、actual、旧缺陷基线和差异图的 PNG）。这些 PNG 未删除，仍在仓库松散文件：`docs/ui-ux-v5.4-r3.1/phase-d/screenshots/`、`docs/ui-ux-v5.4-r3.1/phase-d/visual/...` 等；逐张仓库相对路径、字节数、SHA-256 与阶段见 [`../VISUAL_EVIDENCE_INDEX.md`](../VISUAL_EVIDENCE_INDEX.md)。包内保留 `evidence/` 的 17 张真实 Chrome 截图、根目录 2 张 PNG 以及 `visual/` 等目录的非 PNG 文件；需要完整视觉证据时从仓库获取。包内 `content/` 为阶段 A 95 解法快照，根真源为 97 解法、46 章、58 术语（新增 `ui-10`、`ui-11`，保留旧 ID）；视觉门仍为 `ACCEPT_WITH_LIMITS`，Safari/Firefox/真实第三方 `NOT_RUN`，独立复核 `PENDING`，生产发布 `NO-GO`。详见 [`../R31-10-归档瘦身与路径脱敏记录.md`](../R31-10-归档瘦身与路径脱敏记录.md)。

## 1. 环境与入口

- 候选工作区：`<REPO_ROOT>`，分支 `design/v5.4-r3.1`；本轮未合并 main、未部署 Pages、未创建 Release。
- OS：macOS 27.0.1（Darwin 27.0.0）；Node `v26.13.0`；Google Chrome `159.0.8154.113`，headless 经 CDP 驱动；字体/主题/数据固定为本地环境与浅色主题。
- 正式构建：`node scripts/build.mjs`，由本地 HTTP `http://127.0.0.1:4174/` 提供 `index.html` 与生成文件；不是 `file://`，不是独立原型 HTML。
- 视口：`1440×980`、`1280×900`、`1024×800`、`390×844`、`360×800`、`320×700`；另有 200% 缩放等效 `720×490` 的路由溢出检查。
- 视觉状态（每视口 8 个，共 48 对）：`home`、`needs`、`needs-brief`、`goal`、`goal-filled`、`connect`、`library`、`search`。
- 跨引擎补充：Playwright WebKit 27.2 headless（Safari 同引擎内核，**不是系统 Safari**）通过 15/15；Playwright Firefox 162.0.1 启动失败 `Could not find profile folder.`，记 `NOT_RUN`；系统 Safari 27.0.1 未开启 `Allow remote automation`，未修改用户设置。结果见 [`evidence/cross-browser-report.json`](evidence/cross-browser-report.json)。

## 2. 基线来源（重要范围说明）

阶段 A 用户审定的是**组合**（B 首页与 Goal 骨架 + A 排版/字号 + C 步骤状态标签，浅色主题），没有交付一个单一的组合原型 HTML。因此阶段 B 把落实该组合的正式产品冻结为「组合参考基线」：

- `visual/baseline/manifest.json` 记录 `baselineProvenance` 原文：阶段 A 没有单一组合原型；正式实现冻结为组合参考基线；原始 B 原型保留作设计来源对照，不替代用户最终人工验收。
- 基线 `indexSha256 = 5d6237678134548bf05d0a0f95875bfd57e3e3addf89e0411718cfb032cff383`（manifest `build.gitHead = 9d2e5f0c...`）；当前 `index.html` 为 `1c8d17801d5352427c0c03d74329e5bc6f15b0d0b56c89d1ef870b534219f04b`，与 actual manifest 一致。`gitHead` 是捕获时 HEAD 标签，`indexSha256` 才是构建指纹；baseline 与 actual 不是同一构建。
- 因而本报告的 48/48 是**已审定组合参考基线与当前正式构建的视觉对比**，不是把阶段 A 的 B 单方案 HTML 当作像素模板，也不是“正式产品 vs 独立组合原型”的独立历史基线对比；原始 B 原型仅作设计来源。用户 pwl1987 于 2026-12-25 受限接受为 `ACCEPT_WITH_LIMITS`（仅限已审定基线视觉一致性），不是最终人工验收通过。

## 3. 视觉回归结果

| 项目 | 结果 | 证据 |
|---|---|---|
| **已审定基线 vs 当前实际（补充证据）** | **已比对：48/48 对、0 差异像素** | [evidence/visual-parity-report.json](evidence/visual-parity-report.json)；baseline/actual `indexSha256` 不同，非同一构建 |
| **已审定基线视觉一致性（`VISUAL_PARITY_PASS`）** | **ACCEPT_WITH_LIMITS（仅已审定基线视觉一致性；非最终人工验收）** | 用户 pwl1987 2026-12-25 裁定：范围 48/48、0 差异像素；6 视口 × 8 状态；Chrome 70/70、Playwright WebKit 15/15；基线来自已批准原型与设计变量，不是独立历史基线；不覆盖系统 Safari、Firefox、真实第三方 |
| 阈值 | 每像素任一通道差 `>2/255` 计变化；变化像素比例 `≤0.0001`（0.01%）；全图平均绝对通道差 `≤0.02` | 报告 `thresholds` 与 `justification`；同 Chrome/视口/DSF=1/固定字体/主题/数据/状态 |
| 基线、实际截图 | 各 48 张，`visual/baseline/` 与 `visual/actual/` | `manifest.json` 的 build/index SHA、状态与逐张 metrics |
| 旧缺陷基线 vs 实际（修复前） | 24/48 失败；全部 24 个移动视口对（320/360/390 × 8 状态）受影响；最大变化比例 0.6568、最大平均差 42.05 | [evidence/visual-diff-before-overflow-fix.json](evidence/visual-diff-before-overflow-fix.json)、`visual/diff-v1-before-overflow-fix/` |
| 缺陷修复与复测 | 旧工具页长 URL 在移动端造成横向溢出；在 `scripts/r31/design.css` 为 legacy 文本补 `overflow-wrap:anywhere`，重建后 6 个视口无横向溢出；原缺陷基线保留，随后冻结修复后的组合参考基线并重拍 | `verify-formal.mjs` 的视口/溢出检查；`visual/baseline-v1-before-mobile-overflow-fix/` 与 `visual/baseline/` |

零差异时不生成 diff 图（报告 `diffImage` 为 null）；旧缺陷的 24 张差异图在 `visual/diff-v1-before-overflow-fix/`。没有为了消除失败修改旧基线；先修复真实产品，再保留旧基线与旧差异报告，并重新建立修复后参考基线。

归档路径说明（C④）：上表与下文的 `visual/baseline/`、`visual/actual/`、`visual/baseline-v1-before-mobile-overflow-fix/`、`visual/diff-v1-before-overflow-fix/`、`phase-d/screenshots/` 中 PNG 均在仓库松散文件，不在精简 ZIP 内；ZIP 内保留对应目录的 `manifest.json`、CSS 等非 PNG 文件以及 `evidence/`、`tests/`。完整截图/基线与差异图请按 [`../VISUAL_EVIDENCE_INDEX.md`](../VISUAL_EVIDENCE_INDEX.md) 的仓库相对路径读取，不从精简 ZIP 推断视觉证据缺失或通过。

## 4. 真实产品功能与旅程结果

- [evidence/functional-report.json](evidence/functional-report.json)：**70/70 检查通过，0 failed，0 runtime errors**；`routeIds` 23 个（五频道/工作台 5 + legacy section 18）在 6 个视口全部可达且无横向溢出；`720×490` 等效 200% 缩放五频道无溢出。
- 覆盖：真实 HTTP 加载与五频道；97 解法/58 术语/46 章保留；无外部资源请求；同页链接目标存在或属于已实现兼容路由；旧别名；四题需求发现（原话/未知/约束→可编辑简报）、复制与 Goal 交接；Goal 刷新恢复、确定性、canonical schema/contract、复制与 JSON/Markdown 下载；`Ctrl+K`/`/`/Escape/Enter/Tab` 焦点；XSS 转义；字号持久化。
- 失败与恢复路径（全部使用本地 mock，不代表真实第三方）：AI 端点不安全拒绝、未授权不外发、500/429 保留草稿、401 清会话并回基础；GitHub 未授权拒绝、只读 GET、固定 SHA 带入 Goal、403 不猜 SHA；AI+GitHub 综合模式；离线强制基础、恢复综合、草稿不丢；刷新从会话恢复综合模式；撤销 AI/GitHub 权限；禁用脚本后旧内容可读且增强层隐藏。
- 模拟/真实边界：`functional-report.json` 的 `mode` 明确为“本地真实 HTTP 构建 + 本地 mock AI + 页面内 mock GitHub 只读”；`mockCalls` 记录 9 次 mock 调用。**没有**真实 GitHub 账号/私库授权、真实 OpenAI 兼容服务、真实网络外发、真实商业模型或真实生产部署。
- 跨引擎补充（同一正式 HTTP 构建 + 本地 mock）：[`evidence/cross-browser-report.json`](evidence/cross-browser-report.json) 记录 WebKit 27.2 **15/15 PASS、0 failed、1 NOT_RUN**（Firefox 启动失败）。覆盖 6 视口×5 频道无横向溢出、12 个旧别名、四题需求发现→Goal、DRAFT/schema/contract/确定性、JSON+MD 下载、`Meta+K` 搜索与焦点归还、AI 成功/撤销/500 清凭据、GitHub 只读 GET 与 SHA、无 JS 回退、0 未捕获运行时错误。预期 mock 500 的网络 console 错误与未捕获 JS 错误分开记录，不计作运行时错误。**此结果不等同系统 Safari、Firefox 或人工验收。**

## 5. 未运行 / 阻塞 / 不得声称通过

| 项 | 状态 | 原因 |
|---|---|---|
| 真实 GitHub 只读授权端到端（含真实私有仓库） | **NOT_RUN** | 未授权、未联网、未配置凭据；没有用户授权凭证/私库访问；只做了本地 mock 与协议边界验证 |
| 真实 OpenAI 兼容 API 连接与外发同意端到端 | **NOT_RUN** | 未授权、未联网、未配置凭据；没有提供 API 凭证与授权端点；未调用收费或外部模型 |
| 系统 Firefox / Safari 真实回归 | **NOT_RUN** | 系统 Safari：需开启系统远程自动化，未改系统设置；Firefox 162.0.1：本机 profile 错误 `Could not find profile folder.`，未安装/修复环境。Playwright WebKit 27.2 补充 15/15 通过，但它是 Safari 同引擎内核而非系统 Safari；不得写成系统 Firefox/Safari 已通过 |
| 人工屏幕阅读器、真实用户探索性测试与独立人工验收 | **NOT_RUN / PENDING** | 自动断言不能替代人工可访问性与可用性评估；用户裁定明确不是最终人工验收通过 |
| 独立复核 | **PENDING（待定）** | 尚未指定独立 Reviewer/签署；此前独立代理只读复核仅为整改参考，不写“已复核” |
| 最终合并 / Pages 发布 / Release / 部署 | **NO-GO** | 用户 pwl1987 2026-12-25 明确不批准；PR #2 保持 Draft（可转 Ready 供评审，但不合并） |
| 原 R3/R3.1 的其余未覆盖项 | **保留原状态 / PARTIAL 或 NOT_RUN** | 见 [`FINAL_DELIVERY.md`](FINAL_DELIVERY.md) 与 `ADE-V5.4-R3.1-验收矩阵.md` 的诚实对账；不把本轮 70 项冒充原 108 项全部通过 |

## 6. 复跑命令

```bash
# 在仓库根，先构建并启动本地 HTTP 服务（另一个终端，或后台）
node scripts/build.mjs
python3 -m http.server 4174 --bind 127.0.0.1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID"' EXIT

# 正式功能测试（脚本自身启动临时 mock API 与 Chrome）
node docs/ui-ux-v5.4-r3.1/phase-d/tests/verify-formal.mjs

# 可选跨引擎补充（Playwright 不加入仓库依赖；浏览器/驱动安装在仓库外）
# 先按脚本错误提示安装 playwright-core 与 webkit；本机可用临时前缀：
#   npm install --prefix <TMP_DIR>/ade-cross-browser playwright-core
#   node <TMP_DIR>/ade-cross-browser/node_modules/playwright-core/cli.js install webkit
ADE_BASE_URL=http://127.0.0.1:4174/ \
ADE_PLAYWRIGHT_CORE=<TMP_DIR>/ade-cross-browser/node_modules/playwright-core \
ADE_CROSS_REPORT=docs/ui-ux-v5.4-r3.1/phase-d/evidence/cross-browser-report.json \
node docs/ui-ux-v5.4-r3.1/phase-d/tests/verify-cross-browser.mjs

# 视觉基线/实际截图（需本机 Chrome；需先启动上述本地 HTTP 服务，截图脚本只启动 Chrome/CDP）
node docs/ui-ux-v5.4-r3.1/phase-d/tests/capture-visual.mjs baseline
node docs/ui-ux-v5.4-r3.1/phase-d/tests/capture-visual.mjs actual
PY=<DSH_RUNTIME_PYTHON>
"$PY" docs/ui-ux-v5.4-r3.1/phase-d/tests/visual-diff.py \
  docs/ui-ux-v5.4-r3.1/phase-d/visual/baseline \
  docs/ui-ux-v5.4-r3.1/phase-d/visual/actual \
  docs/ui-ux-v5.4-r3.1/phase-d/visual/diff \
  docs/ui-ux-v5.4-r3.1/phase-d/evidence/visual-parity-report.json
```

截图/差分是工作树内实测；最终候选提交 SHA 的 CI 记录见 [`FINAL_DELIVERY.md`](FINAL_DELIVERY.md)。阶段 A 的 186/186 原型检查与阶段 D 的正式产品检查不能互相替代。
