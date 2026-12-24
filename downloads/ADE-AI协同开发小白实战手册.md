# ADE 全场景实战开发百科手册（ZCode / mCode 通用版）

> **定位**：这不是教材，也不是练习册，而是一本**拿来就能查、复制就能用的 AI 协同开发百科规范（SOP）**。  
> **主线工具**：国产智能体开发环境 **ZCode（智谱 Z.ai）** 与 **mCode（MiniMax Code）**，底层协议兼容 `AGENTS.md`、Skill（`SKILL.md`）与 MCP。  
> **融合的全球一线工程方法论**：
> - **Context Engineering（上下文工程）**（Anthropic / Karpathy / Simon Willison）：把上下文当预算而非垃圾桶；CLI 优先于臃肿 MCP；自动化反馈闭环。
> - **Spec-Driven Development & Harper Reed 流程**：先一问一答打磨 `spec.md` 与 `todo.md`，规格是唯一真相，代码只是规格的产物。
> - **`@poteto` (`pstack`) & `obra/superpowers`**：Verification-First（证据驱动）、先删后加（Subtract Before You Add）、TDD 先测后写、反方对抗性 Review。
> - **`@shing19_eth` 高效沟通法**：语音高密度输入、Reflect & Reverse（先重述再反问）、功能地图与状态流转图。
> - **Ralph Wiggum 无状态循环（Geoffrey Huntley）**：用磁盘上的任务清单 + 自动化测试对抗“上下文腐烂（Context Rot）”。
> - **体验与审美双引擎**：`ibelick/extract-taste`（提取设计系统 Token 与排版结构）+ `Learnmore-smart/software-craft-glossary`（430+ 软件工艺与手感词库，把“手感怪/卡顿/假通过”转化为专业工程落地）。

---

## 0. 先定起点：项目形态与工作形态总地图

开工前先对号入座——**选错起跑线，后面全在返工**。

### 0.1 六大项目/代码形态应对策略

| 项目 / 代码形态 | 核心风险 | 第一步必做动作 | 推荐工作流 |
| :--- | :--- | :--- | :--- |
| **绿地项目（0 → 1）** | 需求没对齐就让 AI 生成几千行无法维护的代码 | 一问一答产出 `spec.md` + “不做清单” + 状态流转图 | SDD 规格驱动 → 极简骨架 → 垂直切片 → 验收 |
| **棕地 / 遗留老项目** | 改 A 坏 B、误删历史兼容逻辑、破坏线上数据 | **只读盘点**（目录、Git 历史、锁文件、跑通基线测试） | 补特征测试（锁住旧行为）→ 最小改动 → 回归 |
| **Monorepo 多包仓库** | 根目录规则太长污染上下文；改共享包引发雪崩 | 根目录放精简总 `AGENTS.md`，各子包放局部 `AGENTS.md` | 渐进式披露规则 + 按受影响包定向跑测试 |
| **前后端分离全栈** | 前后端字段对不上、Mock 假通过、状态不同步 | 先锁定接口契约（OpenAPI / TypeScript 类型 / JSON 示例） | 先定契约 → 后端单测 → 前端联调 → 真浏览器验证 |
| **脚本 / 数据 / 自动化** | 误删真实文件、幂等性差、跑一半中断数据错乱 | 强制加 `--dry-run` 预演模式，先在样本副本上跑 | 样本验证 → 幂等校验 → 正式执行与日志留痕 |
| **开源贡献 / 提 PR** | 改了无关格式、不合社区规范导致 PR 被直接关闭 | 先读 `CONTRIBUTING.md` 和最近 10 个已合并 PR 的风格 | 最小 diff → 严格贴合原项目代码风格 → 附复现证据 |

### 0.2 五大工作形态应对策略

| 工作形态 | 核心挑战 | 标准化做法 |
| :--- | :--- | :--- |
| **单人独立开发（Solo Dev）** | 没人帮你 Review，容易越写越乱 | 把 AI 拆成“实施者”和“独立反方审查者”两个干净会话 |
| **小团队协作** | 规则不统一、PR 冲突多、互相踩代码 | `AGENTS.md` + `.github/pull_request_template.md` + CI 门禁进仓库 |
| **多 Agent 并行（Worktree）** | 多个 Agent 改同一个目录导致文件覆盖与索引打架 | 用 `git worktree` 建**仓库同级外层独立目录**，一目录一任务一写入者 |
| **长周期自主循环（Goal / Ralph）** | 单会话越聊越笨（上下文腐烂） | 状态落盘到 `todo.md` + 自动化测试，每完成 1 项就 commit 并开新会话 |
| **紧急线上救火（Hotfix）** | 慌乱中在生产乱改、扩大故障面 | 先止血回滚 → 隔离复现 → 最小补丁 → 补回归测试 → 事后复盘 |

---

## 1. 环境准备：三端系统、运行时与三套环境边界

### 1.1 操作系统一次性初始化

#### macOS（Apple Silicon / Intel）
```bash
xcode-select --install
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install git gh ripgrep fd jq ast-grep
```

#### Windows（强烈推荐 WSL2 + Ubuntu 24.04）
> 做 Web、后端、Docker 或脚本开发时，原生 Windows 路径、换行符与权限坑极多；用 WSL2 可与 Linux 线上环境保持一致，且代码务必放在 WSL Linux 文件系统（如 `~/code/`）内，不要放在 `/mnt/c/` 下。
```powershell
# 管理员 PowerShell 执行
wsl --install -d Ubuntu-24.04
```
重启进入 Ubuntu 24.04 终端后执行：
```bash
sudo apt update && sudo apt install -y git curl unzip build-essential ripgrep fd-find jq
mkdir -p ~/.local/bin && ln -sf "$(which fdfind)" ~/.local/bin/fd
```

#### Linux（Ubuntu 24.04 LTS）
```bash
sudo apt update && sudo apt install -y git curl unzip build-essential ripgrep fd-find jq
mkdir -p ~/.local/bin && ln -sf "$(which fdfind)" ~/.local/bin/fd

# 安装 GitHub CLI (gh)
(type -p wget >/dev/null || (sudo apt update && sudo apt-get install wget -y)) \
  && sudo mkdir -p -m 755 /etc/apt/keyrings \
  && out=$(mktemp) && wget -nv -O$out https://cli.github.com/packages/githubcli-archive-keyring.gpg \
  && cat $out | sudo tee /etc/apt/keyrings/githubcli-archive-keyring.gpg > /dev/null \
  && sudo chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg \
  && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null \
  && sudo apt update && sudo apt install gh -y
```

### 1.2 语言运行时（按需安装，切忌全装）
- **Node.js**：推荐 `fnm`（`curl -fsSL https://fnm.vercel.app/install | bash`）安装项目 `.nvmrc` 指定的 LTS 版本；已有项目一律用 `npm ci` / `pnpm install --frozen-lockfile`。
- **Python**：推荐 `uv`（`curl -LsSf https://astral.sh/uv/install.sh | sh`）；已有项目用 `uv sync`，绝不污染系统全局 Python。
- **Go / Rust**：按官方工具链（`go` / `rustup`）安装，依赖由 `go.mod` / `Cargo.lock` 锁定。

### 1.3 Dev / Test / Prod 三套环境与密钥铁律

| 环境 | 谁能改 | 数据与配置要求 |
| :--- | :--- | :--- |
| **本地开发（Dev）** | 你和本地 ADE | 本地模拟数据；`.env` 仅留本机，严禁进 Git |
| **测试/预发（Test / Staging）** | 仅通过 Git PR + CI 部署 | 结构与生产一致，使用独立测试库与脱敏数据 |
| **生产（Prod）** | **禁止 Agent 直连修改** | 仅发布通过验证的制品，变更前必有备份与回滚预案 |

- 仓库只提交 `.env.example`（只写键名与注释，不写任何真实密钥）。
- 一旦密钥误提交进 Git，**立刻吊销并轮换新密钥**，仅删最新提交无法抹去 Git 历史记录。

---

## 2. 开发工具与效率武装：ZCode / mCode + 命令行神器

### 2.1 主线 ADE 配置

#### 路线 A：ZCode（智谱 Z.ai 智能体工作台）
- **安装与登录**：前往智谱 ZCode 官方渠道下载桌面客户端（macOS / Windows / Linux `.AppImage`/`.deb`/`.rpm`）。打开后点击**浏览器授权登录**（国内用户可直接用 BigModel 智谱开放平台手机号关联 GLM Coding Plan 权益），或在设置中配置 BYOK API Key。
- **核心目录与配置路径**：
  - 项目规则文件：`<项目根目录>/AGENTS.md`
  - 全局 Skill：`~/.zcode/skills/<skill-name>/SKILL.md`
  - 项目 Skill：`<项目根目录>/.zcode/skills/<skill-name>/SKILL.md`（对话中按描述自动触发，或输入 `$技能名` 手动调用）
  - MCP 配置：图形界面「设置 → MCP 服务器」，或全局 `~/.zcode/cli/config.json` / 项目 `<项目根目录>/.zcode/config.json`
  - 自定义模型路由：`~/.zcode/v2/provider_config.json`

#### 路线 B：mCode（MiniMax Code 多端智能体工具）
- **桌面端**：从 MiniMax Code 官方渠道或 Windows Microsoft Store 搜索 `MiniMax Code` 安装。
- **终端 CLI 安装与启动**：
  - macOS / Linux / WSL：`curl -fsSL https://filecdn.minimax.chat/public/install.sh | bash`
  - Windows PowerShell：`irm https://filecdn.minimax.chat/public/install.ps1 | iex`
  - 验证与进入项目：
    ```bash
    mcode --version
    mcode login
    cd your-project && mcode
    ```
  - 常用内置命令：`/status`（查看账号与额度）、`/provider`（切换模型供应商）；支持搭配 MCode Stack 技能生态。

### 2.2 `AGENTS.md` 深度优化指南（Context Engineering 核心）

社区大量实测表明：**一份 500 行的臃肿规则文件，比不写规则效果还差**——它会稀释模型注意力，导致关键约束被忽略。按以下 5 条黄金法则编写和优化你的 `AGENTS.md`：

1. **严格控长（40～100 行，绝不超过 150 行）**：只写 Agent **从代码里看不出来的东西**（业务边界、精确命令、历史坑点），不要废话解释“这是一个 TypeScript 项目”。
2. **渐进式披露（Progressive Disclosure）**：
   - **根目录 `AGENTS.md` 只做路由表**：写全局命令、安全红线，以及“按需读取指针”（如“改数据库迁移前先读 `docs/DATABASE.md`”）。
   - **Monorepo 用嵌套 `AGENTS.md`**：在 `packages/web/AGENTS.md` 和 `packages/api/AGENTS.md` 分别写局部规范，Agent 改哪个目录就只加载对应规则。
3. **工具能强制的，绝不写进文字**：代码缩进、引号、import 排序交给 ESLint / Prettier / Ruff / `gofmt`，`AGENTS.md` 里只告诉 Agent 运行哪个检查命令。
4. **给正向替代方案，不只写“禁止”**：不要只写“禁止用 `any`”或“不要写乱套的状态管理”，改为“公共接口类型必须显式声明 `interface`，状态变更统一走 `store/actions.ts`”。
5. **当成“活文档”持续修剪**：每当 AI 反复犯同一个错，补一条 1 句话的硬规则；每隔 2 周做一次规则审计，把过时或已被 Linter 接管的条款删掉。

### 2.3 MCP 与命令行工具的取舍原则

- **CLI 优先原则（Simon Willison / 社区共识）**：凡是能用成熟 CLI 解决的事（`git`、`gh`、`curl`、`jq`、`rg`、`Makefile`），优先让 Agent 在终端直接跑命令，**比装一堆臃肿 MCP 更省上下文、更稳定**。
- **MCP 最小只读原则**：只在需要浏览器操控、外部文档查询或受控数据源接入时启用 MCP，且默认只开只读权限。
- **必装五大命令行效率工具**：
  - `rg -n "关键词" src/`：极速全文检索（自动跳过 `node_modules`/`.git`）
  - `fd -e ts -e py src/`：极速按文件名查找
  - `sg --pattern 'console.log($$$)' src/`（`ast-grep`）：按语法树精准搜索/重构，绝不误伤注释和字符串
  - `jq`：管道解析 JSON（`curl -s http://127.0.0.1:3000/healthz | jq .`）
  - `gh`：GitHub CLI（`gh auth login`、`gh pr create --fill`、`gh run view --log-failed`）

### 2.4 GitHub 连接、CI 与多 Agent Worktree 隔离

```bash
# 1. 首次连接 GitHub（小白推荐 HTTPS + gh 浏览器授权）
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"
gh auth login

# 2. 日常单任务分支流（严禁在 main 上裸改）
git checkout main && git pull --ff-only
git checkout -b feat/short-task-name

# 3. 多 Agent 并行开发：用 Git Worktree 把隔离目录建在主仓库外层同级目录
git worktree add ../myproj-wt-auth -b feat/auth main
git worktree add ../myproj-wt-tests -b test/legacy-regression main
# 每个 Agent 只进自己对应的 worktree 目录工作；合并完后及时清理：
git worktree remove ../myproj-wt-auth
git worktree prune
```

---

## 3. 上下文工程与高效沟通心法

1. **把上下文当预算（防 Context Rot）**：
   - 一个会话只做一件事；任务切换或对话超过 20 轮且报错堆积时，用「收口指令」把进度写进 `todo.md`，**果断新开干净会话**。
   - 不要把几千行终端报错原样粘贴，重定向到日志文件让 Agent 用 `rg` 按需检索。
2. **高密度语音输入 + 先重述再反问（Reflect & Reverse）**：
   - 用语音把用户角色、正常流程、空/错/断网/取消分支一次讲透，结尾强制要求：**“先别写代码，用你的话重述需求并反问所有模糊点，我确认后再动手。”**
3. **深度思考与 Plan Mode**：
   - 架构设计、复杂并发、疑难 Bug 排查时，先强制进入只读规划阶段，让 ADE 对比至少 2 个方案的权衡，选最简单的那个。
4. **Ralph Wiggum 无状态长任务循环（适合大批量重复/长程改造）**：
   - 把大任务拆成磁盘上的 `todo.md`（每条带明确验收命令）。每轮只让 Agent 完成 1 项 → 跑测试全绿 → `git commit` → 勾选 `todo.md` → 结束会话，下一轮用干净上下文继续下一项。
5. **UI / 交互与工程手感优化心法（`extract-taste` + `software-craft-glossary`）**：
   - 遇到**界面卡顿、操作手感怪、页面选项太复杂、局部报错拖垮全站、或怀疑测试假通过**时，不要泛泛说“优化一下”，直接要求 AI 对照专业软件工艺词库定位问题（如：渐进式披露、布局稳定性、乐观反馈、错误边界隔离、去 Mock 真实集成测试），直接落地代码并用大白话汇报用了哪几个做法。

---

## 4. 全流程标准化作业程序（设计 → 开发 → 验证 → 测试 → 上线）

| 阶段 | 核心动作 | 必拿的过关证据（缺证据不进入下一步） |
| :--- | :--- | :--- |
| **1. 设计（Design）** | 绿地一问一答产出 `spec.md` 与状态流转图；棕地只读盘点现状 | AI 复述无歧义、架构极简、基线命令可跑通 |
| **2. 开发（Build）** | 切独立分支，TDD 先写失败测试，再按垂直切片最小实现 | `git diff` 聚焦，先删后加，无多余依赖 |
| **3. 验证（Verify）** | 跑静态检查/单测 + 实际启动服务走真实接口/浏览器操作 | 真实命令退出码为 0，非口头承诺、非 Mock 假通过 |
| **4. 审查（Review）** | 新开干净会话做**只读对抗性 Code Review** + 推 PR 跑 CI | 无高危安全/数据漏洞，GitHub Actions CI 全绿 |
| **5. 上线（Ship）** | 隔离测试机预演 → 核对密钥/备份/迁移兼容 → 发布 → 冒烟探测 | 线上健康检查通过，保留上一版健康制品可随时回滚 |

---

## 5. 全场景百科解决指令库（遇到什么问题，直接复制对应指令）

> 共 12 套高频实战指令，覆盖从立项、接盘、调试、重构、UI 打磨、数据库迁移到多 Agent 并行与线上救火。把 `【】` 替换为你的实际内容即可直接发给 ZCode / mCode。

### 场景 1 · 绿地立项与规格对齐（Harper Reed + Reflect & Reverse）
```text
我要从零做一个【项目/功能简述】，目标用户是【谁】，核心解决【什么痛点】。
先不要建文件，也不要写代码。请：
1. 每次问我 1～3 个最关键的问题，帮我把需求、用户旅程、边界异常和“本阶段明确不做项”对齐清楚。
2. 对齐后输出一份精简的 spec.md（含数据模型、状态流转和验收标准）以及拆解好的 todo.md。
3. 等我确认 spec.md 后，再搭建最小可运行骨架。
```

### 场景 2 · 棕地接盘与只读盘点
```text
先不要修改任何文件。请只读检查当前仓库：
1. 查看 git status、最近 15 次 git log、目录结构与包管理锁文件。
2. 找出项目的安装、启动、lint 和测试命令，并实际运行一遍作为基线。
3. 画出核心入口与数据流向，指出潜在技术债或高风险区域；严格区分“已证实的事实”和“推断”。
```

### 场景 3 · 无测试老代码安全重构（特征测试锁行为）
```text
我需要重构【目标模块/文件】，但目前测试覆盖不足。
请严格按两步走，不要一步直接大改：
第一步：只读分析现有对外行为与边界输入，先补齐“特征测试（Characterization Tests）”把当前行为完整锁住并跑绿（不要改业务代码）。
第二步：在测试全绿的保护下，以最小改动完成重构（先删后加，保持对外契约不变），重跑全部测试并给出 diff 摘要。
```

### 场景 4 · 万能日常功能开发契约（TDD 垂直切片）
```text
【分支】feat/___
【目标】实现【功能】，完成意味着：【验收条件 1 / 2 / 3（可运行、可观察）】
【边界】只修改相关文件；不新增非必要依赖；不动无关模块和生产配置。
【执行要求】
1. 先核对现有代码与复用能力，有歧义先反问我。
2. 先补/改可重复的自动化测试，再写实现代码。
3. 完成后实际运行检查命令和真实接口/页面流程，贴出真实命令、退出码、关键输出和改动清单。
```

### 场景 5 · 疑难 Bug 根因排查（禁止盲猜乱改）
```text
【异常现象】___
【触发条件】___
【预期表现】___
先不要改业务代码。请先用测试或命令稳定复现这个错误，保存真实报错日志；沿着调用链和 git log 定位根因。
区分“已证实事实”与“假设”，给出最小修复方案；修复后重跑同一复现步骤证明彻底解决，不得通过删断言或吞异常来绕过报错。
```

### 场景 6 · 界面卡顿 / 手感怪 / 选项复杂 / 怀疑假通过（Craft Glossary 专项优化）
```text
当前【页面/模块】存在以下问题：【例如：界面卡顿 / 操作手感怪 / 页面选项太复杂 / 局部报错拖垮全站 / 怀疑测试假通过】。
请先对照软件工艺与交互体验的最佳实践（如渐进式披露、布局稳定性、乐观反馈、错误边界隔离、去 Mock 真实集成验证等），找出对应的专业优化做法：
1. 直接把可落地的改进改到代码里，并跑通验证。
2. 改完后用大白话告诉我：你具体用了哪几个做法、改了哪里、用户实际体验会有什么变化。
```

### 场景 7 · 提取设计品味与 UI 视觉升级（Extract Taste 思路）
```text
请先不要直接堆砌零散样式。先为【目标页面】定义一套克制统一的 Design Tokens（色板、字号阶梯、间距、边框、阴影与明暗主题变量）和组件规范，确保排版层级清晰、对比度达标、移动端自适应。
给出方案确认后再落地代码，避免引入臃肿的外部依赖。
```

### 场景 8 · 性能优化（Benchmark 证据驱动，禁止凭感觉优化）
```text
【目标接口/页面/脚本】感觉很慢，优化目标是【例如 P95 < 200ms 或构建 < 10s】。
先不要改代码。请：
1. 建立可重复的基准测量脚本，先测出当前优化前的真实数据（多轮取中位数）。
2. 用剖析工具或计时日志找出真正的瓶颈点，而不是靠猜。
3. 实施最小改动优化后，用同一基准脚本复测对比，同时证明所有业务功能与测试行为完全不变。
```

### 场景 9 · 数据库迁移 / 接口破坏性变更（高危操作）
```text
我们需要对【表结构 / API 契约】做变更：【具体描述】。
先不要直接执行迁移。请先评估：
1. 是否向前兼容（老版本代码在新表结构下能否存活，支持平滑发布与回滚）？
2. 存量数据如何安全迁移与备份？是否需要采用“先加新列双写 → 迁移历史 → 再切读删旧列”的两步策略？
3. 输出迁移脚本、回滚脚本及在隔离测试库演练的验证步骤，等我确认后再执行。
```

### 场景 10 · 独立对抗性 Code Review（防 AI 自卖自夸）
```text
请以“严苛的资深代码审查者”身份，只读审查当前 git diff（严禁修改任何文件）。
重点猎杀以下真实缺陷：
1. 业务逻辑漏洞、空值/并发/重试边界异常。
2. 安全与权限越权、敏感信息泄露。
3. 局部报错是否会导致全局崩溃。
4. 测试是否存在过度 Mock 或断言缺失导致的“假通过”。
每条发现请给出：文件与行号、复现方式、预期 vs 实际、严重级别。不要因为个人风格偏好阻塞合并。
```

### 场景 11 · 审计与瘦身 `AGENTS.md` / Skill 规则
```text
请只读审计当前仓库的 AGENTS.md、Rules 和 Skill 文件：
1. 找出与实际代码/package.json 矛盾、过时、或重复的条款。
2. 找出本应交给 Linter/Formatter/CI 强制执行、却写在文字规则里的内容。
3. 提出精简方案（根目录 AGENTS.md 目标控制在 40～100 行，复杂细节拆成按需读取指针），等我确认后再修改。
```

### 场景 12 · 紧急线上救火（Hotfix）与会话收口交接
```text
【紧急救火模式】线上出现故障：【现象与日志摘要】。
1. 优先确认是否可以通过回滚上一个健康制品立刻止血；严禁直接在生产环境试错。
2. 在独立 hotfix 分支复现问题，只做最小止血改动，严禁顺手重构无关代码。
3. 补上防复发回归测试，给出完整验证证据与合并建议。
```
```text
【会话收口交接】请在当前边界停止扩展修改，按真实 Git 状态与运行结果汇报：
1. 已完成项（附 commit SHA、改动文件列表）。
2. 已验证项（真实命令与结果）与未验证/阻塞项（如实说明原因）。
3. 遗留风险，以及下一次新开干净会话时的唯一建议起点。
```
