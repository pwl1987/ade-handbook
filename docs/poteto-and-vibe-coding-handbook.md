# 土豆姐（@poteto）与 Top 50 Vibe Coding 大神 AI 编程完全手册

> **信息溯源说明**：
> - **一手原帖与长文**：通过 **FxTwitter API（`api.fxtwitter.com`）** 直接抓取 `@poteto`（`2069824386283319343`、`2094457600259842065`、`2097732320606507506`、`2102050467505430555`、`2123159537016533493`、`2130046873268334977`）、`@bcherny`（`2007179832300581177`、`2135821781680509089`）、`@karpathy`（`1886192184808149383`）及 `@shing19_eth`（`2131631652044677537`）等原帖与 X Articles。
> - **开源源码**：直接读取 **`cursor/plugins/pstack`** 仓库中的 `poteto-mode/SKILL.md`、60 个 Skill 与 22 个 Playbook 原文。
> - **社区图文与 50 位大神**：结合 `@miles_mazy`、`@leaf_sanren`、`@Yeeooc3`、`@realchendahuang`、`@AdrianPunk115`、`@Stanleysobest` 的 61 张长图解析，以及 50 位一线实践者的公开工程博客与开源项目整理而成。

---

## 目录
- [一、土豆姐（@poteto）底层世界观与管理学心法](#一土豆姐poteto底层世界观与管理学心法)
- [二、`pstack` 源码级架构解剖：4 层精密机器（60 Skills + 22 Playbooks）](#二pstack-源码级架构解剖4-层精密机器60-skills--22-playbooks)
- [三、土豆姐的 7 层确定性治理、自动化思维与实战补充细节](#三土豆姐的-7-层确定性治理自动化思维与实战补充细节)
- [四、零基础也能照抄的土豆姐 8 条捷径（含“大胆许愿”与 4 套自动化测试）](#四零基础也能照抄的土豆姐-8-条捷径含大胆许愿与-4-套自动化测试)
- [五、多 Agent 团队模板与 AI 个人知识库工程化（图文精华整合）](#五多-agent-团队模板与-ai-个人知识库工程化图文精华整合)
- [六、Top 50 Vibe Coding & Agentic Engineering 大神实战经验图谱](#六top-50-vibe-coding--agentic-engineering-大神实战经验图谱)
- [七、大神们的实战武器库：插件、Skills、MCP、Hooks 与高胜率 Prompt](#七大神们的实战武器库插件skillsmcphooks-与高胜率-prompt)
- [八、横跨 50 位大神的 7 条终极共识 & 3 阶段落地路线](#八横跨-50-位大神的-7-条终极共识--3-阶段落地路线)

---

## 一、土豆姐（@poteto）底层世界观与管理学心法

Lauren Tan（`@poteto`，React Compiler 核心团队成员、前 Meta/Netflix/Cursor 工程师，现于 xAI 主导 Grok Bot 工程化建设）开源了面向 Cursor 与 Claude Code 的工程化技能集 **`pstack`**。她依靠这套方法论实现**个人单月向生产环境合入 2,000～3,000 个 PR、团队单月约 1.1 万 PR、回退率稳在约 0.5%**。

她的核心哲学不是“写更好的 Prompt”，而是把 **Andy Grove《High Output Management（高产出管理）》** 的制造业与管理学框架直接平移到 AI Agent 协作上：

### 1. 三分钟鸡蛋（The Three-Minute Egg）与限制性步骤
*来源：《Loops You Can Trust》（`x.com/poteto/status/2069824386283319343`）*
- 早餐店里，煮鸡蛋需要 3 分钟（**Limiting Step / 限制性步骤**），烤吐司和冲咖啡再快到 1 秒，整份早餐依然要 3 分钟才能上桌。
- **映射到软件开发**：AI 写代码只需几秒，但**复现问题与验证结果（Verification）**往往依赖人类手动启动服务、点页面、看日志（煮鸡蛋）。只要人类还在充当“肉身代理（Human Proxy）”，并发跑 100 个 Agent 只会让你每天忙着 Review 和丢弃 100 份“AI 垃圾代码（Slop）”。

### 2. 管理杠杆（Managerial Leverage）：把一次经验变成永久资产
- AI Agent 就像**“一群才华横溢但患有失忆症的新员工（brilliant new hires with amnesia）”**。
- 每次踩坑只在对话框里口头纠正，杠杆率为 0；**“Build the Lever（造杠杆）”** 要求你把重复排查套路沉淀为**可复用的 CLI 工具、Linter、Skill 或 Playbook**。你只“磨刀”一次，此后所有 Agent 永久受益。

### 3. “欲速则先深”与无畏并发（Go Deep First → Fearless Parallelism）
- **“If you want to go fast, go deep first.”** 先把单个 Agent 的深度思考与自动验证闭环打磨到极度可靠，才能放心地开启 **Fearless Parallelism（无畏并发）**，让几十上百个 Cloud Agent 在后台或夜间无人值守地跑。

### 4. 倒置信任金字塔（The Inverse Trust Pyramid）
- **最宽底座**：代码库形态（类型系统、深模块、删死代码）+ 静态分析（Linter、Import 边界）
- **中坚层**：多层次自动化测试 + 形式化方法（TLA+ / Lean 4）+ 运行时断言/仿真（DST）
- **闭环层**：Agent 专用控制 CLI + 录屏/截图/Trace 证据 + 跨模型对抗评审
- **最窄尖端**：人类 Review——**人类只在已经信任“代码能跑通”的前提下，专注看架构与关键决策。**

---

## 二、`pstack` 源码级架构解剖：4 层精密机器（60 Skills + 22 Playbooks）

从 `cursor/plugins/pstack` 仓库结构来看，它是一个包含 **1 个主控路由器 + 22 个剧本（Playbooks） + 24 条工程原则（Principles） + 36 个专业技能（Skills）** 的严格工程系统：

### 第 1 层：主控路由器 `/poteto-mode`（`skills/poteto-mode/SKILL.md`）
输入 `/poteto-mode` 后，Agent 会被强制锁定以下 **Non-negotiables（不可妥协的铁律）**：
1. **首条回复必复述**：必须先用自己的话复述用户目标，并提出**能满足该目标的最小安全改动**，然后再动手。
2. **上下文穿透机制**：每当拉起子 Agent（`poteto-agent` 或 Project Worker）时，第一行指令必须是 `Read <path>/worker.md before anything else.`（确保子 Agent 继承全部规矩）。
3. **遇到分叉不问人，直接跑原型**：凡是能靠运行代码得出答案的分叉，禁止发问打断人类，直接按 `playbooks/prototype.md` 跑出结果再汇报。
4. **硬编码路由表**：
   - 写代码前 → 先明确 **Data Shape（数据结构）**；
   - 跨函数/模块边界 → 调 `architect`；
   - 多路并发扫图/赛马 → 调 `swarm`；多模型竞争最优解 → 调 `arena`；有争议的设计 → 调 `interrogate`；
   - 写任何文字（包括回复本身）→ 过一遍 `unslop`；文档/PR 描述 → 过 `technical-writing`；
   - 提交前 → 跑 `no-comments`（清理多余废话注释）；
   - 涉及性能数字 → 必过 `benchmark-checklist`；长耗时/无人值守任务 → 必开 `show-me-your-work`。

### 第 2 层：22 个场景剧本（`playbooks/`）
`/poteto-mode` 根据任务性质条件加载（省 Token）：
- **日常开发与重构**：`feature.md`、`bug-fix.md`、`refactoring.md`、`visual-parity.md`（视觉像素级对齐迁移）。
- **深度排查与性能**：`investigation.md`、`perf-issue.md`、`runtime-forensics.md`、`trace-forensics.md`、`hillclimb.md`（指标爬坡）。
- **原型与评测**：`prototype.md`、`eval.md`、`authoring-a-skill.md`。
- **自治与交付流水线**：`autonomous-run.md`、`autopilot-full.md`、`autopilot-stack.md`、`multi-phase-plan.md`、`opening-a-pr.md`、`babysit.md`、`shipping.md`。
- **会话与状态管理**：`session-pickup.md`、`pause-safely.md`、`worktree-cleanup.md`。

### 第 3 层：工程原则（`skills/principle-*`）
在 `pstack` 中，Agent 每次做设计决策都**必须完整读取并引用**触发到的 `principle-*` 文件：
- **Core 核心原则**：
  1. `principle-laziness-protocol`（懒惰协议：抵抗过度封装，优先删代码与最小 Diff）
  2. `principle-foundational-thinking`（基础思维：先定数据结构与共享状态隔离，脚手架优先于业务）
  3. `principle-redesign-from-first-principles`（第一性原理重设计：不叠补丁，按“第一天就这么设计”推演再渐进落地）
  4. `principle-attack-the-premise`（攻击前提：同一前提下连续两次失败**立刻停手**，写测试证伪前提）
  5. `principle-subtract-before-you-add`（先减后加：先砍死代码/废弃桩/啰嗦提示词，再在轻量底座上施工）
  6. `principle-minimize-reader-load`（最小化阅读负荷：内联单调用者包装、缩小变量作用域，30 秒内答出“X 从哪来、谁能改 X”）
  7. `principle-outcome-oriented-execution`（结果导向：向终态收敛，不留短命兼容层）
  8. `principle-experience-first`（体验优先：用户与下游维护者体验高于实现方便性）
  9. `principle-exhaust-the-design-space`（穷尽设计空间：无先例决策先做 2–3 个原型横向对比）
  10. `principle-build-the-lever`（造杠杆：非一次性苦力活必先造脚本/Codemod/CLI，工具才是评审交付物）
- **Architecture 架构原则**：
  11. `principle-model-the-domain`（领域建模：用状态机/判别联合/注册表消灭散落 `if/else` 与同步布尔标志）
  12. `principle-boundary-discipline`（边界纪律：校验放系统边界，内部信任类型，核心逻辑纯净）
  13. `principle-type-system-discipline`（类型系统纪律：Branded Types、外部数据过 Schema、`never` 穷尽、禁用 `as` 强转）
  14. `principle-make-operations-idempotent`（操作幂等性：临时文件原子重命名，支持崩溃重跑收敛）
  15. `principle-migrate-callers-then-delete-legacy-apis`（迁移调用方并同波次删除旧 API）
  16. `principle-separate-before-serializing-shared-state`（先隔离共享状态，每个 Worker 独立目录/Worktree，最后才考虑锁）
- **Verification 验证与交付原则**：
  17. `principle-prove-it-works`（证明它能跑：真实产物取证，拒绝“编译通过”）
  18. `principle-fix-root-causes`（治本不治标：追查首次做错决定的源头，禁用下游判空掩盖 Bug）
  19. `principle-sequence-verifiable-units`（拆分为可验证最小单元：先交失败测试再交修复）
  20. `principle-test-behavior-not-implementation`（测行为不测实现：通过公开接口断言外部可观测结果）
  21. `principle-explain-the-number`（解释每一个数字：写明决策阈值、Profile 瓶颈，排除缓存与空跑假象）

### 第 4 层：最具启发性的杀手级 Skill 拆解
1. **`/arena`（多模型设计竞技场）**：`Frame（3–6 条 Rubric）→ Fan out（多模型家族独立 Worktree 并发）→ Cross-judge（裁判严禁同厂商！）→ Pick & Graft（选底座并嫁接落选方案精华）→ Verify`。
2. **`/interrogate`（敌对模型拷问）**：让多模型当“黑粉”找死穴；**未用真实命令跑出失败输出的臆测与风格挑刺一律丢弃（Dropped）**。
3. **`/blast-radius`（爆炸半径取证）**：可信度 5 级阶梯（1 嘴说无凭 → 4 写小脚本真导入跑起来报错 → 5 运行中应用复现），要求打到第 4 级。
4. **`/correct`（永久消除同类错误）**：同一错发生两次即按 **1. 架构消除 > 2. 类型/Lint 拦截（报错指明改用什么）> 3. 行为测试 > 4. 最后才写规则文档** 四级根治。
5. **`/benchmark-checklist`（性能测量 7 连问）**：`Why not double?` / `Was it tuned?` / `Did it break limits?` / `Did it error?` / `Does it reproduce?`（A/B 交替至少 5 次报中位数）/ `Does it matter?` / `Did it even happen?`（防 JIT/惰性求值空跑）。
6. **`/create-verification-skill`**：原则为 **“Interview the repo, not the user”**，自动生成含 `Launch`（空目录起库+Seed）、`Doctor`（只读健康检查）、`Drive`（稳定 ARIA/data 选择器）的 `.cursor/skills/verify-<app>/SKILL.md`。
7. **`/create-formal-verification-skill` & `/statechart`**：用 TLA+ / Lean 4 / Z3 验证并发状态机，且必须先在故意破坏的代码上抓出反例；`statechart` 也支持画成纯大白话 Mermaid 图供非技术人审查。
8. **`/show-me-your-work`**：只追加 TSV 决策日志（`ts | phase | decision | why | evidence | result`），让人类 1 分钟审计整夜无人值守运行。
9. **`/sharpen` & `/reframe`**：把模糊任务变深而非变大；借用邻近学科术语重构需求。
10. **`/unslop`（16 条去 AI 味铁律）**：禁用结尾 `-ing` 废话、禁用 `crucial/delve/enhance/landscape/pivotal/showcase/underscore`、禁用“not just X, but Y”、禁用强行三点论、禁用长破折号（`—`）、禁用加粗标签重复行首。
11. **`/how` & `/why` & `/teach` & `/recall`**：`/how` 并发探索运行时机制；`/why` 并行检索 Git/PR/Linear/Notion/Slack/Datadog/Sentry 追溯历史意图；`/teach` 像白板配对一样讲解权衡；`/recall` 跨会话提取历史上下文。

---

## 三、土豆姐的 7 层确定性治理、自动化思维与实战补充细节

### 1. 告别空洞的 “Software Factory”：7 层确定性工程治理
*一手来源：`x.com/poteto/status/2130046873268334977`（2026-12-07）*
把 Agent 主观判断尽可能下沉为代码库自身的确定性机制（省 Token 且不绑定厂商）：
1. **Codebase shape**：强类型与细化类型（非法状态不可表示）、深模块、AST Codemod、删除死代码防止 Agent 抄错范式。
2. **Static analysis**：类型检查、自定义 Lint、Import 边界与依赖规则、死代码/未导出符号检测。
3. **Testing**：重集成与 E2E、轻孤立单测；快照/黄金测试、Property-based/Fuzzing、模型/差分/契约测试、Mutation Testing（变异测试）。
4. **Formal methods**：TLA+、Lean/Coq、Z3 SMT 求解器与契约式设计。
5. **Runtime**：运行时断言与不变量、确定性仿真测试（DST）、录制回放、Tracing、Feature Flags 与灰度发布。
6. **The feedback loop**：CI 门禁、可复现 Hermetic 构建、沙箱、极速测试循环与 Eval。
7. **Agent judgment**：Rules/Skills/Prompts/Code Review 只留给上述工具无法裁决的极少数场景，且必须建 Eval 验证效果。

### 2. Cloud Agents、Slack 4 段式产线与自动化心法
*一手来源：`Pt. 1`、`Loops You Can Trust`、`Automate Anything with Grok Bot`（`2123159537016533493`）*
- **用 Cloud Agents 替代本地重度 Worktree**：本地开一堆 Worktree 会耗尽磁盘与算力，主 Agent 应做 Coordinator 调度云端独立环境。
- **Slack 4 段式自动化产线**：**Triage（自动看截图/查版本/排重）→ Repro（云端连续复现两次并录屏）→ Fix（带证据开 Draft PR）→ Verify（二次验真）**，**每一段都有权“叫停产线（Stop the line）”**。
- **40 万行 StyleX 迁移血泪教训**：一次性 400K 行 PR 即使像素级对齐，Dogfooding 仍会暴露 `z-index`、全局样式渗透与 `!important` 冲突；后改为**每天迁移 1 个叶子组件** + 亮/暗/高对比度三主题 × 悬停/聚焦/按下/禁用多状态截图 + 跨模型视觉验收。
- **自动化心法**：区分 **Goal（终局目标）** 与 **Process（过程手段）**；用语音脑暴倒出隐性经验；让 Bot 逐个提问补全盲区（*Ask one question at a time*）；打通跨系统唯一 ID 让 Bot 自动追踪反馈并迭代。

### 3. 演讲与长文补充实战细节（来自 `Yeeooc3` 18 张图与社区拆解）
- **好坏指标必须同报（AI Engineer Code Summit）**：优化长对话打字延迟中位数下降 **65%** 时，空闲内存从 **488 MiB 升到 545 MiB**——她要求必须把变快和变慢的指标一起报出来，绝不报喜不报忧。
- **给 Bot 独立身份与“体检 Bot”**：团队给 Grok Bot 分配独立账号身份与预算；展示每天使用的 **14 个机器人**，其中 **`Dr. Eggbot` 专门负责审计其他机器人**（查职责重复、无人负责、无法验收的环节）。
- **Worktree 隔离 CDP 端口**：`Control Glass via Playwright` 中，Worktree 副本强制使用独立端口与隔离 `user-data-dir`，排错前必先跑 `doctor` 核对工作区与编译新鲜度。
- **《异星工厂（Factorio）》与好坏代码范本（`deepcoding`）**：写代码自动化后，人类像《异星工厂》玩家一样忙于疏通下游评审拥堵；开工前要**主动指定 1 个“沿用的好样板”和 1 个“避开的旧坏例子”**（防 AI 搜到旧代码里的滥用 `useEffect` 照着学坏）。
- **社区移植**：`pstack-claude`（Michael Denyer 移植版）已将 `pstack` 完整带入 Claude Code。

---

## 四、零基础也能照抄的土豆姐 8 条捷径（含“大胆许愿”与 4 套自动化测试）

*一手来源：`@shing19_eth`（`2131631652044677537`）深度拆解 `@poteto` 121 条原帖与 227 条评论区案例 + `@realchendahuang`（`2135785170158653855`）*

1. **立刻换上语音输入法**：用免费语音输入（微信/豆包/SuperWhisper）一口气讲清需求与场景，指令密度瞬间拉高。
2. **写代码前先复述并反问**：*“先别改代码。用你的话复述一遍我想干嘛、要解决什么问题，有拿不准的先列出来。”*
3. **装这 3 个开源 Skill 补齐审美与习惯**：
   - 治界面丑：**`extract-taste`**（`@ibelick`，抽设计规范）；
   - 治看不懂代码：**`poteto/how`**（1,099★，用人话讲架构+拉第二个模型挑毛病）；
   - 沉淀经验：**`poteto/brainmaxxing`**（486★）或 `pstack` 的 `automate-me`。
4. **大胆许愿式编程（“Your prompts should feel a little delusional” + `be empirical`）**：
   - 土豆姐全网 513 万浏览原帖 4 句经典狠话：`make this 100x faster` / `delete half the codebase without breaking anything` / `turn every bug we've ever fixed into a property test` / `find all implicit invariants, formally prove them or find counterexamples`。
   - **关键防作弊补丁**：必须加上 **`be empirical` / `prove empirically`**（防止 AI 删需求凑数或空烧 Token）。
   - 社区实测战绩：KC（本机读文件 21.9ms → 0.008ms，100 次 DB 往返 → 1 次）、PokeBench（75.7ms → 0.05ms）、Stripe `@kwuchu`（净删 485,117 行且测试零失败）、Stats Wire（178.5s → 42.9s，1000+ 属性测试首轮抓出定价舍入 Bug）、Morgan Android（4,842ms → 43.52ms）。
   - 可用开源 Skill：**`be-delusional`**（`@daniel_mac8`，1,090★），或直接复制中文**百倍 Prompt**：
     > *“我希望在不增加资源、不牺牲任何功能、正确性、稳定性和可维护性的前提下，把这个系统的【XX能力】提升 100 倍。请从第一性原理出发重新审视整个系统，允许质疑现有架构、技术选型和实现方式。基于真实的代码和运行数据寻找真正的性能极限。先充分探索，给我一份有证据、有收益评估、有验证方法的方案，暂时不要修改代码。”*
5. **装上“工程师行话 Skill”词库**：
   - 土豆姐 1.5 万收藏推文：*“learn new words. you can only ask for what you can imagine”*（12 词：`coyote time`、`hitstop`、`impact frame`、`perceived latency`、`optimistic UI`、`graceful degradation`、`progressive disclosure`、`information scent`、`liveness`、`deadlock freedom`、`linearizability`、`vacuously true`）。
   - 现成开源 Skill：**`Learnmore-smart/software-craft-glossary`**（MIT 协议，已扩展至 435 个软件工艺与交互概念，装进 `.agents/skills/` 即可让 AI 自动对照优化）。也可参考“教黑话 Prompt”：*“我想做这个效果但说不准。先列 8 个专业词并简单解释，再用这些词重写需求，先别动手做。”*
6. **建一份“功能地图（Feature Map）”**：在 `references/features/` 下按功能区拆成 30–40 行大白话小卡片（`Sub-features` / `How to get to it (user POV)` / `怎么验证（查真实副作用）` / `Gotchas`），参考 `poteto/verification-skill-example`。
7. **复杂功能先画“大白话状态图（`statechart`）”**：不露一行代码变量名，20 条箭头以内画出正常、取消、超时断网、快速连点分支 + 3–5 条底线规矩。
8. **扔掉只靠截图的低效做法，抄走 4 套自动化测试指令**：
   - **① 疯猴子乱点测试（Bombadil UI 性质测试思路）**：随机狂点、连击、切页面、输怪字符，死盯底线规矩（绝不白屏/绝不叠出两个弹窗），撞破后把上百步自动浓缩成 3–5 步最小复现。
   - **② 把修过的每个 Bug 焊成防复发试卷（Property / Regression Test）**：把触发路径、同类边界与合法反例永久写进自动化回归测试。
   - **③ 变异测试（Mutation Testing）拆穿 AI 水测试**：临时往核心代码埋 5–8 个假 Bug 重跑测试，抓出“代码改错了测试还全绿”的纸老虎测试并补严（`@shing19_eth` 实测埋 32 个假 Bug 原测试只抓出 3%，补严后全抓并顺手修出 6 个真缺陷）。
   - **④ 黄金样本对拍（Golden Test）+ 实证查副作用**：存 2–3 份标准答案逐字对拍，**严禁只看 HTTP 200**，必须回读真实落盘文件、数据库记录或真实用户入口状态。

---

## 五、多 Agent 团队模板与 AI 个人知识库工程化（图文精华整合）

### 1. `@miles_mazy`（`2135375021371531305`）：单文件夹多 Agent 团队工程规范
- **角色与文件结构**：1 个总调度 Lead（只规划写 `tasks/queue.json` 与 `workspace/brief.md`，**绝不亲自动手**，同一任务失败 2 次标 `blocked`）+ `.claude/agents/` 下专员（一人一事，最小工具权限，拿不准标 `NOT VERIFIED`）。
- **硬脚本校验交接（`scripts/check_handoff.py`）**：每次交接写 `handoffs/<task-id>-<agent>.md`（固定字段 `task_id / from / to / status / output / evidence / done_check / open_questions`），**用纯 Python 脚本检查字段与 `evidence` 是否为空**，缺证据直接打回。
- **审核评分表与急停开关**：`evals/rubric.yaml`（>= 85 分且必过项全过才放行）；外发/付款/删改写进 `approvals/pending.md` 等人类回复 `APPROVE <task-id>`；根目录放 **`STOP.flag`** 即可全局急停。
- **上线前 3 类试运行**：必须通过 `evals/cases/` 里的 **NORMAL（正常）、AMBIGUOUS（模糊应反问）、ADVERSARIAL（对抗 Prompt 注入）** 用例；每周复盘最多改 3 条，重跑全量无退步才记入 `CHANGELOG.md`。

### 2. `@leaf_sanren`（`2135322272827347331`）：AI 个人知识库 6 步架构（防污染 + 省 95% Token）
- **扁平 5 桶 + 1 总索引**：只建 `facts/`（带 `date` 与 `ttl`）、`methods/`、`cases/`、`views/`、`errors/`（错 2 次升硬规则）+ `INDEX.md`（每卡一行摘要）。`< 300` 张卡时 **`INDEX.md` + `ripgrep`** 吊打复杂向量库。
- **采集去噪与防注入**：信源分 L1–L4 级，未回溯一手出处不进结论库；必须同时记 **`published_at ≠ captured_at`** 防穿越翻车；外部抓取内容一律标 **`external_untrusted: true`**。
- **双轨沉淀与规则冲突表**：过程轨 `*-runlog.md`（只追加黑匣子）× 结论轨 `*-decisions.md`（阶段收束）；冲突按 **P1 硬红线 > P2 当次指令 > P3 项目正本 > P4 通用偏好** 裁决。
- **生产级多 Agent 混合编排（引用 `@ConsciousRide`）**：把 DAG 依赖边界、Token/成本预算、审批关和状态流转交给确定性代码，LLM 只在限定步骤里做决定。

---

## 六、Top 50 Vibe Coding & Agentic Engineering 大神实战经验图谱

### 阵营 A：AI 编码工具核心缔造者与官方布道师（1–10）
| # | 人物 & Handle | 身份 | 核心工具 / 指令 / 技能 | 实战经验与关键技巧 |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Boris Cherny** (`@bcherny`) | Claude Code 创始人 | **Cloud Projects**、**Auto Mode**、`.claude/skills/verify`、`/code-review`、`/commit-push-pr`、Routines | **一年进化法则**（`2007179832300581177` → `2135821781680509089`）：从本地 5 Tab 转向 **95% Cloud Projects**；用 Auto Mode（第二个 Claude 裁决权限）；在仓库放 `docs/PRODUCT/DESIGN/SECURITY.md`（威胁模型防模型过度保守）；Routines 自动删死代码、Fuzzing、压低 CI `<5m`；刻意给新模型派“看似太难”的任务。 |
| **2** | **Alex Albert** (`@alexalbert__`) | Anthropic Prompt 团队 | XML 标签、**Second Round Subagent Review** | 用 `<instructions>` / `<context>` 隔离边界；开场定义“完成标准”；高要求任务先出初稿，再拉**全新 Subagent 扮演挑剔主管**二轮评审重写；新版模型免写“think hard”废话。 |
| **3** | **Thariq Shihipar** (`@trq212`) | Anthropic / Claude Code 团队 | 模块化边界、`CLAUDE.md` | 警惕“Vibe Slop”，强制产出人类可读的模块化脚本边界，解耦引擎底层与业务逻辑。 |
| **4** | **Michael Truell** (`@mntruell`) | Cursor CEO | Cursor Composer、`.cursor/rules` | 强调**上下文卫生（Context Hygiene）**：不塞无关大文件，保持单次目标聚焦。 |
| **5** | **Aman Sanger** (`@amanrsanger`) | Cursor 联合创始人 | Cursor Agent、多文件协同 | 从单点补全转向意图驱动的多文件“探索→修改→测试→修复”闭环。 |
| **6** | **Eric Zakariasson** (`@ericzakariasson`) | Cursor 团队 | **Cursor Remote Control**、`package.json` 测试闭环 | 手机远程启动/查看本地重型 Agent；将 Playwright/单测挂进 `package.json` 自动闭环。 |
| **7** | **Lee Robinson** (`@leerob`) | Cursor AI 教育负责人 | 多面板并发、强类型 + Linter、`.cursorrules` | 用强类型与严格 Linter 当安全网；在 `.cursorrules` 列**禁用词与反模式清单**去模板味。 |
| **8** | **Paul Gauthier** (`@paulgauthier`) | **Aider** 创始人 | `/add`、`/ask`、`/undo`、Git-Native 提交 | 三铁律：只 `/add` 相关文件、拆小步、复杂改动先 `/ask`；靠自动 Git Commit 与 `/undo` 秒级回滚。 |
| **9** | **Thorsten Ball** (`@thorstenball`) | **Amp** 联合作者 | 目标式提示（What not How）、SDLC 可观测性 | 只说“要什么（What）”与量化完成定义；让日志/部署/Flag 对 Agent 可见；要求**不可辩驳的运行证据**。 |
| **10** | **Amjad Masad** (`@amasad`) | Replit CEO | Replit Agent、云端沙箱 | 消除本地环境配置摩擦，云端容器内一键完成编码、装包、启服务与预览。 |

### 阵营 B：Agentic Harness、Skill 与工作流框架作者（11–22）
| # | 人物 & Handle | 身份 | 核心工具 / 插件 / 指令 | 实战经验与关键技巧 |
| :---: | :--- | :--- | :--- | :--- |
| **11** | **Lauren Tan** (`@poteto`) | **`pstack`** 作者（xAI / React 核心） | `/poteto-mode`、`/control-app`、`/architect`、`/arena`、`/interrogate`、`/blast-radius`、`/correct`、`/swarm`、Dr. Eggbot | 详见第一～四章：Verification 基础设施化、Build the Lever、Feature Map、7 层确定性治理、大胆许愿 + 实证验收。 |
| **12** | **Jesse Vincent** (`@obra`) | **`obra/superpowers`** 作者 | Spec 访谈、**TDD 强制护栏**、Subagent 两阶段审查 | 强制 **Spec 澄清 → 微任务 → 先写失败测试（Red）→ 最小实现（Green）→ Subagent 审查**，专治 AI 跳步写代码。 |
| **13** | **Geoffrey Huntley** (`@GeoffreyHuntley`) | **Ralph Loop** 发明者 | `ralph-wiggum`、`while :; do cat PROMPT.md \| agent ; done` | 每次循环开**全新无状态会话**对抗 Context Rot，记忆外置到 `prd.json`/`progress.txt`/Git，靠测试与编译器背压整夜交付。 |
| **14** | **Steve Yegge** (`@Steve_Yegge`) | **`Beads`** & **`Gas Town`** 作者 | **Beads**（Git 记忆数据面）、`tmux` 多 Agent 工厂 | **Desire Paths**：顺应模型本能找文件/调命令的习惯优化仓库；用 Git 原生结构化账本解决多 Agent 并发失忆。 |
| **15** | **Mario Zechner** (`@badlogicgames`) | **`pi-coding-agent`** 作者 | `pi`（`read/write/edit/bash` 4 工具内核）+ TS Extensions | 反臃肿流派：剥离复杂内置模式，全靠 TypeScript 生命周期钩子（`tool_call` 等）轻量扩展安全拦截与压缩。 |
| **16** | **Dex Horthy** (`@dexhorthy`) | **12-Factor Agents** 作者 | **`40%–50%` 上下文规则**、`/show-me` | `Agent = Model + Harness`；上下文超 40%–50% 必清零重开，**探索与实现严禁在同一会话**；`/show-me` 输出视觉预览。 |
| **17** | **Dan Shipper** (`@danshipper`) | Every CEO / 复利工程 | **Compounding Engineering**、“Context is like milk” | 每次踩坑与 Review 必须沉淀回 `CLAUDE.md`/Skill；勤用 `/compact` 与隔离 Subagent 保持主线程新鲜。 |
| **18** | **Kieran Klaassen** (`@kieranklaassen`) | **`compound-engineering-plugin`** 主创 | `/ce-brainstorm`、`/ce-plan`、`/ce-work`、`/ce-code-review`、`/ce-compound` | 把复利工程闭环化：并行调研 → 先提问再干活 → Playwright 等自动 QA → 自动写回持久化规则。 |
| **19** | **Peter Steinberger** (`@steipete`) | OpenClaw / PSPDFKit 创始人 | **3×3 终端网格**、*Just Talk To It*、标准 CLI（`gh`） | 不用威胁式 Prompt；按**爆炸半径**错峰并发（1 大重构 + 若干小修）；**CLI 优先于臃肿 MCP**；Agent 原子化 Git Commit。 |
| **20** | **Harper Reed** (`@harper`) | 前 Obama 团队 CTO | **访谈式立项**（Spec → Plan → Todo） | 先让模型当采访者逐个提问生成 `spec.md`，再拆成 `plan.md` 与 `todo.md` 逐步勾选执行。 |
| **21** | **Julien Thibeaut** (`@ibelick`) | **`ibelick/skills`** 作者 | **`extract-taste`** Skill | 无头浏览器抓取参考网站/截图，提取色彩/字体/间距成 Design Tokens 再生成 UI。 |
| **22** | **Jason Liu** (`@jxnlco`) | **Instructor** 作者 | Pydantic 结构化输出、直接探索替代重型 RAG | 直接给 `grep`、文件浏览与 CLI 探索往往胜过复杂 RAG；用严格 Schema 约束数据流转。 |

### 阵营 C：工程大师、方法论与 Evals 先驱（23–32）
| # | 人物 & Handle | 身份 | 核心理念 / 指令 / 技能 | 实战经验与关键技巧 |
| :---: | :--- | :--- | :--- | :--- |
| **23** | **Kent Beck** (`@KentBeck`) | 极限编程 & TDD 之父 | **Augmented Coding**、**Tidy First** | 先做不改行为的结构整理（Tidy First）并跑通测试，再让 AI 改业务逻辑，防止债务复利爆炸。 |
| **24** | **Addy Osmani** (`@addyosmani`) | Google / Chrome 工程领袖 | **`agent-skills`**、`/spec` 规格先行 | 用 `/spec` 先出 PRD 与边界，下指令给宏观“质感与范围”描述而非 50 轮微操。 |
| **25** | **Mitchell Hashimoto** (`@mitchellh`) | Terraform / Ghostty 作者 | 终端 Agent 化、**环境彻底隔离** | 放弃网页聊天框复制粘贴；确保并发 Agent 拥有隔离的端口、数据库与沙箱。 |
| **26** | **Armin Ronacher** (`@mitsuhiko`) | Flask / Ruff / uv 核心 | 可复用 Skills、异步非编码工作区 | 封装日常杂活为 Skill；开辟非编码异步工作区排队处理文档、日志与 Issue。 |
| **27** | **Simon Willison** (`@simonw`) | Datasette 作者 | **`simonw/tools`** 单文件工具、低成本 Subagent 路由 | 终端 Agent 跑脚本处理数据；沉淀数百个单文件 HTML 工具；机械子任务路由给廉价模型。 |
| **28** | **Matt Pocock** (`@mattpocockuk`) | Total TypeScript 作者 | **`/grill-me`**、TDD、**`CONTEXT.md` / ADRs** | 动手前必用 `/grill-me` 让 AI 拷问方案漏洞；Red-Green-Refactor 防编造 API；用 ADR 消跨会话失忆。 |
| **29** | **Hamel Husain** (`@HamelHusain`) | AI Evals 权威 | **Error Analysis**、代码指标 + LLM-as-a-Judge | 改规则/Skill 必做系统错误分析，用确定性指标 + 校准过的 Judge 监控回归。 |
| **30** | **Shrivu Shankar** (`@sshh12`) | *How I Use Every Claude Code Feature* | **正向替代约束**、Hooks 硬护栏、MCP 网关 | 写规则**禁用纯否定句**（必须写“别用 X，改用 Y”）；Hooks 做文件锁；MCP 只做鉴权网关。 |
| **31** | **John Lindquist** (`@johnlindquist`) | egghead.io 联合创始人 | **Mermaid 架构图预加载**、Stop Hooks | 维护精简 Mermaid 图开局喂给模型建全局认知；Stop Hook 任务结束前自动跑质检。 |
| **32** | **Shawn "swyx" Wang** (`@swyx`) | AI Engineer 峰会发起人 | Context Engineering、多模型路由 | 按规划/写码/视觉检查长板组合不同模型。 |

### 阵营 D：Vibe Coding 先锋、开源布道师与深度实践者（33–41）
| # | 人物 & Handle | 身份 | 核心工具 / 插件 / 指令 | 实战经验与关键技巧 |
| :---: | :--- | :--- | :--- | :--- |
| **33** | **Andrej Karpathy** (`@karpathy`) | Vibe Coding 提出者 | **SuperWhisper** 语音流、Software 3.0 | 语音 10 分钟意识流脑暴；区分探索模式（Vibing）与生产所有权模式（Engineering）；Context Window 即 RAM。 |
| **34** | **Dan Disler** (`@IndyDevDan`) | AI 编码安全布道师 | **Damage Control Hooks**（`PreToolUse` + `patterns.yaml`） | 用规则与提示词钩子拦截高危 Bash 命令；把校验钩子嵌进 Subagent 定义。 |
| **35** | **Eric Buess** (`@ericbuess`) | Claude Code 资深极客 | **`claude-code-docs`**、JSON 规则、自定义 Hooks | 本地镜像最新文档防幻觉；结构化 JSON 规则在复杂约束下比冗长 Markdown 更稳定。 |
| **36** | **Ben Tossell** (`@bentossell`) | Ben's Bites 创始人 | `AGENTS.md` **`@` 动态引用** | 根规则保持精简，用 `@path/to/doc.md` 按需拉取规范；重复错立刻固化为永久规则。 |
| **37** | **Theo Browne** (`@theo` / `@t3dotgg`) | Ping.gg CEO / T3 Stack | 端到端类型安全（TS + Zod + tRPC/Prisma） | 编译器直接替人类抓出 AI 写错的字段与接口，压低人工 Review 成本。 |
| **38** | **Guillermo Rauch** (`@rauchg`) | Vercel CEO | **v0**、Vercel Preview Deployments | 每次改动自动出 Preview 链接消除 DevOps 摩擦；领域上下文价值远超语法记忆。 |
| **39** | **Nader Dabit** (`@dabit3`) | 全栈 AI 开发者关系领袖 | **`ACTION_PLAN.md`** | 先脑暴 Schema 与用户流落盘为 Milestone 1/2/3，再逐段喂给 Composer。 |
| **40** | **Pietro Schirano** (`@skirano`) | AI 设计师 & 开发者 | 审美约束 Prompt、组件拆分红线 | 注入 Linear/Stripe 极简美学规范，要求单组件 `< 150` 行防 800 行巨型文件。 |
| **41** | **`@shing19_eth`** | AI 协同开发实战派 | **语音高密度输入**、**Reflect & Reverse** | 语音倒业务直觉；事后让 Agent 复盘踩坑反向提炼规则；实测蒸馏 `@poteto` 8 条捷径（含变异测试抓假绿灯）。 |

### 阵营 E：独立黑客与超高速产品建造者（42–50）
| # | 人物 & Handle | 身份 | 核心技术栈 / 策略 | 实战经验与关键技巧 |
| :---: | :--- | :--- | :--- | :--- |
| **42** | **Pieter Levels** (`@levelsio`) | 独立黑客传奇 | **Vanilla PHP + SQLite + jQuery**、单文件微服务 | 选训练语料最厚的“无聊技术栈”防幻觉；单文件微服务替代昂贵 SaaS；以营收与用户反馈验收。 |
| **43** | **Marc Lou** (`@marc_louvion`) | ShipFast 作者 | **Boring Stack**（Next.js + Tailwind + Supabase） | 固定成熟单体模板，全局规则禁用默认 AI 渐变色，严格遵循 Design Tokens。 |
| **44** | **Anton Osika** (`@antonosika`) | **Lovable** 联合创始人 | **剧本式分步提示**、截图视觉 Debug | 1 定 Schema → 2 画硬编码 UI 壳 → 3 接鉴权与接口；小步提交 Git，错位直接拖截图修。 |
| **45** | **McKay Wrigley** (`@mckaywrigley`) | Chatbot UI 创始人 | Composer `@filename` 作用域控制 | 避免全库盲扫，用 `@filename` 精确圈定上下文；大功能先出伪代码确认。 |
| **46** | **Riley Brown** (`@rileybrown_ai`) | AI 快速原型专家 | 单会话全栈原型、语音 + 视觉闭环 | 先以核心交互与视觉打动用户，再逐步补全后端持久化与鉴权。 |
| **47** | **Claire Vo** (`@clairevo`) | **ChatPRD** 创始人 | **PRD 驱动单人 Vibe Coding** | 先用 ChatPRD 把模糊想法结构化为完整 PRD（用户故事/验收标准），再交给 Agent 全栈交付。 |
| **48** | **Greg Isenberg** (`@gregisenberg`) | AI 产品孵化者 | 痛点洞察 > 底层语法 | 把 AI 当高智商初级联合创始人，用最清晰的业务语言定义需求。 |
| **49** | **Matt Shumer** (`@mattshumer_`) | HyperWrite 创始人 | **Self-Healing Loop** | 报错直接贴完整 Stack Trace：让 AI 解释原理、列两个修复方案、选最安全的落地并验证。 |
| **50** | **Danny Postma** (`@dannypostmaa`) | 独立 AI 产品矩阵创始人 | 单兵高频迭代、极简脚手架 | 用固定成熟脚手架快速复制上线测市场反应，把时间全投在分发与打磨。 |

*(补充：设计工程派代表 **Meng To** `@mengto`、以及近期高频分享实战 Prompt 与思维模型的 **`@AdrianPunk115`**、**`@Stanleysobest`**、**`@miles_mazy`**、**`@leaf_sanren`**、**`@Yeeooc3`** 等同样值得重点关注。)*

---

## 七、大神们的实战武器库：插件、Skills、MCP、Hooks 与高胜率 Prompt

### 1. 开源 Skills & 插件框架
- **`pstack`**（`@poteto`）：`/poteto-mode`、`/create-verification-skill`、`/architect`、`/arena`、`/interrogate`、`/blast-radius`、`/correct`、`/swarm`、`/unslop`、`/statechart`、`/show-me-your-work`
- **`obra/superpowers`**（`@obra`）：Spec 澄清 + 强制 TDD + 双阶段 Subagent 审查
- **`ralph-wiggum`**（`@GeoffreyHuntley` / Anthropic）：`/ralph-loop` 无状态持久迭代
- **`compound-engineering-plugin`**（`@kieranklaassen`）：`/ce-brainstorm` → `/ce-plan` → `/ce-work` → `/ce-code-review` → `/ce-compound`
- **`extract-taste`**（`@ibelick`）：提取网页/截图 Design Tokens
- **`be-delusional`**（`@daniel_mac8`）：把温和需求改写为带底线和实证验收的 10x–100x 狠指令
- **`software-craft-glossary`**（`Learnmore-smart`）：435 个软件工艺与交互体验行话词库
- **`Beads`**（`@Steve_Yegge`）& **`Spec Kit`**（`github/spec-kit`）& **`poteto/how`** & **`poteto/brainmaxxing`**

### 2. 高频 MCP 与 CLI（按需挂载，防 Context 膨胀）
- **Context7 MCP / Gemini Docs MCP**：实时拉取最新官方文档，核对模型名与 SDK 写法，消灭过时 API 幻觉。
- **Playwright MCP / Chrome DevTools MCP**：控制浏览器点击、查 Console/Network、截屏录屏自证。
- **Serena MCP**（LSP 符号理解）& **Repomix**（CLI 打包压缩代码库）& **`ripgrep` + `INDEX.md`**。
- **轻量 CLI 优先（`@steipete`）**：`gh` CLI、数据库 CLI、自研验证 CLI，少装重型 MCP。
- **输入与多窗格**：SuperWhisper / Wispr Flow / 微信语音输入 + `tmux` / Ghostty。

### 3. 内置指令与 Hooks 铁三角
- **内置指令**：`/plan`、`/compact`、`/context`、`/btw`（旁路提问不污染主历史）、`/rewind`、`/init`、`/memory`、`/permissions`、`/code-review`。
- **三大 Hooks**：`PreToolUse`（Damage Control 拦截高危操作）、`PostToolUse`（自动格式化与 Lint）、`Stop` Hook（宣称完成前强跑验证，不通过打回）。

### 4. 可直接复制的 8 条高胜率组合 Prompt
1. **需求复述 + 反问（`@poteto` / `@shing19_eth`）**：
   > `先别改代码。用你的话复述一遍我的目标和要解决的问题，写第一行代码之前，把你觉得模糊、容易理解错的地方全部反问我。`
2. **百倍极限 + 实证防作弊（`@poteto` + `@realchendahuang`）**：
   > `我希望在不增加资源、不牺牲任何功能、正确性、稳定性和可维护性的前提下，把这个系统的【XX能力】提升 100 倍。请从第一性原理出发重新审视，允许质疑现有架构。基于真实代码和运行数据找瓶颈，先给我有证据、有收益评估（好坏指标同报）和验证方法的方案，暂不改码。`
3. **教黑话升维（`@poteto`）**：
   > `我想做这个效果但说不准。先列 8 个专业词并简单解释，再用这些词重写需求，先别动手做。`
4. **反向拷问与事前验尸（`@mattpocockuk` + `@AdrianPunk115`）**：
   > `/grill-me：像想干掉我的冷酷竞争对手一样找出我方案最脆弱的 3 个假设；假设 6 个月后项目彻底黄了，列出最可能的 5 个死因与低成本修复办法。`
5. **大白话状态图（`pstack` `statechart`）**：
   > `先别写代码，画一张不含任何代码变量名的大白话 Mermaid 状态图（箭头 <= 20 条），覆盖正常、取消、断网、快速连点分支，并在图下列出 3–5 条绝对不能打破的底线规矩。`
6. **最小探索与清上下文（`@dexhorthy`）**：
   > `Explore the codebase to locate X and Y, list 1 good pattern to follow and 1 bad legacy pattern to avoid, and output a concise Mermaid diagram. Do not edit anything.` *（拿结果后新开会话再写码）*
7. **疯猴子乱点 + 变异测试体检（`@poteto` + `@shing19_eth`）**：
   > `1）按 Bombadil 思路写自动随机乱点测试死盯底线规矩，撞破后把上百步浓缩成 3–5 步最小复现；2）临时埋 5–8 个明显假 Bug 跑一次 Mutation Testing，把漏过去的假绿灯测试补严后还原。`
8. **黄金对拍 + 实证查副作用（`be empirical`）**：
   > `存 2–3 份标准答案做 Golden Test 逐字对拍；严禁只看接口返回 200，必须回读真实落盘文件/数据库记录或真实用户入口状态，贴出改动前后对比数据与运行截图作为证据。`

---

## 八、横跨 50 位大神的 7 条终极共识 & 3 阶段落地路线

### 7 条终极共识
1. **验证闭环 > 提示词技巧**（没有自动验证，并发只是放大 Slop）。
2. **确定性治理 > 口头叮嘱**（能用类型、Linter、AST、脚本和 Hooks 锁死的，绝不靠 Prompt 祈祷）。
3. **上下文会腐烂，状态必须外置**（40%–50% 清零重开；记忆放 `Feature Map` / 5 类原子卡 / `runlog`+`decisions` / Git）。
4. **造杠杆（CLI），少写臃肿说明**（带 `--dry-run`、JSON 输出、清晰报错与 `doctor` 检查的专用小 CLI 效率最高）。
5. **先复述/原型/状态图，再定方案**（实证原型比抽象文字 Plan 可靠 10 倍）。
6. **语音高密度输入，给高阶目标（好坏指标同报）**（停止对强模型微观管理）。
7. **用结构化交接、独立审批与急停开关兜底**（`check_handoff.py` + `permissions.yaml` + `STOP.flag` + Cloud Routines）。

### 3 阶段渐进落地路线
- **第 1 天**：换上语音输入；写任何需求末尾加“先复述并反问，暂不改码”；建一个最小启动与自检脚本（`Launch + Doctor + Drive`）；在 `CLAUDE.md` 写死“禁说编译通过，必须交实证输出”与“连错两次立刻证伪前提”。
- **第 1 周**：给项目建一份 30–40 行卡片式的 `Feature Map`；复杂流程先画大白话 `statechart`；修改共享代码前做 `Blast Radius` 脚本验证；遇到性能/冗余痛点试一次“百倍 Prompt + `be empirical`”。
- **第 1 月**：按 `/correct` 四级阶梯把重复错误下沉为类型/Lint/Hooks；引入 `errors/` 错题本（错两次升硬规则）与 `Mutation Testing` 清理水测试；用 Cloud Agents + 定时 Routines 接管每日验证维护、死代码清理与性能巡检。
