# 阶段 A 原型验证摘要

> 范围：仅三套阶段 A 候选原型；**不是** DESIGN_APPROVED、**不是**正式工程验证或阶段 D 视觉一致性。

- 生成时间（UTC）：2026-12-25T00:40:57.421Z
- 环境：真实本机 Chrome（CDP）、真实 HTTP 环回静态服务；桌面 1440×980、移动 390×844。
- 结果：**186 项检查，186 通过，0 失败**。
- 截图：34 张（`screenshots/`）；导出样例：`evidence/exports/`。
- 服务请求：115 条，仅静态 GET/HEAD。

## 口径与限制

- Prototype verification uses real Chrome and real HTTP, but does not exercise the formal site build.
- Offline check is local-loaded-page draft continuation via CDP navigator.onLine=false; not an offline reload/PWA test.
- Connection states are simulated explanation text only; no real GitHub or AI authorization was requested.
- No third-party skills installed; no project data sent externally.

## 失败/待处理项

本次自动化检查无失败项。

## 逐项结果

| 候选 | 检查 | 结果 | 摘要 |
|---|---|---|---|
| a:routes | route-smoke-01-home | PASS | {"route":"home","len":710,"hasBad":false,"overflowX":false,"hash":"#home","h1":"先别翻完\n整个百科。\n你现在，\n卡在哪一步？"} |
| a:routes | route-smoke-02-diagnose | PASS | {"route":"diagnose","len":447,"hasBad":false,"overflowX":false,"hash":"#diagnose","h1":"先判断现状，\n再决定下一步。"} |
| a:routes | route-smoke-03-needs | PASS | {"route":"needs","len":1020,"hasBad":false,"overflowX":false,"hash":"#needs","h1":"只回答你现在知道的。\n不确定，也是一种回答。"} |
| a:routes | route-smoke-04-feedback | PASS | {"route":"feedback","len":368,"hasBad":false,"overflowX":false,"hash":"#feedback","h1":"看不懂报告，\n先拆成三层。"} |
| a:routes | route-smoke-05-flow | PASS | {"route":"flow","len":353,"hasBad":false,"overflowX":false,"hash":"#flow","h1":"不是每一步都做。\n缺什么，补什么。"} |
| a:routes | route-smoke-06-goal | PASS | {"route":"goal","len":804,"hasBad":false,"overflowX":false,"hash":"#goal","h1":"把选择收成草案，\n签发仍然由你决定。"} |
| a:routes | route-smoke-07-ui | PASS | {"route":"ui","len":622,"hasBad":false,"overflowX":false,"hash":"#ui","h1":"好设计的标准，\n是实际运行也一致。"} |
| a:routes | route-smoke-08-maint | PASS | {"route":"maint","len":893,"hasBad":false,"overflowX":false,"hash":"#maint","h1":"先减，再加。"} |
| a:routes | route-smoke-09-test | PASS | {"route":"test","len":792,"hasBad":false,"overflowX":false,"hash":"#test","h1":"不能只看接口 200。"} |
| a:routes | route-smoke-10-commands | PASS | {"route":"commands","len":6687,"hasBad":false,"overflowX":false,"hash":"#commands","h1":"95 条解法，\n复制就能用。"} |
| a:routes | route-smoke-11-command | PASS | {"route":"command?id=ui-01","len":508,"hasBad":false,"overflowX":false,"hash":"#command?id=ui-01","h1":"设计 UI/UX：先确定用户旅程与信息架构"} |
| a:routes | route-smoke-12-favorites | PASS | {"route":"favorites","len":196,"hasBad":false,"overflowX":false,"hash":"#favorites","h1":"收藏与最近使用。"} |
| a:routes | route-smoke-13-environment | PASS | {"route":"environment","len":540,"hasBad":false,"overflowX":false,"hash":"#environment","h1":"连接可以失败，\n基础能力不该消失。"} |
| a:routes | route-smoke-14-database | PASS | {"route":"database","len":229,"hasBad":false,"overflowX":false,"hash":"#database","h1":"数据库配置助手。"} |
| a:routes | route-smoke-15-tools | PASS | {"route":"tools","len":1034,"hasBad":false,"overflowX":false,"hash":"#tools","h1":"四种宿主，\n一套通用指令。"} |
| a:routes | route-smoke-16-library | PASS | {"route":"library?tab=chapters","len":1442,"hasBad":false,"overflowX":false,"hash":"#library?tab=chapters","h1":"内容没有缩水，\n只是放在该在的地方。"} |
| a:routes | route-smoke-17-library | PASS | {"route":"library?tab=glossary","len":3506,"hasBad":false,"overflowX":false,"hash":"#library?tab=glossary","h1":"内容没有缩水，\n只是放在该在的地方。"} |
| a:routes | route-smoke-18-thinking | PASS | {"route":"thinking","len":857,"hasBad":false,"overflowX":false,"hash":"#thinking","h1":"先问对问题，\n再找方法。"} |
| a:routes | route-smoke-19-atlas | PASS | {"route":"atlas","len":2783,"hasBad":false,"overflowX":false,"hash":"#atlas","h1":"36 个 p tack 技能对照，\n以及 18 份研究来源。"} |
| a:routes | layout-desktop-home | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1202,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLe |
| a:routes | layout-desktop-needs | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1961,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLe |
| a:routes | layout-desktop-goal | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1594,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLe |
| a:routes | layout-mobile-home | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":2241,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLeng |
| a:routes | layout-mobile-needs | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":2908,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLeng |
| a:routes | layout-mobile-goal | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":2344,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLeng |
| a:routes | home-no-external-resource | PASS | {"count":2,"external":[]} |
| a:routes | home-cta-to-needs | PASS | #needs |
| a:routes | keyboard-tab-moves-focus | PASS | {"before":{"tag":"A","id":"","cls":"","name":"","text":"我的研发导航"},"after":{"tag":"A","id":"","cls":"","name":"","text":"项目诊断"}} |
| a:routes | keyboard-focus-indicator-visible | PASS | {"outlineStyle":"solid","outlineWidth":"3px","boxShadow":"none"} |
| a:routes | needs-native-radio-arrow-key | PASS | {"qFirst":{"name":"baseline","value":"greenfield"},"needState":{"checked":[{"name":"baseline","value":"brownfield"}],"questions":4,"allVisib |
| a:routes | needs-four-questions-one-page | PASS | {"questions":4,"allVisible":true} |
| a:routes | needs-partial-answer-reaches-brief | PASS | {"exists":true,"head":"我的研发导航\n项目诊断\n需求发现\n读懂 Agent 反馈\n我的研发导航 / 选择式需求发现\n只回答你现在知道的。\n不确定，也是一种回答。\n\n四道题，只问影响方向的事。四题同页可随时改选或留作待确认；我们会把已确认、待确 |
| a:routes | needs-edit-returns-with-answers | PASS | {"questions":4,"allVisible":true,"checked":1} |
| a:routes | needs-to-goal-route | PASS | #goal |
| a:routes | goal-validation-pass | PASS | ✓ 统一草案结构校验通过 · 1 项任务 · 1 项验收 · 待确认 4 项 |
| a:routes | goal-json-parses | PASS | {   "$schema": "urn:ade-handbook:schema:goal-draft:0.1.0",   "schemaVersion": "0.1.0",   "status": "draft",   "title": "待命名目标",   "objective |
| a:routes | goal-draft-contract | PASS | {"validShape":true,"statusDraft":true,"notIssued":true,"objective":true,"tasks":1,"acceptance":1,"unknowns":4,"draftId":"draft-975e1b4e","sc |
| a:routes | goal-deterministic-regenerate | PASS | {"same":true,"first":"draft-975e1b4e"} |
| a:routes | preview-markdown-contains-objective | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| a:routes | preview-json-parses | PASS |  |
| a:routes | preview-json-draft-shape | PASS | {"validShape":true,"statusDraft":true,"notIssued":true,"objective":true,"tasks":1,"acceptance":1,"unknowns":4,"draftId":"draft-975e1b4e","sc |
| a:routes | copy-markdown-works | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| a:routes | copy-json-works-and-not-issued | PASS | {   "$schema": "urn:ade-handbook:schema:goal-draft:0.1.0",   "schemaVersion": "0.1.0",   "status": "draft",   "title": "待命名目标",   "objective |
| a:routes | download-creates-both-files | PASS | ["待命名目标-draft-975e1b4e.json","待命名目标-draft-975e1b4e.md"] |
| a:routes | downloaded-markdown-matches-export | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| a:routes | downloaded-json-parses-draft | PASS | {"draftId":"draft-975e1b4e","status":"draft","issued":false} |
| a:routes | downloads-match-preview-and-clipboard | PASS | {"fileDraft":"draft-975e1b4e","previewDraft":"draft-975e1b4e","clipboardDraft":"draft-975e1b4e","clipboardMdLength":1074,"fileMdLength":1074 |
| a:routes | local-draft-persisted | PASS | ["ade.phase-a.v1.focus.overrides","ade.phase-a.v1.focus.answers","ade.phase-a.v1.focus.lastPreview"] |
| a:routes | persistence-restores-objective-after-reload | PASS | 阶段 A 审定：验证离线本地草案可导出且仍为未签发 |
| a:routes | offline-local-draft-continues | PASS | {"online":false,"offlineText":"# 待命名目标\n\n> 状态：DRAFT · 未签发 · 授权人：无 · 不执行\n> 仅生成草案；不签发、不执行、不调用 AI 或外部服务。\n> Schema：urn:ade-handbook:schema:go |
| a:routes | offline-simulated-not-network-verified | PASS | navigator.onLine=false via CDP; this is a local-loaded-page degradation check, not an offline reload/PWA test. |
| a:routes | search-keyboard-open | PASS | {"focused":true,"opened":true} |
| a:routes | search-input-autofocus | PASS |  |
| a:routes | search-real-input-has-results | PASS | {"text":"找到 14 条（最多显示 14 条）\n\n解法\nGoal 已经在跑：进度、证据与下一批次\n调研、设计与技术选型 · 原创通用指令；待真实宿主实测 · plan-13\n解法\n长时 Goal 的黑匣子：看懂 Agent 整夜做了什么\nAgent 自身出问 |
| a:routes | search-escape-closes | PASS |  |
| a:routes | search-focus-restored | PASS | {"tag":"BUTTON","id":"openSearch","cls":"tool-btn","name":"","text":"搜索\n⌘K"} |
| a:routes | connect-keyboard-open | PASS | {"focused":true,"open":true} |
| a:routes | connect-modes-and-evidence-boundary-shown | PASS | {"missing":[],"text":"当前状态（模拟，不是实测）\n基础 · 始终可用\n\n本地规则、需求发现、Goal 草案、现有知识库与可复制指令。离线或连接失败不丢输入。\n\nAI · 未连接\n\n不调用任何模型。若正式接入，只可在授权范围内给出建议，不能删必填 |
| a:routes | connect-escape-closes | PASS |  |
| a:routes | connect-focus-restored | PASS | {"tag":"BUTTON","id":"openConnect","cls":"tool-btn status-btn","name":"","text":"未连接 · 基础可用"} |
| b:routes | route-smoke-01-home | PASS | {"route":"home","len":797,"hasBad":false,"overflowX":false,"hash":"#home","h1":"卡住的时候，\n先找对路。"} |
| b:routes | route-smoke-02-diagnose | PASS | {"route":"diagnose","len":383,"hasBad":false,"overflowX":false,"hash":"#diagnose","h1":"先只读，再下判断。"} |
| b:routes | route-smoke-03-needs | PASS | {"route":"needs","len":802,"hasBad":false,"overflowX":false,"hash":"#needs","h1":"四道题，在一页里看清。"} |
| b:routes | route-smoke-04-feedback | PASS | {"route":"feedback","len":330,"hasBad":false,"overflowX":false,"hash":"#feedback","h1":"把报告拆成三层，\n就不容易被“做完了”吓住。"} |
| b:routes | route-smoke-05-flow | PASS | {"route":"flow","len":423,"hasBad":false,"overflowX":false,"hash":"#flow","h1":"八站路牌，\n按需要出发。"} |
| b:routes | route-smoke-06-goal | PASS | {"route":"goal","len":1009,"hasBad":false,"overflowX":false,"hash":"#goal","h1":"边改边看，\n草案自己证明一致。"} |
| b:routes | route-smoke-07-ui | PASS | {"route":"ui","len":827,"hasBad":false,"overflowX":false,"hash":"#ui","h1":"设计不是画完就算，\n要让真实产品也对得上。"} |
| b:routes | route-smoke-08-maint | PASS | {"route":"maint","len":867,"hasBad":false,"overflowX":false,"hash":"#maint","h1":"先减，再加。"} |
| b:routes | route-smoke-09-test | PASS | {"route":"test","len":767,"hasBad":false,"overflowX":false,"hash":"#test","h1":"不只看接口 200。"} |
| b:routes | route-smoke-10-commands | PASS | {"route":"commands","len":6683,"hasBad":false,"overflowX":false,"hash":"#commands","h1":"95 条解法，\n拿来就能复制。"} |
| b:routes | route-smoke-11-command | PASS | {"route":"command?id=ui-01","len":489,"hasBad":false,"overflowX":false,"hash":"#command?id=ui-01","h1":"设计 UI/UX：先确定用户旅程与信息架构"} |
| b:routes | route-smoke-12-favorites | PASS | {"route":"favorites","len":157,"hasBad":false,"overflowX":false,"hash":"#favorites","h1":"收藏与最近使用。"} |
| b:routes | route-smoke-13-environment | PASS | {"route":"environment","len":528,"hasBad":false,"overflowX":false,"hash":"#environment","h1":"连接可以失败，\n基础能力不能跟着消失。"} |
| b:routes | route-smoke-14-database | PASS | {"route":"database","len":225,"hasBad":false,"overflowX":false,"hash":"#database","h1":"数据库配置助手。"} |
| b:routes | route-smoke-15-tools | PASS | {"route":"tools","len":1032,"hasBad":false,"overflowX":false,"hash":"#tools","h1":"四种宿主，\n一套通用指令。"} |
| b:routes | route-smoke-16-library | PASS | {"route":"library?tab=chapters","len":1432,"hasBad":false,"overflowX":false,"hash":"#library?tab=chapters","h1":"内容没有缩水，\n只是按需展开。"} |
| b:routes | route-smoke-17-library | PASS | {"route":"library?tab=glossary","len":3496,"hasBad":false,"overflowX":false,"hash":"#library?tab=glossary","h1":"内容没有缩水，\n只是按需展开。"} |
| b:routes | route-smoke-18-thinking | PASS | {"route":"thinking","len":811,"hasBad":false,"overflowX":false,"hash":"#thinking","h1":"先问对问题，再找方法。"} |
| b:routes | route-smoke-19-atlas | PASS | {"route":"atlas","len":2847,"hasBad":false,"overflowX":false,"hash":"#atlas","h1":"36 个技能对照，\n18 份研究来源。"} |
| b:routes | layout-desktop-home | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1420,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLe |
| b:routes | layout-desktop-needs | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1617,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLe |
| b:routes | layout-desktop-goal | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1739,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLe |
| b:routes | layout-mobile-home | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":2683,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLeng |
| b:routes | layout-mobile-needs | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":2651,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLeng |
| b:routes | layout-mobile-goal | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":3095,"overflowX":false,"bodyFontPx":17,"mainFontPx":17,"mainTextLeng |
| b:routes | home-no-external-resource | PASS | {"count":4,"external":[]} |
| b:routes | home-cta-to-needs | PASS | #needs |
| b:routes | keyboard-tab-moves-focus | PASS | {"before":{"tag":"A","id":"","cls":"","name":"","text":"我的研发导航"},"after":{"tag":"A","id":"","cls":"","name":"","text":"项目诊断"}} |
| b:routes | keyboard-focus-indicator-visible | PASS | {"outlineStyle":"solid","outlineWidth":"3px","boxShadow":"none"} |
| b:routes | needs-native-radio-updates-live-brief | PASS | {"qFirst":{"name":"b-baseline","value":"greenfield"},"needState":{"checked":[{"name":"b-baseline","value":"brownfield"}],"submitDisabled":fa |
| b:routes | needs-partial-selection-count | PASS | {"count":"2/4\n已回答","submitDisabled":false} |
| b:routes | needs-partial-brief-semantics | PASS | {"exists":true,"head":"我的研发导航\n项目诊断\n需求发现\n读懂 Agent 反馈\n1\nSTOP 01\n判断现状\n2\nSTOP 02\n发现需求\n3\nSTOP 03\n形成 Goal\n4\nSTOP 04\n真实产品验证\n已确认 2/4 |
| b:routes | needs-edit-returns-with-answers | PASS | {"checked":2,"submit":true} |
| b:routes | needs-to-goal-route | PASS | #goal |
| b:routes | goal-live-validation-pass | PASS | 完整研发流程 Goal 工作台 UI / UX 设计与验收 整理与重构 测试与发布 1 STOP 01 判断现状 2 STOP 02 发现需求 3 STOP 03 形成 Goal 4 STOP 04 真实产品验证 完整研发流程 / GOAL 工作台 边改边看， 草案自己证明一致。 |
| b:routes | goal-json-parses | PASS | {   "$schema": "urn:ade-handbook:schema:goal-draft:0.1.0",   "schemaVersion": "0.1.0",   "status": "draft",   "title": "待命名目标",   "objective |
| b:routes | goal-draft-contract | PASS | {"validShape":true,"statusDraft":true,"notIssued":true,"objective":true,"tasks":1,"acceptance":1,"unknowns":3,"draftId":"draft-04955189","sc |
| b:routes | goal-deterministic-same-input | PASS | {"same":true,"first":"draft-04955189"} |
| b:routes | preview-markdown-contains-objective | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| b:routes | preview-json-parses | PASS |  |
| b:routes | preview-json-draft-shape | PASS | {"validShape":true,"statusDraft":true,"notIssued":true,"objective":true,"tasks":1,"acceptance":1,"unknowns":3,"draftId":"draft-04955189","sc |
| b:routes | copy-markdown-works | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| b:routes | copy-json-works-and-not-issued | PASS | {   "$schema": "urn:ade-handbook:schema:goal-draft:0.1.0",   "schemaVersion": "0.1.0",   "status": "draft",   "title": "待命名目标",   "objective |
| b:routes | download-creates-both-files | PASS | ["待命名目标-draft-04955189.json","待命名目标-draft-04955189.md"] |
| b:routes | downloaded-markdown-matches-export | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| b:routes | downloaded-json-parses-draft | PASS | {"draftId":"draft-04955189","status":"draft","issued":false} |
| b:routes | downloads-match-preview-and-clipboard | PASS | {"fileDraft":"draft-04955189","previewDraft":"draft-04955189","clipboardDraft":"draft-04955189","clipboardMdLength":1048,"fileMdLength":1048 |
| b:routes | local-draft-persisted | PASS | ["ade.phase-a.v1.wayfinder.overrides","ade.phase-a.v1.wayfinder.briefLocked","ade.phase-a.v1.wayfinder.answers"] |
| b:routes | persistence-restores-objective-after-reload | PASS | 阶段 A 审定：验证离线本地草案可导出且仍为未签发 |
| b:routes | offline-local-draft-continues | PASS | {"online":false,"offlineText":"目标\n\n阶段 A 审定：验证离线本地草案可导出且仍为未签发（离线继续编辑）\n\n基线与使用者\n已有项目（棕地）\n个人自用\n范围 · 包含\n\n待确认\n\n非目标\n不部署到生产、不删除历史或数据、不扩大 |
| b:routes | offline-simulated-not-network-verified | PASS | navigator.onLine=false via CDP; local loaded-page draft only, not offline reload. |
| b:routes | search-keyboard-open | PASS | {"focused":true,"opened":true} |
| b:routes | search-input-autofocus | PASS |  |
| b:routes | search-real-input-has-results | PASS | {"text":"找到 12 条本机内容结果 · 点击打开对应条目\n\n指令\nGoal 已经在跑：进度、证据与下一批次\n调研、设计与技术选型 · 原创通用指令；待真实宿主实测 · Agent 说完成了或工作时间很长，我不知道实际做了什么。\n指令\n长时 Goal 的黑匣子 |
| b:routes | search-escape-closes | PASS |  |
| b:routes | search-focus-restored | PASS | {"tag":"BUTTON","id":"openSearch","cls":"b-tool","name":"","text":"搜索\n⌘K"} |
| b:routes | connect-keyboard-open | PASS | {"focused":true,"open":true} |
| b:routes | connect-modes-and-evidence-boundary-shown | PASS | {"missing":[],"text":"当前模拟状态\n基础 · 可用\n\n本地规则、需求选择、Goal 草案、内容库与复制指令。离线、连接失败时保留输入。\n\nAI · 未连接\n\n不调用模型。正式接入后 AI 建议不可删必填字段，不能替代人工验收。\n\nGitHu |
| b:routes | connect-escape-closes | PASS |  |
| b:routes | connect-focus-restored | PASS | {"tag":"BUTTON","id":"openConnect","cls":"b-tool tool-status","name":"","text":"离线启动"} |
| c:routes | route-smoke-01-home | PASS | {"route":"home","len":899,"hasBad":false,"overflowX":false,"hash":"#home","h1":"不要猜下一站，\n先看信号。"} |
| c:routes | route-smoke-02-diagnose | PASS | {"route":"diagnose","len":321,"hasBad":false,"overflowX":false,"hash":"#diagnose","h1":"先只读，再下判断。"} |
| c:routes | route-smoke-03-needs | PASS | {"route":"needs","len":747,"hasBad":false,"overflowX":false,"hash":"#needs","h1":"把想法压成四条信号。"} |
| c:routes | route-smoke-04-feedback | PASS | {"route":"feedback","len":327,"hasBad":false,"overflowX":false,"hash":"#feedback","h1":"把报告拆成三层，\n不被“做完了”吓住。"} |
| c:routes | route-smoke-05-flow | PASS | {"route":"flow","len":423,"hasBad":false,"overflowX":false,"hash":"#flow","h1":"八站路牌，\n按需要出发。"} |
| c:routes | route-smoke-06-goal | PASS | {"route":"goal","len":935,"hasBad":false,"overflowX":false,"hash":"#goal","h1":"三步装订，\n右边就是成品草案。"} |
| c:routes | route-smoke-07-ui | PASS | {"route":"ui","len":762,"hasBad":false,"overflowX":false,"hash":"#ui","h1":"设计不是画完就算，\n要让真实产品也对得上。"} |
| c:routes | route-smoke-08-maint | PASS | {"route":"maint","len":867,"hasBad":false,"overflowX":false,"hash":"#maint","h1":"先减，再加。"} |
| c:routes | route-smoke-09-test | PASS | {"route":"test","len":767,"hasBad":false,"overflowX":false,"hash":"#test","h1":"不只看接口 200。"} |
| c:routes | route-smoke-10-commands | PASS | {"route":"commands","len":6683,"hasBad":false,"overflowX":false,"hash":"#commands","h1":"95 条解法，\n拿来就能复制。"} |
| c:routes | route-smoke-11-command | PASS | {"route":"command?id=ui-01","len":489,"hasBad":false,"overflowX":false,"hash":"#command?id=ui-01","h1":"设计 UI/UX：先确定用户旅程与信息架构"} |
| c:routes | route-smoke-12-favorites | PASS | {"route":"favorites","len":157,"hasBad":false,"overflowX":false,"hash":"#favorites","h1":"收藏与最近使用。"} |
| c:routes | route-smoke-13-environment | PASS | {"route":"environment","len":528,"hasBad":false,"overflowX":false,"hash":"#environment","h1":"连接可以失败，\n基础能力不能跟着消失。"} |
| c:routes | route-smoke-14-database | PASS | {"route":"database","len":225,"hasBad":false,"overflowX":false,"hash":"#database","h1":"数据库配置助手。"} |
| c:routes | route-smoke-15-tools | PASS | {"route":"tools","len":1032,"hasBad":false,"overflowX":false,"hash":"#tools","h1":"四种宿主，\n一套通用指令。"} |
| c:routes | route-smoke-16-library | PASS | {"route":"library?tab=chapters","len":1432,"hasBad":false,"overflowX":false,"hash":"#library?tab=chapters","h1":"内容没有缩水，\n只是按需展开。"} |
| c:routes | route-smoke-17-library | PASS | {"route":"library?tab=glossary","len":3496,"hasBad":false,"overflowX":false,"hash":"#library?tab=glossary","h1":"内容没有缩水，\n只是按需展开。"} |
| c:routes | route-smoke-18-thinking | PASS | {"route":"thinking","len":811,"hasBad":false,"overflowX":false,"hash":"#thinking","h1":"先问对问题，再找方法。"} |
| c:routes | route-smoke-19-atlas | PASS | {"route":"atlas","len":2846,"hasBad":false,"overflowX":false,"hash":"#atlas","h1":"36 个技能对照，\n18 份研究来源。"} |
| c:routes | layout-desktop-home | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1320,"overflowX":false,"bodyFontPx":16,"mainFontPx":16,"mainTextLe |
| c:routes | layout-desktop-needs | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1408,"overflowX":false,"bodyFontPx":16,"mainFontPx":16,"mainTextLe |
| c:routes | layout-desktop-goal | PASS | {"viewport":{"width":1440,"height":980},"scrollWidth":1440,"scrollHeight":1348,"overflowX":false,"bodyFontPx":16,"mainFontPx":16,"mainTextLe |
| c:routes | layout-mobile-home | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":2714,"overflowX":false,"bodyFontPx":16,"mainFontPx":16,"mainTextLeng |
| c:routes | layout-mobile-needs | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":2443,"overflowX":false,"bodyFontPx":16,"mainFontPx":16,"mainTextLeng |
| c:routes | layout-mobile-goal | PASS | {"viewport":{"width":390,"height":844},"scrollWidth":390,"scrollHeight":2270,"overflowX":false,"bodyFontPx":16,"mainFontPx":16,"mainTextLeng |
| c:routes | home-no-external-resource | PASS | {"count":4,"external":[]} |
| c:routes | home-cta-to-needs | PASS | #needs |
| c:routes | keyboard-tab-moves-focus | PASS | {"before":{"tag":"A","id":"","cls":"","name":"","text":"我的研发导航"},"after":{"tag":"A","id":"","cls":"","name":"","text":"项目诊断"}} |
| c:routes | keyboard-focus-indicator-visible | PASS | {"outlineStyle":"solid","outlineWidth":"3px","boxShadow":"none"} |
| c:routes | needs-native-radio-arrow-updates-cockpit | PASS | {"qFirst":{"name":"sig-baseline","value":"greenfield"},"needState":{"checked":[{"name":"sig-baseline","value":"brownfield"}],"submitDisabled |
| c:routes | unsure-preset-stays-pending | PASS | {"checked":4,"submitDisabled":false,"meter":"4/4","verdict":"研判卡 · 实时\n全部待确认\n先不下结论，\n把待确认留白。\n\n只把你点过的选项算作已确认。“不确定”和未回答不会暗地里变成事实。\n\n项目从哪里开 |
| c:routes | needs-clear-resets-selection-and-submit | PASS | {"meter":"0/4","disabled":true,"checked":0} |
| c:routes | needs-partial-selection-cockpit | PASS | {"meter":"2/4","submitDisabled":false,"tag":"2/4 已确认","verdict":"研判卡 · 实时\n2/4 已确认\n草案轮廓出现，\n还有空白。\n\n只把你点过的选项算作已确认。“不确定”和未回答不会暗地里变成事实。\n\n项 |
| c:routes | needs-partial-brief-semantics | PASS | {"exists":true,"head":"我的研发导航\n项目诊断\n需求发现\n读懂 Agent 反馈\n我的研发导航 / 研判简报\n需求信号\n已收束。\n\n已确认 2/4 · 存在待确认 本地确定性 · 非 AI · 未外发\n\n2/4\n信号已选 · 已收束\n |
| c:routes | needs-to-goal-route | PASS | #goal |
| c:routes | goal-step1-editable-valid | PASS | {"valid":"✓ 结构有效","prevDisabled":true,"editor":true} |
| c:routes | goal-step2-boundaries | PASS | {"next":true,"prevDisabled":false,"constraints":true,"scope":true} |
| c:routes | goal-step3-acceptance | PASS | {"nextDisabled":true,"acceptance":true,"confirm":true} |
| c:routes | goal-manual-confirmation-is-tracked-not-signoff | PASS | {"count":"1","pill":true} |
| c:routes | preview-markdown-contains-objective | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| c:routes | preview-json-parses | PASS |  |
| c:routes | preview-json-draft-shape | PASS | {"validShape":true,"statusDraft":true,"notIssued":true,"objective":true,"tasks":1,"acceptance":1,"unknowns":3,"draftId":"draft-c48b0ff2","sc |
| c:routes | copy-markdown-works | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| c:routes | copy-json-works-and-not-issued | PASS | {   "$schema": "urn:ade-handbook:schema:goal-draft:0.1.0",   "schemaVersion": "0.1.0",   "status": "draft",   "title": "待命名目标",   "objective |
| c:routes | download-creates-both-files | PASS | ["待命名目标-draft-c48b0ff2.json","待命名目标-draft-c48b0ff2.md"] |
| c:routes | downloaded-markdown-matches-export | PASS | # 待命名目标  > 状态：DRAFT · 未签发 · 授权人：无 · 不执行 > 仅生成草案；不签发、不执行、不调用 AI 或外部服务。 > Schema：urn:ade-handbook:schema:goal-draft:0.1.0 · 版本 0.1.0 · draftId |
| c:routes | downloaded-json-parses-draft | PASS | {"draftId":"draft-c48b0ff2","status":"draft","issued":false} |
| c:routes | downloads-match-preview-and-clipboard | PASS | {"fileDraft":"draft-c48b0ff2","previewDraft":"draft-c48b0ff2","clipboardDraft":"draft-c48b0ff2","clipboardMdLength":1044,"fileMdLength":1044 |
| c:routes | local-draft-persisted | PASS | ["ade.phase-a.v1.signal.overrides","ade.phase-a.v1.signal.briefOpen","ade.phase-a.v1.signal.answers","ade.phase-a.v1.signal.goalStep","ade.p |
| c:routes | persistence-restores-goal-step-and-confirmations | PASS | {"restoredStep":"2","valid":"✓ 结构有效","confirm":"1"} |
| c:routes | persistence-restores-objective-after-reload | PASS | {"value":"阶段 A 审定：验证离线本地草案可导出且仍为未签发","valid":"✓ 结构有效","confirm":"1"} |
| c:routes | offline-local-draft-continues | PASS | {"online":false,"offlineText":"待命名目标\n\ndraft-03716b10\nurn:ade-handbook:schema:goal-draft:0.1.0 · status draft\n\n结构校验通过\n全新项目（绿地）\n个人自用\n人 |
| c:routes | offline-simulated-not-network-verified | PASS | navigator.onLine=false via CDP; local loaded-page draft only, not offline reload. |
| c:routes | search-keyboard-open | PASS | {"focused":true,"opened":true} |
| c:routes | search-input-autofocus | PASS |  |
| c:routes | search-real-input-has-results | PASS | {"text":"找到 12 条本机快照结果 · 点击打开对应条目\n\n指令\nGoal 已经在跑：进度、证据与下一批次\n调研、设计与技术选型 · 原创通用指令；待真实宿主实测 · Agent 说完成了或工作时间很长，我不知道实际做了什么。\n指令\n长时 Goal 的黑匣子 |
| c:routes | search-escape-closes | PASS |  |
| c:routes | search-focus-restored | PASS | {"tag":"BUTTON","id":"openSearch","cls":"k-button","name":"","text":"⌕\n搜索\n⌘K"} |
| c:routes | connect-keyboard-open | PASS | {"focused":true,"open":true} |
| c:routes | connect-modes-and-evidence-boundary-shown | PASS | {"missing":[],"text":"当前模拟状态\n基础 · 可用\n\n本地规则、需求选择、Goal 草案、内容库与复制指令。离线、连接失败时保留输入。\n\nAI · 未连接\n\n不调用模型。正式接入后 AI 建议不可删必填字段，不能替代人工验收。\n\nGitHu |
| c:routes | connect-escape-closes | PASS |  |
| c:routes | connect-focus-restored | PASS | {"tag":"BUTTON","id":"openConnect","cls":"signal-chip","name":"","text":"GitHub 未连接"} |
| run | no-uncaught-browser-exceptions | PASS | [] |
| a | no-js-fallback-visible | PASS | {"missing":[],"text":"跳到主要内容\n\n无脚本回退 · 内容仍可阅读\n\nADE 焦点台 · 先决定下一步\n\n这是阶段 A 候选 A 的静态回退。交互式选择、Goal 生成与搜索需要 JavaScript；没有脚本时，你仍可直接打开原有正式百科并复制 |
| b | no-js-fallback-visible | PASS | {"missing":[],"text":"跳到主要内容\n\n无脚本回退 · 静态可读\n\nADE 路标 · 先看地图，再迈一步\n\n这是阶段 A 候选 B 的静态回退。交互式选择、Goal 生成和搜索需要 JavaScript；没有脚本时，仍可直接打开正式 ADE 百科并 |
| c | no-js-fallback-visible | PASS | {"missing":[],"text":"跳到主要内容\nADE\n信号台\nV5.4 R3.1 · 候选 C\nAI 未连接\nGitHub 未连接\n⌕\n搜索\n⌘K\n信号台需要 JavaScript 才能运行可点击交互\n\n这是阶段 A 设计原型，不是正式产品。无  |

## 测量记录（演示口径，不是正式视觉基线）

| 候选 | 视口 | 路由 | scrollWidth | overflowX | H1 | 按钮 | 链接 | 正文长度 |
|---|---|---|---|---|---|---|---|---|
| a | desktop 1440×980 | home | 1440 | false | 61.2px | 7 | 15 | 710 |
| a | desktop 1440×980 | needs | 1440 | false | 52px | 4 | 12 | 1020 |
| a | desktop 1440×980 | goal | 1440 | false | 52px | 4 | 13 | 804 |
| a | mobile 390×844 | home | 390 | false | 41.34px | 7 | 15 | 710 |
| a | mobile 390×844 | needs | 390 | false | 31.2px | 4 | 12 | 1020 |
| a | mobile 390×844 | goal | 390 | false | 31.2px | 4 | 13 | 804 |
| b | desktop 1440×980 | home | 1440 | false | 73.6px | 2 | 24 | 797 |
| b | desktop 1440×980 | needs | 1440 | false | 51.2px | 4 | 15 | 802 |
| b | desktop 1440×980 | goal | 1440 | false | 51.2px | 10 | 16 | 1009 |
| b | mobile 390×844 | home | 390 | false | 43.68px | 2 | 24 | 797 |
| b | mobile 390×844 | needs | 390 | false | 33.54px | 4 | 15 | 802 |
| b | mobile 390×844 | goal | 390 | false | 33.54px | 10 | 16 | 1009 |
| c | desktop 1440×980 | home | 1440 | false | 76px | 2 | 29 | 899 |
| c | desktop 1440×980 | needs | 1440 | false | 58px | 7 | 12 | 747 |
| c | desktop 1440×980 | goal | 1440 | false | 58px | 15 | 13 | 935 |
| c | mobile 390×844 | home | 390 | false | 46.8px | 2 | 29 | 899 |
| c | mobile 390×844 | needs | 390 | false | 31px | 7 | 12 | 747 |
| c | mobile 390×844 | goal | 390 | false | 31px | 14 | 13 | 880 |
