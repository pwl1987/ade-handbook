# ADE V5.4 R3.1 · 阶段 B：正式工程实现

> **状态：已实现；最终工程候选提交 `78200d90ebc49d9678653621f4c737d88d60de35` 的 GitHub Actions CI 已成功（run `51706391269`）；此前独立代理只读复核（基线 `cd87685`）仅为整改参考，正式独立复核仍 PENDING。用户 pwl1987 于 2026-12-25 对视觉门作 `ACCEPT_WITH_LIMITS` 受限裁定（仅限已审定基线视觉一致性；不是最终人工验收通过）；系统 Safari/Firefox、真实第三方 `NOT_RUN`；生产发布 `NO-GO`；PR #2 保持 Draft。**
> 设计授权：用户 m01393 明确接受「B 的首页与 Goal 骨架 + A 的排版/字号变量 + C 的步骤状态标签；不采用暗色主题」。没有采用暗色主题，没有进入合并、Pages 部署或 Release。

## 1. 实现边界与单真源

- 设计权威是 `scripts/r31/`：`shell.html`、`design.css`、`app.js`、`goal-builder.js`、`questions.json`、`integrate.mjs`。
- 生成入口仍是 `scripts/build.mjs`。它调用 `integrateIndexHtml(generateIndexHtml(sources), sources)`；不直接手改 `index.html`，不建立第二套生产页面。
- 生成物 `index.html`、`downloads/ADE-AI协同开发小白实战手册.md`、`templates/提示词卡片.md` 都由 `node scripts/build.mjs` 重新生成；`index.html` 中的五频道增强层、设计 CSS 与脚本均来自上述真源。
- 没有新增 npm 依赖，没有框架；保持静态 GitHub Pages、基础能力不依赖 AI/GitHub、禁用 JavaScript 时旧内容仍完整可读。
- 原五频道保留为：**首页、需求发现、Goal 工作台、连接、知识库**；原有 18 个 section 路由与旧别名全部保留，共 23 个路由 ID 参与本轮真实浏览器冒烟。

## 2. 设计组合落地

| 审定来源 | 正式产品中的落点 |
|---|---|
| B · 首页与 Goal 骨架 | `shell.html` 的首页任务入口、需求发现到 Goal 的路径；`app.js` 的 Goal 工作台字段、缺口、实时预览与导出 |
| A · 排版/字号变量 | `design.css` 的暖纸浅色令牌、正文尺度、阅读字号切换（并跨刷新保留偏好） |
| C · 步骤状态标签 | 需求发现/Goal 的「未确认 / 已确认 / 未签发」等状态表达、步骤导航与摘要视图 |
| 不采用暗色主题 | 仅实现浅色主题；没有暗色切换，不把阶段 A 的暗色候选当作正式 UI |

## 3. 工程能力与实现位置

| 能力 | 实现/行为 | 验证 |
|---|---|---|
| 需求发现 | 一页四题选择式访谈；每题可改选、可答「还不确定」；形成可编辑需求简报，未知保留为待确认，不把推断说成事实 | `functional-report.json` 的初始四题、四步选择/未知/约束、简报复制与 Goal 交接检查 |
| 确定性 Goal | `goal-builder.js` 是浏览器与 Node 共用内核；同一输入产生相同 `schemaVersion 1.0` 的 `status: DRAFT`；缺项进入 `missing`；AC、任务 DAG、权限负例、基线固定 SHA | `Goal.schema.json`、合同验证与「两次生成完全一致」检查；导出样例 `phase-d/evidence/downloads/ade-goal-draft.*` |
| Goal 人工确认 | 人工确认步骤只表示「已核过」，不改变草稿/未签发；导出是草稿，不是发布许可；最终写权限未授予 | 70 项检查及页面状态；正式发布仍由用户批准 |
| 四种连接模式 | `basic`（基础）、`ai`、`github`、`smart`（两者同时且各自授权）；`offline` 强制回到基础；连接成功但未授权外发时仍为基础；撤销/401/403/失败回退不丢 Goal 草稿 | 70 项检查中的模式/撤销/失败/恢复检查（使用本地 mock 服务） |
| GitHub 只读 | 先校验 `owner/repo` 并勾选只读授权；只发 `GET /repos/{repo}` 与 `/commits/{branch}`；显示固定 SHA；403 回基础且不猜 SHA；不写仓库、不读取私库 | 本地 mock：未授权拒绝、只读 GET、固定 SHA 带入 Goal、403 降级、撤销后回到 AI-only |
| OpenAI 兼容 API | 仅允许 HTTPS 或本机 HTTP 回环端点；`GET /models` 验连接，`POST /chat/completions` 只给受控建议，不自动改 Goal；未授权不调用；401/403 清会话并回基础，500/429 保留草稿与连接 | 本地 mock：不安全端点拒绝、未授权不外发、500/429/401、撤销、综合模式 |
| 授权/存储 | AI/GitHub 同意与密钥只在 `sessionStorage`，偏好（字号、endpoint/model、repo/ref）在 `localStorage`；刷新保持会话连接，密钥不跨浏览器会话；提供撤销按钮 | 70 项检查的同意、撤销、刷新、离线恢复与存储断言 |
| 搜索/键盘 | `Ctrl+K`、`/`、Escape、Enter、Tab 焦点循环与可见焦点；搜索索引来自真实内容；查询文本转义 | 70 项检查中的搜索、焦点、XSS 与键盘导航检查 |
| 无 JavaScript 回退 | 增强层默认隐藏；禁用脚本时只显示原内容与旧锚点；启用后 `r31-enhanced` 生效 | 无 JS 检查：旧内容可读、五频道增强层隐藏 |

## 4. 保留与不扩大范围

- 当前内容：97 条解法、46 章、58 条术语（原 95/46/58 + 新增 `ui-10`、`ui-11`，详见阶段 C）。
- 旧 ID、旧路由、旧别名、旧下载文件与原有合同均保留；未删除历史，未强推，未合并 main，未部署 Pages，未创建 Release。
- 不引入无必要框架或重量级依赖；没有安装第三方技能，没有把项目数据外发到真实服务。

## 5. 复跑

```bash
node scripts/build.mjs
# 先在仓库根另开终端运行本地 HTTP 服务（测试脚本默认访问 127.0.0.1:4174）：
python3 -m http.server 4174 --bind 127.0.0.1
node docs/ui-ux-v5.4-r3.1/phase-d/tests/verify-formal.mjs
```

阶段 D 的真实 HTTP、截图与差分入口见 [`../phase-d/README.md`](../phase-d/README.md)。本文件只陈述阶段 B 的实现与证据范围，不代替阶段 D 门禁或用户最终验收。
