# 来源、署名与许可说明（Attributions & Licensing）

## 本仓库许可
- **代码、构建脚本与工程模板（`scripts/`、`templates/`、`.github/`）**：采用 [MIT License](LICENSE)。
- **手册文字与结构化知识内容（`content/`、`downloads/`）**：采用 **CC BY 4.0**（署名即可自由复用、改编与传播，请保留本仓库出处与修改说明）。

## 参考与改编来源署名
本工作台在编写过程中参考、消化并改编了以下开源项目与社区公开方法论（均为独立重述与工作流整合，未直接复制受限专有代码）：

1. **`cursor/plugins/pstack`（Lauren Tan / `@poteto`）**
   - 来源：<https://github.com/cursor/plugins/tree/main/pstack>（上游 MIT License）
   - 借鉴内容：证据驱动验证（Verification-First）、先删后加（Subtract Before You Add）、双方案隔离赛马与反方代码审查等理念，改编为跨宿主通用解法指令。
2. **`Learnmore-smart/software-craft-glossary`**
   - 来源：<https://github.com/Learnmore-smart/software-craft-glossary>（上游 MIT License）
   - 借鉴内容：将渐进式披露、布局稳定性、乐观反馈、故障隔离等软件工艺术语用于界面与工程审查。
3. **`ibelick/skills`（`extract-taste`）**
   - 来源：<https://github.com/ibelick/skills/tree/main/skills/extract-taste>
   - 借鉴内容：先提取统一 Design Tokens 与排版结构再编写界面组件的设计工作流思路。
4. **DeepSeek Harness（`deepseek-ai/deepseek-harness` / `dsh`）**
   - 来源：<https://github.com/deepseek-ai/deepseek-harness>（上游 MIT License）
   - 借鉴内容：`Agent = Model + Harness`、Cordis 插件化沙箱与 Trajectory 轨迹审计概念。
5. **pi（`mariozechner/pi-coding-agent`）**
   - 来源：<https://github.com/mariozechner/pi-coding-agent> / <https://pi.dev/>
   - 借鉴内容：极简核心工具集、TypeScript Extensions 生命周期钩子（`tool_call`）与 `.pi/mcp.json` / `.pi/agent/skills/` 适配规范。
6. **GitHub Spec Kit（`github/spec-kit`）与社区工程实践**
   - 来源：<https://github.com/github/spec-kit>（Specify → Plan → Tasks 规格驱动流程）、Diátaxis（<https://diataxis.fr/zh_CN/>）、Agent Skills（<https://agentskills.io/specification>）、`AGENTS.md`（<https://agents.md/>）、Anthropic / Simon Willison / Andrej Karpathy（Context Engineering）、Harper Reed（访谈式立项）、`obra/superpowers`（TDD 与 Subagent 审查）、Geoffrey Huntley（无状态循环）、`@shing19_eth`（语音高密度输入与 Reflect & Reverse），以及 OWASP Top 10 for Agentic Applications（2026）。

7. **Shing（@shing19_eth）及 pstack 公开分享**：<https://x.com/shing19_eth/status/2131631652044677537>（经 FxTwitter 获取关联长文）；<https://poteto.fyi/en/interviews/>（第三方访谈索引）。独立整理八种实践，不复制长文、不将其统计数据当独立证据。
8. **BMAD Method**：<https://github.com/bmad-code-org/BMAD-METHOD>，借鉴从需求发现到计划、实现的按需分阶段流程；ADE 工作流独立编写。

9. **用户提供的综合研究手册**：<https://github.com/pwl1987/ade-handbook/blob/c1bfb890ab45dc4815e65af58f37c2e1d587d6f3/docs/poteto-and-vibe-coding-handbook.md>。保留原材料，不重新授予其中第三方内容许可；ADE 新增主题、通用中文提示和方法映射均为独立整理，未经证实的排名、声称绩效与特定宿主安装步骤不视为实测。2026-12-24 复查 pstack 的路由器原文、60 个技能目录、22 个剧本目录；新增工具条目仅经仓库元数据核对，尚未安装或安全实测。
