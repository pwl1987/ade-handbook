# R31-03 统一 Goal schema 与生成器记录

- 日期：2026-12-25（Asia/Shanghai）
- 分支：`design/v5.4-r3.1`；开工基线：`0903639d63249ad9f9ba2b2b4e8ef8e43c0c2dcc`（R31-04 记录提交），开工工作区干净。
- 对应 Goal：`goal-4ef2d557-e34b-4de9-a611-c07b653e614d`（R31-02～R31-09 连续实施）。
- AC：`R31-03` 统一 Goal schema 与生成器；对照验收 `R31-P0-03`（基础 Goal）与 `R31-P0-04`（Schema、权限负例、AC/任务 DAG、模板、恢复交接、校验器拒非法）。
- 状态：**R31-03 实施 DONE，合同级模拟验证 PASS；不是产品实测或外部独立复核。** `R31-P0-02` 按预裁定保持 `PARTIAL`；`R31-P0-04` 已补合同层结构与语义校验器，冻结矩阵原文不擅改，真实产品接线、浏览器和全量用户验收仍待后续，不能据本记录标整体产品 PASS。

## 范围与修改文件

- 重建 `docs/ui-ux-v5.4-r3.1/Goal.schema.json`：完整 Goal 合同骨架、三生命周期状态、只读权限负例、逐条验收标准 AC 与任务 DAG、规则生成和重审所需字段。
- 新增 `scripts/goal-contract.mjs`：Draft 2020-12 所需关键字子集的独立 Node 校验器 + 纯规则确定性生成器 + 审查确认/修订失效 + 导入导出与 Markdown。
- 新增 `docs/ui-ux-v5.4-r3.1/tests/verify-goal-contract.js` 与 `goal-contract-result.txt`：正反例、全部模板、绿色/棕色项目、权限、DAG、确认重审、往返与 AI 净化测试。
- 更新 `tests/goal-fixture.json`、`tests/draft-fixture.json`：与新合同结构对齐的 READY / DRAFT 样例（DRAFT 仍保持缺项）。
- 更新 `scripts/verify.mjs`：加载 `GOAL_SCHEMA` 并校验三态、必需 `revision`、只读授权基线，纳入总门禁启动检查。
- 不修改生产生成物、原型 HTML/CSS/JS、既有 Python 校验脚本或其他项目文件。

## 实施要点

- **Schema 条件约束**：不依赖第三方库；`revision` 必填；`status` 只有 `DRAFT` / `READY_FOR_REVIEW` / `REVIEWED_CANDIDATE`；DRAFT 允许缺项但必须有后续问题/假设，READY、审查候选要求完整必需段；设计确认与会话字段受状态/条件限制。
- **权限负例**：`authorization` 只描述未来许可边界，默认只读；写入/外部动作只能在未来请求中声明，不能由 AI 或自审直接授予。初始状态不接受用户声称的通过/复核/发布结果成为证据。
- **AC 与任务 DAG**：AC ID 唯一、每条需求有覆盖、任务依赖不得悬空/自依赖/成环；声称已测通过却没有证据、任务未完成却声称完成等语义均拒绝；AI 只能补空，不得改写既有用户事实、验收或授权。
- **规则生成**：无 AI 也可确定性生成；覆盖绿地、棕色项目、只读、发布、重构、专项等 12 个规则模板；缺目标/受众/范围/验收/基线/来源版本保持 DRAFT；已有项目不接受短 SHA 或虚构 N/A，绿地无仓才用 N/A。
- **AI 层**：`mergeAiSuggestions` 仅补空白的允许内容；`scope` 仅接受对象并有白名单合并 `include/exclude/platform/constraints`，嵌套授权、伪造证据/状态/权限建议被拒绝并报告字段，不能借 AI 建议绕过用户事实。
- **确认、修改与交接**：`confirmDesign` 只允许完整 READY 候选，记录自证摘要、设计版本、确认者/时间与“仅确认设计、不授予实施授权”；`reviseGoal` 修改已确认设计时递增 revision、清除确认并要求重新确认；导入导出做结构与语义往返校验，坏 JSON/篡改被拒；Markdown 导出带候选警示、各章节、证明边界与摘要，并转义不可信 HTML。
- **验证仅合同级**：校验结构、引用、规则与模拟路径，不证明外部事实真实、用户身份、租约、实际执行、部署或发布权限。

## 真实命令与结果

```text
$ node docs/ui-ux-v5.4-r3.1/tests/verify-goal-contract.js
（结果摘要）
PASS schema: Draft 2020-12 complete fields and conditional lifecycle rules
PASS fixtures: READY negative sample is complete; DRAFT positive sample parses but stays incomplete
PASS schema negatives: missing revision, extra property, write grant, DRAFT approval, invalid status
PASS generator: deterministic without AI for identical input
PASS generator templates: all 12 declared templates produce schema-valid candidates
PASS generator greenfield: no repo uses N/A, missing environment stays DRAFT
PASS generator DRAFT: missing goal, audience, scope, AC, baseline and source versions are preserved
PASS generator DRAFT: brownfield needs full SHA and never invents N/A; short SHA is not accepted
PASS generator refuses false readiness for placeholder text and reports a safe DRAFT
PASS generator initial state: user-asserted pass/review/gate/progress never becomes completion evidence
PASS generator never grants implementation: all templates only read and never self-confirm
PASS generator automatic feature coverage: each feature gets its own AC when not supplied
PASS generator UI adds real-user acceptance and remains DRAFT until its procedure exists
PASS semantic AC negatives: duplicate IDs, missing tasks coverage, false pass and untested tasks
PASS semantic review negatives: cannot skip independent review or invent accepted/released progress
PASS task DAG: unknown dependency, self dependency and cycle are rejected
PASS permissions: task need must be declared as future request; read-only writer cannot own writes
PASS baseline negatives: N/A cannot smuggle addresses; brownfield needs full lowercase SHA
PASS confirmDesign: only READY_FOR_REVIEW and complete; records digest and limited statement
PASS reviseGoal: approved change bumps revision, invalidates approval and requires re-confirmation
PASS export/import: JSON round-trips both DRAFT and confirmed candidates; tampering and bad JSON rejected
PASS Markdown export: candidate warning, all sections, evidence limits and digest; no raw user HTML
PASS AI layer: suggestions can only fill missing allowed content, never override user facts or grants
PASS AI layer: untrusted role instructions cannot replace rule-derived authorization or initial status
NOT_RUN tests/verify-schema.py：未安装 jsonschema 依赖；本轮以 Node 内置校验器验证 JSON Schema 与语义，原 Python 文件保持可用。
LIMIT design validation：Goal 合同只校验结构与语义、自证摘要和可撤销设计确认；不证明外部事实、用户身份、租约、实际执行或发布权限。
SUMMARY 24 PASS / 0 FAIL
VERDICT PASS
```

开发过程中首轮测试暴露过 `mergeAiSuggestions` 对缺失 `scope` 可整包接受非预期内容、模板输入继承多余字段、显式任务输入与断言比较方式等问题；修正并补测后最终为上述 `24 PASS / 0 FAIL`，没有删除断言或把失败标为通过。

```text
$ python3 docs/ui-ux-v5.4-r3.1/tests/verify-schema.py
ModuleNotFoundError: No module named 'jsonschema'
[exit:1]
```

按预裁定不安装依赖，原 Python 校验脚本未改，外部 Draft2020 validator 真实性覆盖标 **NOT_RUN**。

```text
$ node scripts/verify.mjs
ALL 7 VERIFICATION GATES PASSED | v5.3.0 | Scenarios: 15 | Hosts: 4 | Solutions: 95 | Glossary: 58 | SearchIndex: 218
```

同轮相关回归（均只验证设计/协议数据，不是浏览器或生产验收）：

```text
$ node docs/ui-ux-v5.4-r3.1/tests/verify-data-contract.js
SUMMARY 21 PASS / 0 FAIL / 2 WARN
VERDICT PASS

$ node docs/ui-ux-v5.4-r3.1/tests/verify-evidence-status.js
SUMMARY 58 PASS / 0 FAIL / VERDICT PASS

$ node docs/ui-ux-v5.4-r3.1/tests/verify-mode-capabilities.js
SUMMARY 35 PASS / 0 FAIL / VERDICT PASS
```

## 提交与推送

- 实现提交：`9a55a8eb593a2f8dbe9022becf13028f2c150c9d` — `feat(r3.1): complete goal schema and generator`。
- 该提交含 7 个文件：Goal.schema.json、goal-contract.mjs、verify-goal-contract.js、goal-contract-result.txt、两个 fixtures、verify.mjs；提交后已 push 到 `origin/design/v5.4-r3.1`。
- 本记录随后作为文档提交并 push；不重写实现提交。

## 未覆盖、限制与 BLOCKED

- **NOT_RUN**：`tests/verify-schema.py` 第三方 `jsonschema` 包校验（环境无模块，未安装）；Node 实现仅为合同实际使用的关键字节集，不等同完整 Draft 2020-12 标准一致性认证。
- **未覆盖**：真实模型/API 调用、真实用户身份与签名证明、持久数据库/多人并发、外部工具实际执行、真实平台租约、部署、发布与私库访问；这些不在 R31-03 范围。
- **未覆盖**：真实产品界面接线和浏览器点击合同生成/确认/导入导出仍待后续原型与 R31-08；本轮输出是设计候选数据合同和 Node 模拟验证。
- **已知非阻断 WARN**：`verify-data-contract.js` 保留 `prototype-mode-rows` 与 `prototype-runtime-states` 两项原型旧值；按预裁定 C4 在 R31-02～04 冻结，留 R31-05 获授权后处理。
- **BLOCKED**：R31-03 范围内无新增阻塞；外部授权缺口不属于本轮，留对应后续任务按 Goal 预裁定报告。未安装依赖、未联网、未读密钥、未访问私库/收费 API、未把模拟或 schema 通过当生产验收。
