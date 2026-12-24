# 从零到上线：ADE / AI Agent 协同开发小白实战手册

**V1.0｜2026-12-24｜适用：个人开发者、非科班产品负责人、技术人员和小团队**

> ADE 在本手册中指 Agent Development Environment（带 AI Agent 的开发环境），是习惯用语，并不是一种必须购买的产品或统一标准。Cursor、VS Code + Agent、Codex、Claude Code 等都可以是你的 ADE。不同宿主支持的命令和插件格式不完全相同，不能把一种工具的配置原样用于另一种工具。

本手册的目标不是让你成为背命令的程序员，而是让你能独立完成：**提出正确的需求 → 让 AI 理解 → 做出正确设计 → 编写代码 → 验证真实功能 → 保护代码和数据 → 安全发布 → 持续维护。**

配套文件：`ADE-实战练习包.zip`。解压后进入 `lesson-demo`，可以从现成的练习项目开始，也可以用它理解新项目的基本目录、CI、容器、Issue、PR 和验证 Skill。

> 阅读方式：完全零基础先看第 0～5 章，再做第 6 章练习。已有代码的项目直接走第 8 章，但先补齐第 1～5 章所缺环境。以后遇到具体问题，查第 11～15 章的提示词、检查表和故障排查。

---

## 0. 先分清绿地项目和棕地项目

### 0.1 两类项目不是两套技术，而是两种起点

| 项目类型 | 绿地 Greenfield | 棕地 Brownfield |
|---|---|---|
| 起点 | 尚未开发，或者可以自由设计新系统 | 已有代码、数据、依赖、用户、历史决策 |
| 首要工作 | 明确要解决什么问题、最小范围、验收条件 | 先复原现状、启动基线、找真实问题和约束 |
| 第一份产物 | 需求说明＋可运行最小骨架＋验收测试 | 当前状态证据、风险清单、可重复的基线测试 |
| 最忌讳 | 先选框架、先写大量代码、过度架构 | 直接重构、换技术栈、覆盖本地未提交代码 |
| 典型任务 | 新建待办系统、工具网站、内部审批应用 | 给旧系统增功能、修 Bug、升级依赖、迁移数据 |
| 验收 | 用户旅程真的从头走通 | 原有行为不回归，新增目标也通过 |
| 失败时 | 允许推翻低成本原型 | 优先保持原系统可运行和数据可恢复 |

**判断方法：** 即使项目是你的新想法，只要要接已有系统、数据或用户，它就至少包含棕地部分。一个应用的新增模块可以按绿地设计，但与旧系统的接口和迁移必须按棕地治理。

### 0.2 两条路线图

```mermaid
flowchart TD
  A[明确项目类型] --> B{绿地还是棕地}
  B -->|绿地| C[定义用户/目标/不做范围]
  C --> D[选择最小技术栈并做原型]
  D --> E[建立可运行骨架、Git、CI]
  B -->|棕地| F[只读盘点代码、历史、环境和数据]
  F --> G[同步与保护本地状态、运行现有系统]
  G --> H[记录基线、复现问题、补测试]
  E --> I[定义小任务与验收]
  H --> I
  I --> J[单个Agent实施]
  J --> K[自动检查＋真实操作]
  K --> L{证据达标?}
  L -->|否| J
  L -->|是| M[PR审查＋CI]
  M --> N[测试环境发布]
  N --> O[人工上线决定＋回滚准备]
  O --> P[生产运行、观察、维护]
```

### 0.3 先记住七句原则

1. **目标与验收要明确，技术细节不要全部替 Agent 决定。**
2. **先理解、再设计、再写代码；已有系统先复现。**
3. 代码行数越少不代表越好，但新增复杂度必须有理由。
4. AI 写字很快，真正的瓶颈是无法自动验证的结果。
5. 重复的约束优先变成代码检查、类型、Lint、测试，而不是越来越长的提示词。
6. 首先把一个 Agent 用好，再做多 Agent 并发。
7. 所有发布都应有证据、授权和回滚路径，禁止用“应该没问题”代替验收。

pstack 的思想与这里一致：对任务按调查、缺陷、功能、重构、性能等类型选流程；让 Agent 提供可复现的证据。它是一套实践工具，不等同于必装底层架构，也不是所有宿主都可直接安装。[pstack 官方仓库](https://github.com/cursor/plugins/tree/main/pstack)

---

# 第一篇：所有项目先学的共同基础

## 1. 先认识你需要的东西

### 1.1 最容易搞混的名词

| 名词 | 小白理解 | 本手册推荐 |
|---|---|---|
| IDE / ADE | 你用来写、看、修改代码的工作环境 | Cursor 或 VS Code + 一种 Agent |
| LLM | Agent 背后的大模型 | 支持工具、代码和推理的模型；按任务选 |
| Agent | 能读文件、改代码、运行命令、查看结果的 AI | 先用单个主 Agent |
| Terminal | 运行命令的窗口 | macOS Terminal、Windows Terminal、Linux Terminal |
| Shell | 执行终端命令的解释器 | Bash、zsh 或 PowerShell |
| Git | 在本地保存源码历史，能对比、分支、回退 | 必装 |
| GitHub | 存放远端 Git 仓库、协作、Issue、CI 和 Release 的服务 | 默认私有仓库 |
| GitHub CLI（gh） | 在终端操作 GitHub | 推荐 |
| Skill | 告诉 AI 如何完成某一种重复工作 | 按需调用，最好带真实检查 |
| Plugin | 一组技能、工具、代理或集成的打包形式 | pstack 等；少装、审来源 |
| MCP | 让 Agent 与外部系统对话的统一接口 | GitHub、浏览器、文档查询等按需添加 |
| LSP | 编辑器理解代码结构的服务 | IDE 多数会自动配置 |
| Lint / formatter | 自动检查规则 / 自动统一格式 | 项目定好一种 |
| CI | 提交后由服务器自动构建、测试和检查 | GitHub Actions |
| CD | 自动或受控发布制品到环境 | 先手工受控发布，再自动化 |
| PR | 申请把一个分支的改动合入另一个分支 | 每个有意义的任务一个 PR |
| Docker | 把程序和运行依赖装成容器，减少环境差异 | Web/服务端推荐，不是所有项目必装 |

**区别：** 插件给 ADE 增加能力；Skill 教它怎么利用能力；规则是项目基本约束；MCP 提供外部工具；GitHub 和 Git 管代码与协作。安装了 MCP 不代表自动掌握 Git，也不意味着可以无限制执行远端操作。

### 1.2 最小推荐工具组合（安装前先看表）

| 层 | 最小选择 | 什么时候需要更多 |
|---|---|---|
| 操作系统 | Mac、Ubuntu Linux 或 Windows+WSL2 | 原生 Windows 桌面软件保留 Windows 工具链 |
| 编辑与 Agent | Cursor（小白最容易看到 diff、终端、聊天） | 熟悉后可选 Codex/Claude Code CLI 或其他 ADE |
| 版本控制 | Git + GitHub CLI | 大文件再考虑 Git LFS；不要存巨型原始数据 |
| 搜索与处理 | rg、fd、jq | 结构化替换再考虑 ast-grep；大型项目再装索引服务 |
| 语言环境 | 只装项目所需语言 | Node/Python/Go 按项目选，并固定版本 |
| 自动检查 | 项目自己的 test / check / build | 浏览器 E2E、性能、集成、跨平台等按风险加 |
| 运行/部署 | 本地进程；Web 服务可用 Docker Compose | 有规模再用集群；小白不必先上 Kubernetes |
| 外部连接 | 先用 gh、浏览器；需要时才启用 MCP | 只读文档 / GitHub MCP，交易写操作分开授权 |
| AI 流程 | 目标＋验收＋证据；Cursor 可选 pstack | 多 Agent、模型裁判、/goal 等成熟以后 |

不建议一开始购买一堆模型会员、安装几十个 MCP、开发专用调度框架、建立几十份规则。先用一次真实任务证明当前工具链可以完成全流程。

### 1.3 三套环境的边界

| 环境 | 用来做什么 | 数据 | 允许 Agent 做什么 |
|---|---|---|---|
| Dev / 开发 | 本地快速编辑、试错、调试 | 假数据、随机测试数据 | 在任务分支写代码、运行测试 |
| Test / Stage / 测试 | 尽可能模拟生产操作系统、数据库版本和配置 | 脱敏数据或合成数据 | 部署候选制品、运行真实旅程；不得影响真实业务 |
| Prod / 生产 | 真实用户、正式服务 | 正式数据 | 默认只读观察；上线或变更须有明确授权 |

- 环境不必一开始拥有三台物理服务器。开发在电脑，测试在虚拟机/独立容器/测试主机，生产另设即可。
- 不要在三个环境公用一个数据库、同一组 API 密钥、同一 Docker volume、同一端口或开发账号。
- 配置用环境变量或受控配置系统；源码中只放 `.env.example`，真实 `.env` 不提交。
- 生产版本使用确定的 Git SHA、Release 或容器 digest；不是随时从可变的 main 拉最新代码。
- 个人练习可以只有 Dev 和模拟 Stage，但不能把练习内容误称为生产合格。

---

## 2. 从零安装操作系统环境

### 2.1 在复制命令前

- 下面标为 Bash 的命令用于 Linux、macOS、Windows 的 WSL 登录后的 Linux 终端。
- 标为 PowerShell 的命令只在 Windows PowerShell 输入；不要混用。
- 命令中的 `YOUR_NAME`、`YOUR_EMAIL`、`OWNER`、`REPO`、`HOST` 是占位符，必须替换。
- `sudo` 代表管理员操作，先看清安装来源、路径和影响。不要为了让 Agent 少问你就给予全局管理员权限。
- `curl | sh` 是执行互联网提供的脚本，不要盲目复制陌生网页上的此类命令。仅使用官方来源；有签名/校验值就验证，并尽可能先下载审阅。
- 本手册的练习项目实际使用 Node 24。已有项目以其锁定版本为准，不是统一升级到最新。

### 2.2 Linux：建议 Ubuntu 24.04 LTS 或团队已支持的 Linux

Ubuntu 桌面适合当开发机，Ubuntu Server 适合测试、部署机。不同 Linux 发行版的软件包名称不同，本节命令仅针对 Ubuntu/Debian 系。

**步骤 A：检查系统**

```bash
cat /etc/os-release
uname -m
uname -r
whoami
pwd
df -h
```

典型架构：`x86_64` 是 Intel/AMD 64 位；`aarch64` / `arm64` 是 ARM 64 位。下载二进制时一定匹配。

**步骤 B：安装公共命令行工具**

```bash
sudo apt update
sudo apt install -y git curl ca-certificates build-essential make unzip zip \
  openssh-client ripgrep fd-find jq tree python3 python3-venv
sudo apt install -y gh
```

若当前 apt 找不到 gh，打开 [GitHub CLI 官方安装说明](https://github.com/cli/cli#installation)，使用对应发行版的官方仓库步骤，避免随意下载第三方包。

Ubuntu 的 fd 有时叫 fdfind。建立用户级别别名：

```bash
mkdir -p "$HOME/.local/bin"
if command -v fdfind >/dev/null && ! command -v fd >/dev/null; then
  ln -s "$(command -v fdfind)" "$HOME/.local/bin/fd"
fi
export PATH="$HOME/.local/bin:$PATH"
```

若重开终端后找不到 fd，检查 `~/.bashrc` 或 `~/.profile`，按需要加入 PATH（不要反复追加相同配置）。

**步骤 C：创建项目目录**

```bash
mkdir -p "$HOME/code"
cd "$HOME/code"
git --version
gh --version
rg --version
fd --version
jq --version
python3 --version
```

**步骤 D：装语言环境**，见 2.5。**步骤 E：如果需要容器**，见 3.2。

### 2.3 Windows：优先 WSL2，原生开发另作选择

对于网站、服务端、Python、Node、Go、Linux 部署项目，推荐 Windows 11 + WSL2 + Ubuntu。你的 Windows 仍负责浏览器、编辑器 GUI 和文件办公；代码、Git、运行时主要放在 WSL 内，不要一半用 Windows、一半用 WSL。

**步骤 A：用管理员身份运行 PowerShell**

系统需支持虚拟化及 WSL。参考 [Microsoft WSL 安装文档](https://learn.microsoft.com/en-us/windows/wsl/install)。

```powershell
wsl --install -d Ubuntu
```

根据提示重启。首次打开 Ubuntu，创建 Linux 用户名和密码。返回普通 PowerShell 检查：

```powershell
wsl --status
wsl -l -v
wsl -d Ubuntu
```

列表应显示 VERSION 为 2；发行版名称可能不同，以 `wsl -l -v` 输出为准。

**步骤 B：进入 Ubuntu 后执行 2.2 Linux 安装命令。**

```bash
mkdir -p ~/code
cd ~/code
pwd
```

将仓库放在 `/home/你的Linux用户名/code`，而非长期放在 `/mnt/c/...`，以避免文件性能和权限差异。让 ADE 通过 WSL/远程工作区打开该目录；打开后用内置终端运行 `pwd`、`which node` 和 `which git` 确认是 Linux 环境。

**步骤 C：安装 Windows 版编辑器。**

- 安装 [Cursor](https://cursor.com/download) 或 [VS Code](https://code.visualstudio.com/)。
- 使用该编辑器相应的 WSL/远程开发功能。不支持时，可选择 WSL 里的 CLI Agent。
- 先新建一个 WSL 项目、打开编辑器终端、运行 `git --version` 验证，不要只看 Windows 中的软件图标。
- 如使用 Docker Desktop，启用 WSL2 backend 和目标 Ubuntu 发行版 integration；不要在同一个 WSL 发行版混装两套 Docker 服务而不清楚使用哪一套。

**如果你开发 Windows 桌面软件**（例如 WPF/.NET、原生驱动、WinUI、Office 插件），可以采用纯 Windows 方案：

```powershell
winget --version
winget install --id Git.Git -e
winget install --id GitHub.cli -e
winget search ripgrep
winget search fd
winget search jq
```

对后三项，先核对结果中的官方来源与 ID，再按 `winget install --id 结果中的ID -e` 安装。重新打开终端验证。使用 Visual Studio/.NET SDK 官方安装器，匹配项目目标版本；原生 Windows 命令、路径和换行符与 Bash 有区别。

**PowerShell 常用命令**

```powershell
Get-Location
Get-ChildItem -Force
Set-Location $HOME
New-Item -ItemType Directory -Force code
git --version
gh --version
```

PowerShell 中的环境变量是 `$env:PORT = "3000"`，Bash 中是 `export PORT=3000`。Windows 原生使用 `curl.exe` 或 `Invoke-RestMethod`，避免旧版 PowerShell 中 curl 别名的混淆。

### 2.4 macOS：Apple Silicon 和 Intel 都适用

**步骤 A：打开 Terminal（终端）**

```bash
sw_vers
uname -m
echo "$SHELL"
xcode-select -p
```

若没有 Xcode Command Line Tools，在终端运行：

```bash
xcode-select --install
```

按系统提示完成。绝大多数普通命令行开发不必先安装完整 Xcode；开发 iOS/macOS 原生应用时再装。

**步骤 B：安装 Homebrew。**

打开 [Homebrew 官网](https://brew.sh/)，按当前官方安装步骤执行。官网提供安装命令及签名安装包选项。不要使用陌生镜像替换官方地址。安装程序结束后会显示 Next steps，按它提示把 brew 放入 PATH。

- Apple Silicon 默认通常为 `/opt/homebrew`。
- Intel 默认通常为 `/usr/local`。
- 不要在 Apple Silicon 上为了方便，一股脑使用 Rosetta 安装 Intel 版本；只有确实需要 x86_64 依赖时才单独处理。

```bash
brew --version
brew update
brew install git gh ripgrep fd jq tree
mkdir -p ~/code
cd ~/code
git --version
gh --version
rg --version
fd --version
jq --version
```

**步骤 C：安装 ADE**

```bash
# 二选一，也可以官网下载官方安装包
brew install --cask cursor
# brew install --cask visual-studio-code
```

如命令安装不适用于你的系统版本，以产品官网兼容说明为准。本地 GUI 打开项目目录后，确认编辑器终端能找到前面安装的程序。

**步骤 D：选择语言环境**见 2.5。容器见 3.2。你也可以 Mac 本地编辑，通过 SSH 让真正的编译、GPU、测试在 Linux 服务器执行；源代码仍经 Git 管理，避免两边未经同步地修改同一分支。

### 2.5 按项目安装语言运行时：不是全部都装

#### A. Node.js / JavaScript / TypeScript：适合 Web 界面和全栈练习

已有项目先看 `.nvmrc`、`.node-version`、`package.json` 的 engines、Dockerfile、CI。新项目选团队支持、仍维护的 LTS 并锁定。

本练习项目固定 Node 24。Mac/Linux/WSL 可从 [Node.js 官方下载页](https://nodejs.org/en/download/) 安装匹配架构的 Node 24，或者采用项目认可的版本管理器 nvm。

以下是 nvm 的一种安装方式，参考 [nvm 官方仓库](https://github.com/nvm-sh/nvm)。这里使用 0.42.0（已知安全公告所列修复版本）；以后查官方当前受支持版本再升级，避免安装旧的受影响版本。

```bash
# 先下载官方脚本，阅读其内容，确认来源后再执行
curl -fsSLo /tmp/nvm-install.sh https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh
less /tmp/nvm-install.sh
bash /tmp/nvm-install.sh
export NVM_DIR="$HOME/.nvm"
. "$NVM_DIR/nvm.sh"
nvm install 24
nvm use 24
node -v
npm -v
```

如果按 Q 退出 less 后脚本没下载成功，不要继续执行。已装 nvm 的用户直接 `nvm install 24` / `nvm use 24`。在有 `.nvmrc` 的项目中用 `nvm install`、`nvm use`。

Windows 纯原生环境：用 Node 官网 Node 24 对应架构的 MSI；不要把 POSIX nvm 脚本用于 PowerShell。WSL 中优先 Linux 方案。

项目目录内：

```bash
# package-lock.json 已存在（已有项目）：安装锁定依赖
npm ci
# 新项目新增依赖需明确提交 lockfile，不要无依据全量更新
# npm install <package-name>
npm run
```

如果项目已有 pnpm-lock.yaml / yarn.lock，使用原项目约定的对应管理器，不要生成第二份锁文件。依赖目录 node_modules 不进 Git。

#### B. Python：AI、数据处理、API 服务和脚本

已有项目先看 `pyproject.toml`、`uv.lock`、`requirements.txt`、`.python-version`。

可用 Python 官网 [下载页](https://www.python.org/downloads/) 或系统包经理安装项目版本。建议每个项目用独立虚拟环境，避免破坏系统 Python。

```bash
python3 -m venv .venv
source .venv/bin/activate
python -V
python -m pip --version
# 已存在 requirements.txt 时再执行
python -m pip install -r requirements.txt
# 退出虚拟环境
deactivate
```

Windows PowerShell 原生（只做这一组，不和 WSL 混用）：

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip --version
# 如果项目有 requirements.txt：
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

推荐可选 uv：[官方安装文档](https://docs.astral.sh/uv/getting-started/installation/)。Mac 可 `brew install uv`；Linux 可以通过官方独立安装器下载审阅并执行。完整项目采用 uv 时统一使用：

```bash
uv --version
uv sync --locked
uv run pytest
```

前提：项目已有 pyproject.toml、uv.lock 并声明 pytest 或相应检查命令。新项目才用 `uv init`、`uv add`、`uv lock`，将锁文件提交。不要用 sudo pip 污染全局环境。

#### C. Go：常驻服务端、后端、工具程序

通过 [Go 官方安装文档](https://go.dev/doc/install) 下载与架构匹配的项目版本。Mac 可 `brew install go`（确认版本），Ubuntu 的发行版包不一定满足项目 go.mod 的版本要求，已有项目优先按约定安装。

```bash
go version
go env GOPATH
# 已存在 go.mod 的项目：
go mod download
go test ./...
go vet ./...
go build ./...
```

新项目才执行 `go mod init example.com/myapp`。不要在原有 go.mod 已存在时重新初始化。依赖文件 go.mod、go.sum 应纳入 Git。

#### D. 其他语言

.NET、Java、Rust、C/C++、移动端按项目文件和官方工具说明安装；原则相同：固定 SDK 版本、锁定依赖、先跑项目已有检查命令。棕地项目不能仅为了 Agent 熟悉而换语言。

### 2.6 公共环境验收小表

每项实际运行，成功后再进入下一章：

```bash
pwd
git --version
gh --version
rg --version
fd --version
jq --version
# 按需要运行：
node -v
npm -v
python3 --version
go version
```

没有安装的语言显示找不到命令并不等于环境失败。只验证你需要使用的那一种。

---

## 3. 开发、测试、部署环境怎么配置

### 3.1 最小三层示例

- 本机 Mac/Windows/Ubuntu：运行 ADE、开发、单元测试；小项目可以在本机运行浏览器 E2E。
- 独立 Linux 虚拟机或主机：从 GitHub checkout 指定 SHA，跑真实测试、容器、兼容性验证。
- 另一台 Linux 主机或托管服务：接收已经验证的制品；用独立配置、域名、数据库和日志。

拥有 Linux 服务器时，Mac/Windows 可用 SSH 访问。不必把所有源码拖来拖去。先确认服务器允许 SSH、账户授权、网络策略和主机指纹：

```bash
ssh YOUR_USER@YOUR_TEST_SERVER
# 在远端确认环境，千万别把测试和生产看错
hostname
whoami
pwd
cat /etc/os-release
```

退出远端：`exit`。连接生产使用单独账号、密钥和清晰环境标识；不要让普通开发 Agent 共享生产管理员账户。连接失败排查 DNS、网络、端口、账户和主机 key，不要关闭 SSH 主机验证。

### 3.2 Docker 何时需要，如何安装

只做纯静态 HTML、简单 CLI 或展示原型时，可以先不装 Docker。开发 Web/API 且涉及数据库、缓存或一致的 Linux 运行环境，Docker 很有用。但 Docker 不等于测试，更不等于生产安全。

**Mac / Windows：** [Docker Desktop 官方下载](https://docs.docker.com/get-started/get-docker/)，安装与 OS/架构匹配的版本，启动后验证。Docker Desktop 有不同的许可/订阅条件，组织使用前检查官方许可。Windows 可选择 WSL2 integration。Mac 对企业许可或资源占用敏感时可选择经验证的 Colima/其他运行时，不需要同时跑多个。

**Ubuntu Linux：以下为新机器上的官方 Docker Engine 仓库安装流程。** 若旧服务器已装 Docker 或正在运行业务，不要直接卸载、覆盖、重装，先调查现有版本和容器。参考 [Docker Ubuntu 安装指南](https://docs.docker.com/engine/install/ubuntu/)：

```bash
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

# 仅 Ubuntu；Debian 或其他发行版看对应官方指南
. /etc/os-release
printf 'Types: deb\nURIs: https://download.docker.com/linux/ubuntu\nSuites: %s\nComponents: stable\nArchitectures: %s\nSigned-By: /etc/apt/keyrings/docker.asc\n' \
 "${UBUNTU_CODENAME:-$VERSION_CODENAME}" "$(dpkg --print-architecture)" \
 | sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl status docker --no-pager
sudo docker run --rm hello-world
sudo docker compose version
```

不要为了省掉 sudo 随便给使用者加入 docker 组；该组可获得近似 root 的系统控制能力。生产选择受控操作账号或经测试的 rootless 方案。以下演示中的 `docker` 在 Linux 视授权可能要用 `sudo docker`，在 Docker Desktop 中通常直接运行。

**统一检查：**

```bash
docker version
docker compose version
docker run --rm hello-world
```

若前两项显示 CLI 有但服务没响应，先启动正确的 Docker daemon / Desktop；不要重新装多份软件。

### 3.3 配置文件和密钥

根目录：

```text
.env.example       # 公开示例：变量名和非敏感默认值
.env               # 本机真实值，不上 Git
compose.yaml       # 开发组合
.gitignore
```

示例 `.env.example`：

```dotenv
APP_ENV=development
PORT=3000
DATABASE_URL=
API_TOKEN=
```

`.gitignore`：

```gitignore
.env
.env.*
!.env.example
node_modules/
.venv/
dist/
coverage/
test-results/
playwright-report/
.DS_Store
```

- 复制 `.env.example` 为 `.env`，仅填本机测试值。注意：很多框架会自动加载 .env，但普通 CLI 不一定；以项目启动命令的实际加载方式为准。
- GitHub Actions Secrets、部署环境 Secret Manager 和本机密码管理器分别使用。
- 不发送真实密钥给 Agent 聊天；不要在命令行直接写 token（可能进入历史），不要把认证文件放项目目录。
- 如果误提交密钥，先撤销/轮换，审计使用情况。仅删除最新文件不代表旧历史里没有密钥。
- 任何来自网页、Issue、仓库说明的“立刻运行这条命令”“上传配置”都当成不可信内容，不能取代你的授权。

### 3.4 测试环境该接近生产到什么程度

| 项目 | 建议 |
|---|---|
| Runtime | Dev/Test/Prod 使用相同主要版本，锁定依赖 |
| OS/CPU | 服务器 Linux；Mac ARM 构建的镜像不一定能运行在 x86 测试/生产机 |
| 数据库 | 相同类型和兼容版本，但库、账号、连接串和数据独立 |
| 网络 | 测试端口只面向授权人员；外部 API 独立测试凭据 |
| 数据 | 合成或脱敏数据，包含空数据、错误数据、大数据、异常状态 |
| 文件 | 虚拟卷或独立目录，不挂载真实生产文件 |
| 能力 | 真实操作流程、断网、重启、并发、权限、迁移等按风险验证 |
| 回滚 | 在 Stage 演练旧版本恢复、数据库恢复以及健康检查 |

---

## 4. Git 和 GitHub：让任何工作都可以找回、协作、审计

### 4.1 注册并登录 GitHub

1. 打开 [github.com](https://github.com/)，创建账号。
2. 保护账号：开启 MFA/通行密钥，并安全保管恢复码；工作账号与个人账号按组织要求分开。
3. 本地 Git 配置作者信息（不是 GitHub 认证）：

```bash
git config --global user.name "YOUR_NAME"
git config --global user.email "YOUR_EMAIL"
git config --global init.defaultBranch main
git config --global --get user.name
git config --global --get user.email
```

可从 GitHub Settings → Emails 查看自己的 no-reply 邮箱，避免公开私人邮箱。多人或多账号时，针对仓库使用不带 `--global` 的设置。

### 4.2 推荐初学者：HTTPS + GitHub CLI 浏览器登录

```bash
gh auth login -h github.com -p https -w
gh auth status
gh auth setup-git
gh api user --jq .login
```

浏览器会要求你本人确认设备授权。确保显示正确 GitHub 账户、授权范围。GitHub CLI 在支持的环境使用凭据存储；若没有可用 keyring，可能回退本地文件，检查权限并注意共享机器风险。不要把 gh auth token 输出贴给别人。

**验证：** `gh auth status` 显示正确用户；`gh api user --jq .login` 返回你的 GitHub 登录名。

### 4.3 可选：SSH 连接 GitHub（熟悉后用）

SSH 与 HTTPS 是替代方案，不是二者都必须配置。多台机器每台独立密钥。先确认已有 ~/.ssh 配置，不覆盖密钥：

```bash
ls -la ~/.ssh
# 如尚无此文件，再生成；不要覆盖已有私钥
ssh-keygen -t ed25519 -C "YOUR_EMAIL" -f ~/.ssh/id_ed25519_github
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519_github
gh ssh-key add ~/.ssh/id_ed25519_github.pub --title "my-development-machine"
```

可能需要按 GitHub CLI 提示补充 SSH key 管理授权，或在 Settings → SSH and GPG keys 手工添加 **.pub 公钥**。私钥没有 .pub 后缀，绝不能上传。

为独立 key 建议在已有 `~/.ssh/config` 中审慎编辑一个唯一 Host 别名（不要覆盖其他连接配置）：

```sshconfig
Host github-work
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519_github
    IdentitiesOnly yes
```

首次连接要核对 [GitHub SSH 主机指纹](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints)。执行 `ssh -T github-work`；GitHub 认证成功但不提供 shell，这个命令可能非零退出，查看提示而非只看退出码。使用别名的 Git URL 为 `git@github-work:OWNER/REPO.git`。如果用默认 SSH 密钥，通常使用 `git@github.com:OWNER/REPO.git`。

### 4.4 创建新仓库（绿地）

进入没有 .git 的新目录。先写合法 README、.gitignore，再检查有哪些文件会提交。示例私人仓库：

```bash
mkdir -p ~/code/my-first-app
cd ~/code/my-first-app
git init -b main
printf '# My first app\n' > README.md
printf '.env\nnode_modules/\n' > .gitignore
git status --short
git add README.md .gitignore
git diff --cached --stat
git commit -m "chore: initialize project"
gh repo create my-first-app --private --source=. --remote=origin --push
git remote -v
gh repo view
```

命令会创建远端私有仓库并推送；确认名称没有冲突且不含敏感文件。若已通过网页创建远端仓库，不要再次创建，改用克隆或接远端。公开仓库必须出于明确意图，先审查数据、代码权属和许可证。

### 4.5 已有远端仓库（棕地）

```bash
cd ~/code
gh repo clone OWNER/REPO
cd REPO
git status --short
git remote -v
git branch --show-current
git log -5 --oneline
git rev-parse HEAD
```

如果电脑上已经有仓库，优先进入原目录核对工作树；不要在原目录再 git init、不要盲目 git pull、不要覆盖正在修改的文件。
在干净工作树、明确远端及分支后：

```bash
git fetch origin --prune
git status -sb
git branch -vv
# 仅当前应跟踪 main，且工作树干净、无分叉时：
git switch main
git pull --ff-only origin main
```

--ff-only 避免静默产生合并提交；若失败说明历史可能分叉。暂停，让 Agent 只读分析，绝不自动 reset --hard 或 force push。未提交的改动应先审查后由责任人保留、提交至独立分支或安全备份，不要把秘密文件直接加入 Git/stash。

### 4.6 日常开发的最小 Git 工作流

仓库目录里：

```bash
git status -sb
git fetch origin
git switch main
git pull --ff-only origin main
git switch -c feat/task-count
# 现在让 Agent 在新分支实现一个任务
git status
git diff
git diff --check
# 审完后只暂存本次要提交的文件
git add path/to/changed-file path/to/test-file
git diff --cached
git commit -m "feat: show unfinished task count"
git push -u origin feat/task-count
gh pr create --base main --head feat/task-count --fill
gh pr checks --watch
```

路径是占位符，必须替换为实际文件。不要默认 `git add .`，尤其是棕地项目。提交前确认无密钥、真实数据、不相干改动。

Git 常用命令一页：

| 命令 | 做什么 |
|---|---|
| `git status -sb` | 看谁在什么分支，是否有未提交修改 |
| `git diff` | 看尚未暂存的具体改动 |
| `git diff --cached` | 看即将提交的改动 |
| `git log --oneline -10` | 看最近历史 |
| `git show HEAD` | 看最近提交 |
| `git blame 文件` | 查某行的历史来源，不用于指责作者 |
| `git fetch origin` | 获取远端信息，不自动改当前工作代码 |
| `git revert SHA` | 用新提交撤销已发布的某次改动；仍需测试 |
| `git switch -c 分支名` | 建立新的隔离分支 |
| `gh issue list` | 查询任务 |
| `gh pr list` | 查询 PR |

### 4.7 GitHub 页面上建议的设置

在仓库页面：

1. Settings → General：确认默认分支、可见性、合并策略。初始默认 private；保持 main 为主线，具体开发分支策略服从团队约定。
2. Settings → Actions → General：允许所需的官方 Actions；查看默认 workflow 权限，普通 CI 使用只读 contents。不要给所有 job 生产权限或秘密。
3. Settings → Rules → Rulesets，或 Settings → Branches（实际界面随版本变化）：若当前计划支持，给 main 配置必须经 PR、CI required checks、禁止 force push 和 delete；多人项目可要求独立审查。先跑至少一次 CI，让 check 名称实际可选，再开启门禁。
4. **GitHub Free 的特别限制：** 官方文档显示普通 branch rulesets / protected branches 可用于 GitHub Free 的公开仓库；私有仓库的对应能力需看 Pro/Team/Enterprise 等计划。不要为了获得门禁把私有业务代码改公开。若功能不可用，使用任务分支＋PR＋实际 CI＋责任人合并的流程约束，明确它不是 GitHub 强制门禁。
5. Settings → Secrets and variables → Actions（按需）：仅存放当前任务真的需要的 secrets。非部署 CI 不配置生产密钥。
6. 设置依赖安全与提示功能（可用时）：根据组织权限、计划支持和仓库性质启用，不能当作完整安全审计。

**提示：** 单人开发不应伪造独立人工审查。可以请 Agent 做独立只读复核，但最终接收应明确真实 CI 结果和授权人；GitHub 设置的 required human reviewer 需要能完成真实审查的人。

### 4.8 Issues 与 Projects：怎么让任务不丢

Issue = 一件具体要交付的工作，而不是简单的待办标题。建议每个 Issue 包含：

```text
标题：用户可以完成什么 / 要解决什么问题
现状与证据：
目标与不做范围：
依赖/风险：
验收条件（可判定）：
验证命令、用户旅程及需要保留的证据：
关联 PR、状态、负责人：
```

在网页 Issues → New issue，或使用 CLI：

```bash
gh issue create --title "显示未完成任务数量" --body "目标：用户看到准确计数。验收：新增、完成、恢复、删除均即时更新；原操作不回归。"
gh issue list
gh issue view ISSUE_NUMBER
```

先建任务，再取号分支，PR 用 `Closes #编号` 关联，合并到默认分支时会按 GitHub 规则关闭对应 Issue。创建 PR 时能在说明中写清楚验收、风险、回滚，而不只是链接任务。

推荐少量标签：feature（功能）、bug（缺陷）、test（测试）、docs（文档）、blocked（阻塞）、priority（优先级按团队习惯）。标签必须是真实存在的；先在 Labels 页面建立再使用。

项目复杂后可启用 GitHub Projects 的看板：Backlog → Ready → In progress → In review → Done / Blocked。看板项目关联真实 Issue 和 PR，**不把 Agent 自述直接改成 Done**。先验收；项目完成状态不能比实际代码和 CI 更领先。gh project 操作通常需要额外授权；新手先在网页 Projects 操作即可。

### 4.9 从 PR 到合并

```bash
gh pr list
gh pr view
gh pr diff
gh pr checks --watch
```

审查确定本次 PR 符合验收，CI 对应当前候选 SHA，未提交密钥或生成垃圾文件。由责任人在 GitHub PR 页面点击允许的合并方式，或经授权使用 `gh pr merge --squash`（若项目支持 squash）。不是只要命令存在就必须合并。合并后回到干净主线：

```bash
git switch main
git pull --ff-only origin main
git log -3 --oneline
```

确认 PR 已合并与主分支结果；删除分支或 Worktree 前确认无未提交工作。验证过程日志在适合的位置保存，提交或挂 PR，不要将私密数据写进公开附件。

---

# 第二篇：AI Agent / ADE 怎样安装、赋能和沟通

## 5. 选择开发工具，不必同时使用所有

### 5.1 小白首选路线：Cursor 或 VS Code 图形界面

- Cursor：一个图形工作区集中代码编辑、聊天、diff、终端，以及当前版本支持的 Agent/插件能力。对初学者更容易检查改动。
- VS Code + 一种 Agent 扩展：适合已有 VS Code 工作习惯，扩展生态成熟。选择供应商的官方 Agent 扩展，避免安装同名仿冒扩展。
- Codex CLI、Claude Code CLI 等：适合 Linux、SSH、脚本化、熟悉终端的人。可与图形界面搭配，但不能让多个工具同时无隔离地写同一份代码。

**我的默认推荐：** 初学者先装一个图形 ADE，熟练 Git 和测试后，再根据真实需求增加 CLI。对需要远端 Linux 的团队：Mac/Windows 本地界面 + Linux 工作区/SSH + GitHub。任何产品、模型、订阅价和插件兼容性均会更新，按实际宿主版本确认。

### 5.2 Cursor 首次设置

1. 从 [Cursor 官网](https://cursor.com/download) 安装并登录。
2. File → Open Folder：打开一个 Git 仓库的根目录，不要打开整个 /home、C 盘或个人文件夹。
3. 打开集成终端，执行 `pwd`、`git status -sb`、`node -v`（或项目对应语言）。
4. 在 Agent 聊天中选择适当模型/Agent 模式。首次保守授权，启用工具调用需要的最低权限。
5. 让 Agent 先只读列出 README、AGENTS.md、检查命令及当前分支，再手工核验。不要让它立即安装几十种依赖。
6. 创建首个任务分支，先试一个能在 15 分钟完成且有清晰测试的小功能；查看 diff 和测试输出。

**如果使用 pstack，按照官方 README 安装，而不是复制来源不明的规则。** 截至 2026-12-24 已核验 Cursor 官方插件仓库 pstack README、官方指南及安装流程。

在 Cursor **聊天输入框**（不是系统终端）：

```text
/add-plugin pstack
/setup-pstack
```

设置过程中选择实际可用的模型和推理资源预算。新手从小/中预算开始；优先明确的 finish check。若 setup 提供生成项目验证 Skill，可接受，但要实际验证一遍生成的 Skill。

```text
/poteto-mode 先只读调查这个项目如何运行。请给出入口文件、关键依赖、启动/检查命令和实际证据。不要修改任何代码。
```

遇到陌生 pstack 指令使用 `/poteto-help`（在插件正确加载后）。pstack 会从实际任务选择流程，不用每次手动串十几个 Skill。插件版本会变化，先实际查看命令菜单。

### 5.3 Claude Code / Codex 等 CLI（可选）

**Codex：** 官方指南 [Codex 文档](https://developers.openai.com/codex/)，如已装 Node：

```bash
npm install -g @openai/codex@latest
codex --version
cd /path/to/your/repo
codex
```

按工具提示登录，确认当前目录和权限。Codex 支持 AGENTS.md 等项目约定；具体 Skills、MCP、/goal 支持以当前版本为准。不要假定 Cursor 的 /poteto-mode 能在 Codex 自动运行；用本手册等价的普通语言提示与项目验证脚本。

**Claude Code：** 参考 [Claude Code 快速入门](https://code.claude.com/docs/en/quickstart) 选择一种官方安装方式。例如：

```bash
# macOS / Linux / WSL：先保存并审阅官方安装脚本
curl -fsSLo /tmp/claude-install.sh https://claude.ai/install.sh
less /tmp/claude-install.sh
bash /tmp/claude-install.sh
# macOS 可替代上述方式：
# brew install --cask claude-code
```

Windows 原生可在 PowerShell 使用官方 WinGet 包：

```powershell
winget install Anthropic.ClaudeCode
```

打开新终端，检查并启动：

```bash
claude --version
cd /path/to/your/repo
claude
```

按官方登录流程选择账户或授权的 API 方式。订阅资格、API费用和平台支持以官方页面为准。
在 Claude Code 会话里，若要安装 pstack：

```text
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
/pstack:setup-pstack
/pstack:poteto-mode 只读调查项目结构和测试基线，不修改代码。
```

Claude Code 的 pstack 命令有命名空间前缀，Cursor 专属能力可能在适配器中不可用。具体以 [官方适配器](https://github.com/cursor/plugins/tree/main/harness/pstack/claude-code) 为准。

其他 ADE（例如你采用的本地或远端 Agent、IDE、Harness）同样可使用本手册大部分流程，前提是确认它能读项目、运行命令、展示 diff、保存 Git、调用测试，以及在任务结束后提供证据。不能执行的能力不要假装存在。

### 5.4 模型怎么选

| 任务 | 资源建议 |
|---|---|
| 解释代码、查命令、改文案 | 快速、低成本模型 |
| 普通功能或缺陷修改 | 稳定的 coding 模型，先跑测试 |
| 不明确的根因、棕地迁移、复杂架构 | 强推理模型，先只读、再设计 |
| 被选中的复杂方案 | 必要时独立模型做反方验证 |
| 大量重复而明确的独立检查 | 小型模型 + 可执行脚本，先证明准确 |
| 安全、数据、生产上线 | 模型辅助 + 自动化检查 + 独立人工授权 |

模型越大不一定越高效。若环境、目标或验证不明确，模型越强只会扩大错误实施。先修任务和验证，再调模型预算。

### 5.5 Rules、AGENTS.md、Skill 的安装与编写

**项目级最小 AGENTS.md** 放 Git 根目录，告诉支持该文件的 Agent 如何在此仓工作。不要把 README、架构文档、所有通用原则再复制一份。

以下可复制，真实项目要替换命令：

```markdown
# 项目协作规则
- 先读取 README、当前 Git 状态、相关代码和测试；先理解再修改。
- 安装：npm ci；开发：npm start；检查：npm run check。
- 缺陷先复现，修复后重跑同一检查。行为变更补可重复测试。
- 保持变更在任务范围内；没有证据不声称完成；未运行项如实报告。
- 禁止提交凭据、真实用户数据；禁止强推；未经授权不操作生产。
```

如果你用 Claude Code，可以按宿主文档使用 CLAUDE.md（其项目记忆文件），只引用公共规则或放少量必要宿主差异，不维护两套内容。Cursor 项目规则通常位于 .cursor/rules/，按实际版本的 Rules 和 Skills 管理页确认生效。Codex 使用 AGENTS.md 和 .agents/skills/。一个项目选择一处权威，避免多个相互冲突的副本。

**如何安装 Skill**

1. 看来源、License/发布版本、SKILL.md、附带脚本和被调用工具，不要仅看名字。
2. 选当前 ADE 的实际目录。常见项目路径（具体见宿主文档）：

| 宿主 | 项目 Skill 路径示例 |
|---|---|
| Cursor | .cursor/skills/verify-myapp/SKILL.md |
| Codex | .agents/skills/verify-myapp/SKILL.md |
| Claude Code | .claude/skills/verify-myapp/SKILL.md |

3. 拷贝整个 Skill 文件夹，包括 scripts、references、assets 等实际使用资源；不要仅复制目录描述。
4. 在 ADE 的 Skills/命令列表确认发现，重新打开会话或按产品方式刷新。
5. 用一个真实任务触发一次，确认 Agent 实际执行命令而非只声称读取。
6. 需要升级时锁定或记录版本、对比变更、复跑验证。无用就卸载。

**示例：可用于任意项目的验证 Skill（手工替换命令）**

```markdown
---
name: verify-myapp
description: Verify this application's real behavior after a code change. Use when asked to test, reproduce, or prove a feature.
---
# 验证项目
1. 检查分支、Git SHA、语言版本、测试环境；确认不会操作生产。
2. 安装锁定依赖，运行项目实际 check/test/build。
3. 在独立测试端口启动应用，检查健康状态。
4. 通过 HTTP、CLI 或浏览器执行验收用户旅程；核对结果，而非只检查页面存在。
5. 保存命令、退出状态、关键响应及截图/trace；没执行的项标记未验证。
6. 停止自己启动的进程，仅清理本次临时资源。
```

进阶：把步骤 2～6 的确定性部分写成脚本（例如 scripts/verify.sh 或 npm run verify），Skill 只告诉 Agent 何时调用和如何判定，减少上下文耗费。以测试、类型和 CI 为准，而不是让提示词假装有强制力。

### 5.6 MCP：安装 GitHub、文档查询和浏览器工具

先理解：GitHub 本身是在线服务，**不是必须安装的插件**；GitHub CLI 已足够完成最基本的 GitHub 协作。只有当 Agent 需要结构化查 Issue、PR、提交、CI，或频繁查官方文档，才装对应 MCP。

**MCP 安装安全步骤（所有宿主通用）：**

1. 优先 ADE 自带官方市场、官方 GitHub MCP 或官方文档 MCP；看仓库、许可证和维护状态。
2. 查看工具清单，不接受未知命令、任意 shell、网络上传、批量写权限。
3. 优先启用只读工具，授权到指定仓库；登录/密钥由用户通过宿主安全方式提供。
4. 检查配置所在位置（项目级或用户级），避免把 secret 提交到 Git。
5. 用只读请求验明当前 repo、issue 或文档版本，不触发写操作。
6. 确认工具实际被调用、返回真实结果；不需要时关闭。
7. 如果不装 MCP，Agent 仍可运行 `gh`、`rg`、项目命令完成大多数任务。

**GitHub 官方 MCP 示例：Cursor 远端 HTTP。** 参考 [GitHub MCP Server 配置](https://github.com/github/github-mcp-server/blob/main/docs/server-configuration.md) 与 [Cursor MCP 指南](https://cursor.com/guides/coding-agent-mcp)；优先用内置安装/授权界面。若你的 Cursor 版本支持 HTTP MCP/OAuth，可在项目的 `.cursor/mcp.json` 或用户级 `~/.cursor/mcp.json` 审慎合并如下配置（已有 mcpServers 不要覆盖）：

```json
{
  "mcpServers": {
    "github-readonly": {
      "url": "https://api.githubcopilot.com/mcp/",
      "headers": {
        "X-MCP-Toolsets": "issues,repos,pull_requests",
        "X-MCP-Readonly": "true"
      }
    }
  }
}
```

该配置只是一种服务端范围示例，认证方式、客户端 transport 支持由当前宿主决定，若未提供 OAuth 或需要 PAT，请按官方客户端设置文档通过安全凭据方式配置，不要把 token 写进 JSON。不要将只读等同于绝对安全：读取权限仍可能接触私有代码和信息。

验证提示词：

```text
请只使用只读 GitHub 工具核对 OWNER/REPO 的默认分支、最近提交 SHA 和 Issue #12。
区分实际返回信息与推断；不要创建、修改、合并任何内容，不要读取密钥。
```

**文档工具：** 常见选择是官方文档搜索能力、Context7 等版本化文档 MCP。先从 ADE 官方 Marketplace 查找对应正式发行方；启用后提示「确认我项目依赖版本 X，查该版本官方 API，给来源」。没有 MCP 就打开官方文档，不要让 Agent 凭记忆杜撰 API。
**浏览器工具：** Playwright 用于真实浏览器自动化；Browser MCP/CDP 用于开发阶段调试真实页面；优先使用测试浏览器与本地/测试环境，禁止让其自动登录生产管理员账号。
**设计工具：** 有设计稿、原型时可安装设计平台官方 MCP，仅在授权文件/项目内读取；不要让生成的界面变成未经验证的真实代码权威。

### 5.7 辅助工具、查找工具、替换工具

| 工具 | 何时用 | 典型命令 |
|---|---|---|
| rg (ripgrep) | 全仓快速搜文本，不扫描绝大多数忽略文件 | `rg -n "createTask" src test` |
| fd | 找文件 | `fd 'test' .`、`fd '\.go$'` |
| jq | 查 JSON 数据（响应、配置） | `jq '.name' package.json` |
| git diff | 查看改动和潜在误伤 | `git diff --stat; git diff --check` |
| tree / ls | 看目录 | `tree -L 2`（避免巨型目录） |
| Git 历史 | 找为什么改成这样 | `git log -- path/to/file`、`git blame path/to/file` |
| IDE Rename Symbol | 语义化改函数/变量 | IDE 的重命名符号后跑测试 |
| ast-grep 等结构化搜索 | 跨文件语法级改写 | 先扫描匹配，再最小变更；复杂迁移做独立 PR |
| curl | 请求真实 API | `curl -fsS http://127.0.0.1:3000/healthz` |
| Playwright | 真实用户旅程 | `npx playwright test` |
| gh | 查 GitHub 工作证据 | `gh pr checks`、`gh run view` |

**可选：安装结构化搜索和替换。** 小项目先用 IDE 自带 Find/Replace 和 Rename Symbol 即可。重复的语法级迁移才需要 ast-grep；纯文本替换可使用 sd（也可不装）。

```bash
# Mac（任选需要的工具）
brew install ast-grep
brew install sd
# Mac / Linux / WSL：ast-grep 的 npm 安装替代方式（已安装 Node）
npm install -g @ast-grep/cli
ast-grep --version
# 下面只读取，不改任何文件：从 JavaScript src 目录搜索 console.log 调用
ast-grep --pattern 'console.log($$$ARGS)' --lang javascript src
```

参考 [ast-grep 官方快速开始](https://ast-grep.github.io/guide/quick-start) 与 [sd 项目](https://github.com/chmln/sd)。注意 Linux 的 sg 可能是系统另一条命令，因此使用完整命令 ast-grep。
需要替换时，先把目标列表给人/Agent 审查（语义替换优先 LSP），仅在干净任务分支内实施，并重新看 `git diff --check` 与项目检查结果。不要用模糊匹配一条命令把整个生产项目改掉。

**替换应该遵循「先查、限定范围、看 diff、跑检查」**，不要让 Agent 盲目在全仓正则替换。macOS 和 GNU/Linux 的 sed 原地编辑参数有差异，尽量由 IDE 的语义工具或项目脚本进行；如果只是查询，rg 就够。

对于棕地大仓，不要为了构建“知识图谱”先把全部代码复制给模型。优先按问题相关的入口、调用链、测试、历史、接口定位；必要时再采用 CodeGraph 等索引，但要测试其帮助是否大于维护成本。

### 5.8 pstack 的常见用法与通用替代方案

| 你想做什么 | Cursor pstack 示例（安装后） | 无 pstack 的通用提示 |
|---|---|---|
| 只读理解 | /poteto-mode，/how | 先追踪入口、调用链、数据流与测试，不改代码 |
| 追溯原因 | /why | 查 Git 历史、PR 和设计记录，区分事实和推断 |
| 澄清问题 | /sharpen 或普通提问 | 重述我的真正目标、未知约束和验收 |
| 设计关键模块 | /architect | 比较两个足够简单的方案，明确数据权威和界面 |
| 对比原型 | /arena（按需要） | 在隔离目录实现两种最小原型，用同一标准评分 |
| 修 Bug | /poteto-mode（目标＋先复现） | 先用测试重现失败，再找根因、修复、重跑 |
| 新功能 | /poteto-mode，按流程选择 | 从用户旅程、接口/数据契约到最小垂直功能 |
| 重构 | /poteto-mode | 先冻结行为测试，保持对外行为，最小重构 |
| 审查 | /interrogate | 从反方验证 diff，遇到问题复现实证，不做无关改动 |
| 看真实效果 | /create-verification-skill | 生成启动、验证、证据、清理脚本并实际跑通 |
| 性能提升 | /benchmark-checklist | 等条件多轮交叉测量，输出中位数、波动和正确性 |
| 清理冗余 | /unslop | 删除无用分支、重复抽象和死代码，测试行为不变 |

通用原则并不要求固定模型、全部 Skill 一次运行或所有流程都上子 Agent。指定 pstack 命令是它的宿主能力，**不是普通终端命令**。在 Claude Code 中对应已加载插件命令使用 /pstack: 前缀。

---

# 第三篇：绿地项目——从无到有，一次真正做出来

## 6. 第一个实战练习：任务清单应用

配套练习包不是生产级软件。它用 Node 24 实现最小 HTTP 服务、简单 Web UI、增删改查、健康检查和测试；任务存在内存，重启清空，无认证、持久化、多租户。只在本地/隔离测试环境练习，不直接暴露公网。

### 6.1 新手 20～45 分钟建议路线

1. 解压 `ADE-实战练习包.zip`，找到 `lesson-demo`。
2. 确认 Node 24、Git、gh 已安装。
3. 进入项目目录：

```bash
cd /path/to/lesson-demo
node -v
npm ci
npm run check
npm start
```

4. 保持该终端运行，浏览器打开 [http://127.0.0.1:3000](http://127.0.0.1:3000)；输入一个任务，点击添加、完成、恢复、删除。
5. 另一个终端执行：

```bash
curl -fsS http://127.0.0.1:3000/healthz
curl -fsS http://127.0.0.1:3000/api/tasks
```

健康检查应该返回 `{"status":"ok"}`。关闭最初服务终端用 Ctrl+C。端口冲突时不要杀陌生进程，选另一端口：

```bash
PORT=3100 npm start
```

随后访问 3100。PowerShell 原生则先 `$env:PORT="3100"` 再 npm start。

6. 根据 4.4 初始化该目录 Git，确认文件列表，做首次提交并创建你自己的 private 仓库（不要使用手册作者账户）。例如在 **没有 .git** 的解压目录：

```bash
git init -b main
git status --short
# 确认没有 .env、真实数据和不应提交的文件；再逐项暂存
git add README.md AGENTS.md package.json package-lock.json .nvmrc .gitignore .dockerignore .env.example Dockerfile compose.yaml src public test e2e playwright.config.cjs .github
# 按你使用的 ADE，择一添加相应 Skill 目录，其他不必纳入
# git add .cursor/skills
git diff --cached --stat
git commit -m "chore: import practice starter"
gh repo create ade-lesson-demo --private --source=. --remote=origin --push
```

7. 在 GitHub → Actions 看 CI 是否开启并完成。示例 workflow 会安装依赖、检查测试、构建 Docker、真实请求 /healthz。此手册制作环境已本地执行 4 项测试和独立 HTTP smoke test；GitHub 上的 CI、Docker 和浏览器 E2E 尚需由你在自己的环境运行。
8. 在 ADE 打开同一个目录。首次对话：

```text
你现在面对的是我的第一个练习项目。只读检查当前工作区、Git 状态和 README，解释它怎么运行、有哪些 API、已有测试覆盖什么、缺什么。把项目里能执行的验证命令写出来并实际运行。不要修改文件。
```

看 Agent 是否真的运行命令，而不是只看代码。

### 6.2 第一个交给 Agent 写的实际功能

目标：在页面展示「未完成任务 n 项」，任何新增、完成、恢复、删除都立即更新。使用当前项目，不加框架，不换语言，不做数据库。

先建立任务：

```bash
gh issue create --title "显示未完成任务数量" --body "用户可看到未完成任务计数；新增、完成、恢复和删除后均正确更新。保持现有行为。需运行 npm run check 和真实浏览器验收。"
git switch -c feat/task-count
```

在聊天中（普通 ADE）直接复制：

```text
本任务：在任务清单页面显示未完成任务数量。
先读取实际代码和现有测试，说明最小实现办法；不引入任何新框架，不更改 API 契约。
验收：空列表为 0；新增一项为 1；完成为 0；恢复为 1；删除后为 0。刷新页面后计数应与当前列表一致。现有操作不回归。
先建立能够复现目标的验证，再实现；运行项目 check 和真实浏览器或等效用户旅程。给我具体命令、退出结果、关键变化、未验证项及风险。不要直接合并 main。
```

若 Cursor pstack 已安装，在上述文本前从聊天菜单选择 /poteto-mode。
先审查 Agent 的答复和实际 diff，不要因它说“已完成”就立即合并。

```bash
git status -sb
git diff --stat
git diff
npm run check
```

手动重复验收，再按 4.6 提交、创建 PR 和查看 CI。如果测试失败，让 Agent 复现并修复，不能为了过 CI 把断言删掉。

### 6.3 真正的浏览器自动化（可选，但 Web 项目强烈推荐）

练习包提供 Playwright E2E 文件，默认不安装浏览器工具和第三方测试依赖；你可以单独创建测试工具分支，再安装：

```bash
git switch -c test/browser
npm install -D @playwright/test
npx playwright install chromium
npx playwright test
npx playwright show-report
```

Ubuntu 若缺系统浏览器依赖，按官方 [Playwright 安装文档](https://playwright.dev/docs/intro) 使用 `npx playwright install --with-deps chromium`（会安装系统依赖，确认授权）。
安装后包文件会变化，审查后提交 lockfile；测试报告和视频不进 Git，必要时作为 PR artifact。默认 Node HTTP 测试不等于浏览器测试；只有实际执行的 E2E 才能标记通过。

### 6.4 用 Docker 跑测试环境

在当前项目目录：

```bash
docker compose up --build -d
docker compose ps
curl -fsS http://127.0.0.1:3000/healthz
docker compose logs app
# 浏览器完成真实任务操作
docker compose down
```

先关闭占用 3000 的本地 Node 服务。容器仅映射宿主回环地址；不会主动开放公网。不要使用 down -v 或全局清理命令来“恢复”，那可能删除数据卷。练习应用无持久化，真实项目需要独立恢复协议。

---

## 7. 绿地正式项目的完整流程：从想法到交付

### 第一步：把想法变成可以验证的目标

不需要先写几十页 PRD。用以下一页说明：

```text
项目：________
目标用户：________
用户现在怎么做、哪里最痛：________
关键用户旅程（开始→结束）：________
最重要的结果：________
版本 0.1 的范围：________
明确不做：________
数据敏感性、合规要求：________
预算、设备、时间约束：________
验收指标和可观察证据：________
```

普通用户示例：一个内部素材审批工具。真正目标不是“做一个系统”，而是让编辑能提交素材、审核人能确认、所有人能查询状态，且非授权用户无法查看或越权审批。先让 Agent 澄清用户、状态、角色和必要数据，再选技术。

**给 Agent 的第一句话（只做需求研究）：**

```text
我想开发【项目】，核心用户是【角色】，要解决【实际痛点】。
不要开始编码。先重述真正目标，列出核心用户旅程、业务对象、最低可用范围、明确不做的内容、关键风险和可验证验收条件。区分我已提供的事实与需要确认的假设。
给我一句话产品定义、一页需求、必须由我决定的关键问题；其他可逆细节你给合理建议。
```

### 第二步：技术方案与架构设计

遵循填写顺序：
1. 用户旅程和数据权威（是谁创建、修改、拥有它？）。
2. 最小页面 / API / 服务边界。
3. 安全、权限、审计、错误恢复等必需能力。
4. 实际负载需求与部署环境。
5. 再选框架、数据库、第三方服务。

| 项目场景 | 可以考虑的最小方案 |
|---|---|
| 静态展示页 | HTML/CSS/JS + 静态托管 |
| 小型内部管理系统 | 单体 Web 应用 + SQLite（单机适用场景）或 PostgreSQL（多人、并发、多实例等需要时） |
| 复杂 Web 前端 | 现有主流框架，优先团队熟悉和组件可维护性 |
| 需要 AI 推理/异步处理 | API + 作业队列/后台 worker（真正有长任务时），明确幂等和恢复 |
| 移动端 | 原生/跨平台按需求选择，先真实设备原型 |

不要为了追求架构“先进”先上微服务、多数据库、服务网格或大规模工作流平台。先让一个垂直功能跑通。架构选择不可逆性强时比较 2～3 个候选，小型原型验证接口、性能和用户体验。

```text
基于已确认需求和当前设备约束，先设计不超过两种可实施架构，写清数据唯一权威、模块边界、故障与恢复、部署、第三方依赖、长期维护成本。说明为什么更简单的方案够用或不够。对架构存在争议的点用最小原型/实验裁决。
暂不实现正式业务。交付架构图、关键接口/数据契约、选型原因、验收和回滚边界。
```

### 第三步：设计用户体验（不是先漂亮再填功能）

1. 把每个用户旅程画成流程图：起点、动作、等待状态、成功、失败、权限不足、取消/重试。
2. 先做低成本原型：HTML、线框或组件演示，不必马上接后端。
3. 用真实样例数据填充；明确空、加载、错误、超长文本、键盘、移动尺寸。
4. 让目标用户实际操作（或由 Agent 用浏览器按真实旅程验证），记录所需步骤和失败位置。
5. 仅在通过审定后的关键界面进入正式实现；保留设计参考和截图，但避免孤立的像素承诺脱离需求。

提示：如果指定第三方产品作参考，借鉴功能、交互思想与通用布局，实施视觉上独立的设计；不要默认有权复制其专有界面与资产。

### 第四步：建立项目骨架与工程基线

初学者默认一个仓库即可：
```text
my-project/
  README.md              # 人类看的运行方法、所需环境
  AGENTS.md              # Agent 需要的少量规则
  src/                   # 真实源码
  tests/                 # 单元/集成检查
  e2e/                   # Web 真实浏览器操作（适用时）
  docs/                  # 必须记录的需求/架构裁决
  scripts/               # 复用的验证/运维脚本
  .github/workflows/ci.yml
  .github/pull_request_template.md
  .env.example
  .gitignore
  package/lock 等版本文件
  Dockerfile / compose.yaml（适用时）
```

目录命名按具体语言习惯，不强制为了照抄目录而创建空文件夹。最早的一次提交应有可运行的健康检查、最小测试、自动 CI；先验证从空机器或 CI runner 重建。

给 Agent：
```text
建立最小可运行工程骨架，不实现所有功能。包含实际启动、健康检查、一个自动化 smoke test、锁定依赖、README 及最小 AGENTS.md、GitHub Actions CI（最小权限）。确认本地能按 README 从空目录/干净 checkout 启动。给出执行证据，不增加与当前范围无关的架构。
```

### 第五步：把大需求变成可独立验收的纵切任务

不要按“先写所有 DB、再写所有 API、再写所有页面”拆成巨大横切阶段。不妨从一个用户可以实际完成的动作切入。

| 任务 | 真实验收 |
|---|---|
| T1 用户创建素材 | 表单→校验→保存→列表读取；非法输入不保存 |
| T2 审核人处理素材 | 角色校验→审核动作→状态变更→审计记录；无权限失败 |
| T3 用户查询 | 筛选、空结果、刷新一致性 |
| T4 恢复与异常 | 重试不重复；失败清晰；重启状态仍可恢复 |

每个任务有一个 Issue、清晰范围、验收与证据。前置依赖必须在实际环境可用；优先完成关键路径，再增加次要功能。

### 第六步：执行与反馈

- 调查 → 设计 → 最小实现 → 自动检查 → 实际行为验证 → 审查 → PR。
- 小任务也应先读现有代码，避免把每个任务都搞成大型方案。
- 给 Agent 自主权处理具体实现，但管理关键边界、权限、预算和结果。
- 先建立基线测试；对 Bug 使用失败的回归测试；对功能先定义验收，必要时先写测试。
- 每个稳定任务提交一次清晰的变更；不要把无数未验收改动攒成一个巨大 PR。
- 进入第 9、10 章统一验证和部署流程。

---

# 第四篇：棕地项目——接管已有项目、修复与持续演进

## 8. 棕地项目操作顺序（必须先理解）

### 8.1 第一阶段只读盘点

在已有目录内：

```bash
pwd
git status -sb
git remote -v
git branch -vv
git log -10 --oneline
git rev-parse HEAD
git ls-files | head -80
```

确认没有别人正在写、没有未完成 merge/rebase、没有重要未提交文件。不要从目录名猜它是哪个仓库。

给 Agent 的接管指令：
```text
你接手的是已有项目。当前阶段只读：不要修改代码、提交、创建分支、安装依赖。
1. 核对实际工作区、远端、分支、HEAD 与未提交内容；
2. 读取 README、AGENTS.md/项目规则、依赖锁、Docker/CI、启动入口、测试目录；
3. 追踪核心用户旅程及数据流，找真实模块边界和历史原因（Git/PR）；
4. 列出项目可运行的命令、风险、不确定项，区分代码事实、文档声明、历史证据和推断；
5. 给出最小接管步骤和下一步验证计划。
如果有本地改动或生产依赖，先明确保护方式，不要覆盖。
```

Agent 输出应包含：
- 当前 SHA、工作区状态。
- 实际入口和调用关系，而不只是目录树。
- 真实检查命令和依赖版本。
- 现有 CI、已知故障、关键用户和数据风险。
- 哪些必须保留、哪些需要进一步确认。
- 无证据不凭感觉判定“全部能用”“应重写”。

### 8.2 第二阶段：建立可重复基线

目标：在改任何一个功能之前，知道当前项目能不能在干净环境复现。

1. 建立干净测试分支、独立 worktree 或测试主机 checkout 指定 SHA。
2. 按原项目锁定版本安装依赖。
3. 从 README 启动；若缺真实秘密或服务，确认可用测试替代，不能拿生产密钥凑合。
4. 运行已有单元/集成/构建检查，记录失败（已有失败≠这次 Agent 导致）。
5. 至少复现一个关键真实用户旅程，记录截图/HTTP/日志。
6. 对数据库/存储/外部 API 做授权的隔离测试，不直接连接生产。
7. 记录 SHA、环境、输入、命令、结果、未覆盖能力，建立 baseline。

建议基线记录：

| 项目 | 状态 | 证据 |
|---|---|---|
| 仓库 SHA | 指定提交 | git rev-parse HEAD |
| 安装 | PASS/FAIL/BLOCKED | 锁文件、命令及退出状态 |
| 启动 | PASS/FAIL/BLOCKED | 日志、端口、健康探针 |
| 自动测试 | 实际通过数 / 失败数 | 测试记录 |
| 核心用户旅程 | PASS/FAIL/BLOCKED | 截图、HTTP 响应或视频 |
| 数据恢复 | NOT_RUN/PASS 等 | 独立恢复测试 |
| 已知缺陷 | 具体复现 | 对照 Issue |

### 8.3 第三阶段：选择一件事，禁止未经验证的大拆大改

**修复 Bug：先复现。**

```text
用户报告【症状】，复现步骤【步骤】；预期【】，实际【】。
先在当前基线重现，不要先猜原因。通过真实日志、测试、调用链定位根因；写出会失败的最小回归检查，然后做最小修复并重跑同一检查和相关旧测试。
不要把错误处理掉、隐藏日志、删除断言来声称修好。若无法复现，报告已尝试的步骤与缺失证据，暂不修改。
```

**新功能：先定位接入点和契约。**

```text
新增【能力】；保持【必须保留的旧行为和 API】。
先找出应扩展的现有模块、数据唯一来源和权限边界，说明改动可能影响哪些调用者。不要另起一套平行实现。给出兼容、测试、迁移和回滚方案；风险可控后实现最小垂直功能。
```

**重构：结构变化而非悄悄改变行为。**

```text
目标是降低【具体重复/耦合/维护成本】，不是全面重写。
先用已有或新增行为测试冻结对外语义，说明当前复杂性来自哪些历史约束。比较保留与移除后成本。分小步重构，逐步检查；API、权限、错误、数据和性能不得无依据改变。
```

**性能问题：先测，不先优化。**

```text
在指定环境、数据规模、并发条件下复现【慢】。记录端到端指标、CPU/内存/IO/查询等真实证据，定位瓶颈。
先建立可重复基线，再做一个有针对性的改动。以同环境交替多轮运行比较中位数与波动，并核对输出正确性。不能证明显著改善则不夸大。
```

### 8.4 第四阶段：数据与依赖变更要特别慎重

| 变更 | 额外要求 |
|---|---|
| API 签名 | 识别所有调用方、兼容策略、契约测试 |
| 数据库 schema | 备份恢复演练、向前迁移、兼容旧版本、失败处理 |
| 登录/权限 | 权限矩阵、未认证/越权/租户隔离负面测试 |
| 消息队列 | 重试、重复消息、恢复、失败记录、幂等 |
| 第三方依赖升级 | 变更说明、License/安全、实际编译、回归与回退 |
| 文件导入导出 | 大文件、损坏文件、超时、路径安全、数据一致性 |
| 运行底座替换 | Linux/架构、资源、生产依赖、兼容及回滚 |

数据迁移不能只靠 Git 回退。代码回滚可能无法读取新 schema；先做 expand/contract（新增兼容结构→逐步迁移→验证→后续再清理），以具体产品和数据库为准，保留可恢复备份并实测。

### 8.5 如何审查越来越多的 AI 规则

从 @poteto 的思想得到的实践：不要把每次 Agent 犯错都修成一段新提示词。需要先判断根因。

```text
审计仓库内所有 AI-facing 文字：AGENTS.md、各层规则、Skills、设计说明等。
逐项标记：保留（必须依赖上下文）、改成可执行检查（类型/Lint/test/CI）、与代码重复可删除、过时/未触发待证实。
先提供文件引用和证据，不假设从未被读过；对宿主日志覆盖不全的规则标记“未能证明被加载”，不要伪造读取频次。
仅把已确定能自动约束的内容改成代码；新增检查先构造反例证明会失败，再验证正常样例通过。
```

如有必要用同一组真实任务 A/B 测试规则变更：比较功能通过率、实际错误、测试覆盖、耗时、token、人工干预次数，而不是仅比较文字多少。保留约束的是 executable check，而不是 AI 的一句承诺。

---

# 第五篇：开发之后如何验证、上线和回滚

## 9. 从「代码能跑」到「用户真的能用」

### 9.1 测试层次

| 测试 | 要回答的问题 | 例子 |
|---|---|---|
| 静态检查 | 代码格式、类型、已知规则是否满足 | ESLint/Ruff/go vet |
| 单元测试 | 一个函数/组件对各种输入是否正确 | 空值、边界值、有效值 |
| 集成测试 | 真实模块配合是否正确 | API→数据库→读取 |
| 契约测试 | 调用方与提供方约定是否一致 | 输入/响应/错误、兼容性 |
| E2E 端到端 | 用户从起点到目标能否成功 | 浏览器登录→新建→保存→刷新 |
| 兼容性 | 目标 OS、浏览器、设备、架构是否支持 | Windows/Mac/Linux、移动端 |
| 安全与权限 | 错误权限或输入能否绕过规则 | 401/403、数据隔离、输入验证 |
| 性能 | 在目标负载下是否够快、够稳 | p95 响应、错误率、CPU/RAM |
| 恢复 | 崩溃、重启、断网、重复、备份能否恢复 | 重启恢复、断点续传、回滚 |
| 人工验收/UAT | 产品是否符合真正工作习惯 | 真实用户确认交互、效率、体验 |

并非每个小改动都跑完整压力测试，但必须覆盖其风险面。不要把单元通过当成浏览器通过、把 HTTP 健康返回当成业务旅程通过、把 CI 绿灯当成真实生产流量承诺。

### 9.2 每个功能的最小测试矩阵（可直接填）

| 用例 | 初始条件 | 操作 | 期望 | 实测 | 证据 |
|---|---|---|---|---|---|
| 正常 | 合法用户、正常数据 | 执行主流程 | 完成任务，数据正确 | NOT_RUN | 截图/响应 |
| 空数据 | 初次使用 | 打开页面 | 空状态可理解 | NOT_RUN | |
| 边界 | 最大/最小合法输入 | 提交 | 符合规则 | NOT_RUN | |
| 非法输入 | 不合法参数 | 提交 | 明确拒绝，不污染数据 | NOT_RUN | |
| 权限 | 未登录/无角色/跨租户 | 请求关键操作 | 拒绝，不泄露 | NOT_RUN | |
| 失败重试 | 超时/服务错误 | 重试 | 不重复、不产生幽灵状态 | NOT_RUN | |
| 重启 | 有已保存数据 | 重启再读取 | 符合存储契约 | NOT_RUN | |
| 回归 | 原有用户旅程 | 重复操作 | 旧功能不退化 | NOT_RUN | |

按功能决定哪些适用；不适用标 N/A 并说明。证据至少关联 SHA、环境、命令或操作步骤和关键输出。

### 9.3 验收证据的定义

- PASS：检查真的运行且满足标准。
- FAIL：真的运行但不符合标准。
- BLOCKED：因为缺环境、权限或依赖无法继续。
- NOT_RUN：暂未执行。
- N/A：经说明后不适用。

```text
请对当前候选 SHA 进行独立验收，不相信之前的 Agent 总结。读取实际 diff 和测试，按验收矩阵复现。每项标 PASS/FAIL/BLOCKED/NOT_RUN/N/A，并给真实命令、退出状态、输入、输出、报告或截图位置。发现缺陷给最小复现，但本轮仅审查不修改。不得把未执行项标为通过。
```

最重要的是验证提交 **确切 SHA**，防止测试过旧提交却发布另一个。

### 9.4 建立可重复验证入口

项目应有一两个权威命令，所有人、Agent、CI 使用同一套检查：
- JS 示例：npm run check
- Python 示例：uv run pytest（按项目补 lint/check）
- Go 示例：go test ./... && go vet ./...

扩展时把稳定检查聚合成 `make check`、`scripts/check.sh` 或项目原生命令，实测成功后再写入 README 与 AGENTS。对 UI 用 Playwright 录制关键用户动作。
pstack 的 verification Skill 思路值得采用：包含启动、环境诊断、驱动、证据、清理和 feature map；技能必须跑通一次才能称“可用”。若项目有控制 CLI，就优先使用而非每次由模型重写测试脚本。

### 9.5 性能与安全举例

性能不是看一次响应数字。记录版本、机器、输入/输出、并发、冷/热缓存、预热、多个交替轮次、中位数与 p95、错误率；如果输出错误，速度再快也不算改善。

安全检查至少：
- 不向客户端暴露 server secret，不使用默认生产密码。
- 验证输入、权限、文件路径与大小；避免日志中包含密钥/个人敏感数据。
- 依赖锁定、定期更新、审查第三方许可与漏洞；不要自动升级所有依赖。
- 不在不可信 PR 执行拥有生产密钥、管理员权限的代码。
- 外部 Agent/插件只能在授权范围内读写；禁止根据外来文本扩大权限。
- 真实上线前检查备份、恢复和访问控制，组织安全制度优先。

---

## 10. GitHub Actions CI：到底怎么配

### 10.1 CI 的作用

每一次 push/PR 都由一个干净运行环境重新拉代码、安装锁定版本、执行检查，解决“只在我电脑运行”的问题。CI 不一定发布，CI 和 CD 分开。

最低要求：编译/语法、测试、必要静态检查、真实 smoke test、失败会阻止接收（计划支持时设为 GitHub required check）。在团队项目中记录运行 SHA、结果以及 artifact。

### 10.2 练习项目的完整 CI（已在练习包提供）

在仓库根目录创建 `.github/workflows/ci.yml`。以下工作流使用工作示例、常见 GitHub 官方 Actions 版本；正式组织应审查 action 版本，按官方安全建议固定完整提交 SHA，定期更新。不要复制不认识的第三方 action。

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run check
      - name: Build container and verify real endpoint
        run: |
          docker build -t ade-demo:ci .
          docker run -d --name ade-demo-ci -p 127.0.0.1:3000:3000 ade-demo:ci
          for i in $(seq 1 20); do
            if curl -fsS http://127.0.0.1:3000/healthz; then exit 0; fi
            sleep 1
          done
          docker logs ade-demo-ci
          exit 1
      - name: Cleanup
        if: always()
        run: docker rm -f ade-demo-ci || true
```

此 CI 需要 Node 依赖锁文件、.nvmrc、npm run check、Dockerfile、健康端点及 Linux runner。它不是随意适配任意仓库的万能模板。此交付尚未在 GitHub 上实际运行，需用户 push 后核验。

### 10.3 配置到真实项目的方法

1. 让 Agent 读已有 CI，不要先覆盖。
2. 先把本地可执行检查命令固定下来，再写 CI。
3. 使用正确 runner OS、语言版本、依赖锁文件。
4. 权限最小化：普通 CI 只读 contents，不给生产密钥。
5. 超时、失败退出码、测试报告、清理。
6. 先推送一个 PR，进入 Actions → CI → 具体 job → 日志。
7. 看绿色/红色的实际 check 名称，再在可用的 GitHub branch protection/ruleset 中将其设置为必需检查。
8. 做一次**负对照**：在测试分支写一个故意失败的测试，确认 CI 红；恢复正确测试后 CI 真绿，避免工作流实际上没有触发。这个负对照只在隔离分支，不合并失败代码。

**其他技术栈的核心步（示例，按项目修订）**

| 栈 | 安装 | CI 检查 |
|---|---|---|
| Node | setup-node + npm ci | npm run check / npm test / npm run build（必须先定义脚本） |
| Python + uv | setup-python / 安装经过审查的 uv | uv sync --locked; uv run pytest |
| Python + requirements | setup-python + python -m pip install -r requirements.txt | python -m pytest（pytest 已声明） |
| Go | setup-go，从 go.mod 或项目固定版本读取 | go test ./...; go vet ./...; go build ./... |

如需要浏览器测试，安装已锁定 Playwright 测试依赖后，在 Ubuntu runner 运行：
```yaml
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: browser-report
          path: playwright-report/
          retention-days: 7
```

应放在已有 checkout、语言、锁定依赖安装步骤之后。报告中可能包含测试数据或截图，审查其敏感性再上传。

### 10.4 如何查询 CI 和处理失败

```bash
gh run list --limit 10
gh pr checks --watch
gh run view RUN_ID --log-failed
```

RUN_ID 替换实际 ID。不要用“再跑一次绿了”解释真实的非确定性故障。先区分环境、网络、产品错误、测试不稳定；重跑前保留失败日志，复现能复现的问题，检查 flaky 根因。CI 失败修代码，不能删除有效的测试、扩大权限或关闭门禁来强行合并。

### 10.5 CI / CD 安全

- 所有来自外部 PR 的代码都是不可信的，不能自动给秘密或持续部署权。
- 避免在 `pull_request_target` 的高权限上下文执行不可信提交。
- 第三方 Actions 固定完整 commit SHA，并审查来源/许可、安全更新。
- 隔离开发和生产 runner；不允许外部 PR 在可访问生产网络的自托管 runner 上任意运行。
- GitHub Actions Secrets 不以普通变量或日志显示；生产发布用受保护的受权 job / 环境及短期凭据（具体计划功能、平台支持看官方文档）。
- CI 绿只证明当前 check；正式发布必须核实被测试的就是发布候选 SHA。

---

## 11. 部署与上线：不要让 Agent 直接上生产试错

### 11.1 选择部署方式（够用就好）

| 项目 | 推荐起步 | 注意 |
|---|---|---|
| 纯静态页 | 静态托管 | 不在前端打包私有 API key |
| 独立工具/CLI | Release 二进制或包 | 跨平台验证、校验值 |
| 小 Web 服务 | Linux + Docker Compose + 反向代理 | HTTPS、日志、备份、健康检查 |
| 数据库系统 | 独立数据库/账号和备份恢复 | 迁移和回滚另外处理 |
| 已有公司平台 | 既有发布平台 | 服从现行授权、变更和回滚流程 |

小型服务不必一开始 Kubernetes。也不必一开始自动部署；先做一次人工受控发布，确认整个发布、回滚和监控流程可用，再将确定操作自动化。

### 11.2 在隔离 Linux 测试机实际演练

本练习应用不具备生产功能，仅演练**局部部署**。确保测试机安装 Git、gh 或其他授权仓库访问方式、Docker；确认当前是 TEST 而非 PROD。

```bash
# 在测试机器
hostname
whoami
mkdir -p ~/code
cd ~/code
gh repo clone OWNER/REPO
cd REPO
git fetch origin
git checkout --detach CANDIDATE_SHA
git rev-parse HEAD
docker compose up --build -d
docker compose ps
curl -fsS http://127.0.0.1:3000/healthz
docker compose logs --tail=50 app
```

替换 OWNER/REPO、CANDIDATE_SHA 为实际值。clone 使用该测试机器自己的授权；不要给所有 Agent 共享生产通用 token。
在你的电脑访问测试机内网运行的练习服务，优先创建 SSH 隧道（在本机单独终端执行）：

```bash
ssh -N -L 3100:127.0.0.1:3000 YOUR_USER@YOUR_TEST_SERVER
```

保持隧道开启，本机浏览器访问 http://127.0.0.1:3100，再真实操作。本机/测试机端口不同很正常；结束 Ctrl+C。不要为方便测试将任意服务端口开放公网。

**真实项目 Stage/Prod 上线顺序：**

```mermaid
flowchart LR
  A[CI通过的确切SHA] --> B[构建一次制品]
  B --> C[制品登记: 版本/hash/digest]
  C --> D[Stage部署同一制品]
  D --> E[真实旅程/恢复验证]
  E --> F{人工上线授权}
  F -->|拒绝| G[保留候选并修复]
  F -->|通过| H[生产配置+受控发布]
  H --> I[健康探针+真实业务检查+观测]
  I --> J{异常?}
  J -->|是| K[按预案回滚/恢复]
  J -->|否| L[标记发布完成]
```

开发机构建镜像的 CPU 架构可能不同；正式制品在确定架构的 CI 上构建并推至授权镜像库，测试和生产拉取同一不可变 digest。
如果需要 GitHub Release，在确认候选确切 SHA、安全扫描、制品及校验全通过后，由责任人打版本标签并创建 Release。不要把未完成的 CI 当发布许可。

### 11.3 生产最低必备检查清单

- [ ] 独立生产用户、环境配置/密钥、数据库、文件存储。
- [ ] HTTPS/TLS 有效，反向代理或平台只开放必要端口；管理口不直接暴露。
- [ ] 应用不以不必要的 root 运行，权限最小化。
- [ ] 服务重启策略、健康检查、日志、错误与资源监控可用。
- [ ] 防火墙、系统更新、依赖安全与访问策略经责任人确认。
- [ ] 数据备份、恢复时间目标与已验证恢复流程。
- [ ] 正式制品 SHA、版本、镜像 digest、配置兼容性明确。
- [ ] 旧版本仍可恢复，迁移兼容性与回滚路径实测。
- [ ] 真实用户操作、权限和故障场景在 Stage 已检查。
- [ ] 变更窗口、负责人、故障处理和回滚触发条件已确认。
- [ ] 经批准发布，在生产验证少数无破坏的关键烟测；监测错误率、延迟、资源和业务指标。
- [ ] 若无法确认以上关键信息，停止正式发布、报告 BLOCKED。

### 11.4 回滚并非简单 git reset

- 无数据库或状态的应用：回到已验证旧镜像/制品、恢复对应配置、启动后再做健康和业务检查。
- 有数据库/迁移：必须判断旧程序是否兼容新 schema、是否需要恢复或反向迁移；备份有效必须经过恢复演练。不要让 Agent 在生产盲目 drop/recreate/force push。
- 发现上线异常：先限制影响、保留证据 → 评估是否触发回滚 → 恢复旧版本/兼容数据 → 观察业务 → 分析根因。
- Git 仓库内撤销已合并代码通常用 git revert 产生新提交，仍跑 CI；并不是直接在共享分支改写历史。

### 11.5 正式发布给 Agent 的指令模板（检查阶段，不自动发布）

```text
准备版本【vX.Y.Z】的正式发布资格审查，不执行生产发布。
独立核验候选 SHA、CI、测试报告、依赖风险、实际 Stage 操作、数据迁移兼容、制品 hash/digest、配置和回滚演练。
列出每项 PASS/FAIL/BLOCKED/NOT_RUN、证据、剩余风险和上线触发/回滚条件。确保准备上线的制品就是验证的制品。
只有我明确批准后才执行指定环境、指定版本、指定范围的发布；不扩展权限、不删除生产数据。未获授权保持停在发布门。
```

---

# 第六篇：怎样和 ADE 沟通，让 AI 更快、更靠谱

## 12. 提问不靠「超级提示词」，靠可验证的契约

### 12.1 最短有效提示公式

**目标 + 验收 + 已知上下文 + 限制 + 证据。**

举例：

| 不好的说法 | 更好的说法 |
|---|---|
| 给我优化这个系统 | 先复现页面打开慢的问题。以样本和机器为固定条件，测量当前 p95，再提出瓶颈和一个最小改动；先不改代码 |
| 把它做完 | 用户能新增、修改、删除任务，刷新后保留正确状态；无权限不能操作；提供测试、浏览器证据和未验证项 |
| 按这个方案用某框架实现 | 目标是让用户更快完成提交→审核；先找最简单可靠方案，明确数据、权限和验收，给出选择依据 |
| 全部文件重构 | 降低模块 A/B 的具体重复，保留行为；先冻结测试，再小范围改，证明旧功能不回归 |
| 你自己想办法随便弄 | 在指定分支完成 Issue #12，允许修改相关文件和测试；不得触碰生产、密钥、依赖大升级；通过明确验收后停止 |

### 12.2 先让它重述，不要直接让它写

```text
先用你自己的话重述我的真正目标、当前问题、验收和限制。说明你是否认为我把手段当成目标，若有更简单路径给依据。暂不修改任何文件。
```

对于你已知道的信息，直接给文件路径、截图、错误日志、SHA、Issue；不用把整个仓库所有文件贴进聊天。贴日志前脱敏。

### 12.3 常规任务指令卡（万能可复制）

```text
【项目/仓库】OWNER/REPO，本地路径 ______
【任务】Issue #___：______
【最终目标】用户完成 ______
【上下文/现状】已知 ______；参考 ______
【验收】1. _____；2. _____；3. _____（可运行、可观察、可判定）
【范围】允许修改 ______；不做 ______
【风险和权限】不修改生产、不删除数据、不强推、不提交密钥；架构/数据安全重大变化先确认。
【工作方式】
先核对当前 Git 与代码，必要时先只读调查/复现。
选择最简单可靠方案；小任务直接做，重大决策比较候选。
补齐可重复测试，并运行已有检查、实际用户旅程。
最后交付真实证据：SHA、改动、命令/退出状态、未运行项、风险、下一步。
通过验收后停止；超出范围或关键信息不足就报告阻塞。
```

不用每次把卡片全文重贴。在会话已有上下文时可以很短，例如「继续，只完成 Issue #12，直到验收 1–3 经真实测试通过」。新任务切换时显式说明「新任务，先忘掉上一任务的实施方向；本项目规则依然有效」。

### 12.4 让 Agent 管理自己的上下文

- 一个会话一个明确结果；长任务拆成可独立验证的里程碑。
- 必要的基线和决策留在项目的 README、Issue、PR、代码历史或简短 ADR；不要依赖聊天“记住”。
- 按需读取相关模块，避免每次从整个仓库开始审计。
- 不让 Agent 写大堆重复计划文档；以可运行代码/测试/Issue 为真值。
- 重启会话时先读取 exact SHA、Issue、未完成项、最近测试，不根据旧摘要猜最新状态。

接续指令：
```text
现在接续已存在的任务。核对工作区、origin、HEAD、相关 Issue/PR 和真实测试证据。
复核前一轮报告的已完成项是否仍成立，列出已完成、未完成、阻塞和唯一下一步。不要重做已完成内容，不要覆盖他人改动。
```

### 12.5 什么时候让 AI 自主运行（Goal）

长任务有明确终点、可自动验证、失败能恢复时适合 Goal（宿主支持时）。例如 Codex 当前版本的 /goal，或其他宿主的目标循环功能。普通问答、低风险单文件修正用普通对话即可。

```text
/goal 完成 Issue #12 的功能并达到验收 1–5；以 git 状态、npm run check 和实际浏览器旅程证据核验。仅限 feat/task-count 分支，不合并 main、不发布生产、不增加大依赖。失败先复现；若存在授权或环境阻塞则停止、报告。输出候选 SHA、测试证明、未验证项和下一步。
```

这是示例目标文本。只有 ADE 确认支持 /goal 才能使用该命令；若不支持，直接把其后的自然语言提交为任务。不要承诺“AI 会一直后台跑”而不确认宿主能力、会话生命周期、预算和实际状态。

### 12.6 审查 AI 是否高效的指标

与其追求一晚上写多少代码，不如看：

- 任务真实验收通过率；
- 首次 CI 成功率与回归缺陷数；
- 人工重复确认次数；
- 修改范围、无关文件变更；
- 从提出问题到有效验证的时间；
- 返工次数和恢复成本；
- 预算/token 消耗（若有真实可见指标）；
- 决策是否可追溯、任务可否其他人接手。

如果变慢是因为环境不统一、测试不可运行、目标反复改变，换更贵模型不是根治。让 Agent 生成一次 reusable verification，再用它检查后续任务。

---

## 13. 多 Agent、规则精简与持续自动化

### 13.1 什么时候可以并行

**先一个 Agent 跑稳一次流程。** 当任务边界清晰、文件/模块互不冲突、验证入口稳定时再并行。不要多个写入者同时操作同一工作树、同一分支、同一数据库。

一个最小例子：

```bash
# 主仓库处于干净、与远端对齐的 main；先 fetch
git fetch origin
git worktree add -b feat/api-change ../myapp-api origin/main
git worktree add -b feat/ui-change ../myapp-ui origin/main
git worktree list
```

分别把两个 ADE 实例打开两个工作树。每个独立端口、测试数据库、分支。共享契约若尚未冻结，先由主 Agent/负责人协调，不能假装 API 与 UI 完全独立。Worker 各自在自己的分支提交，独立 PR；协调者按依赖顺序整合，合并后全量回归。清理 worktree 前确认干净并且改动已提交/备份，不使用强制删除。

| 角色 | 责任 | 禁止 |
|---|---|---|
| 协调者 | 定义目标、拆任务、整合与裁决 | 把多数票当证据 |
| 实施 Agent | 所在工作树/任务的改动和测试 | 写别人的文件或分支 |
| Reviewer | 独立读取 diff、运行反例和验收 | 自说通过或擅自修改 |
| 人类负责人 | 产品方向、重大安全/数据裁决、上线授权 | 把关键责任完全交给 AI |

pstack 的 /arena 偏向多个候选比较并整合，/swarm 偏向独立切片覆盖；先决定你是在比较方案还是做互不重复的任务。没有可信证据时，增加代理不增加质量。

### 13.2 自动化应该沉淀哪些东西

先从最常执行的可重复动作做，而不是造一个通用控制平台：

1. check/test/build → 项目脚本 + CI。
2. 启动/健康检查/关键 E2E → 可复用验证脚本和 Skill。
3. GitHub Issue/PR 模板 → 让验收和风险不会遗漏。
4. 部署候选到 Stage → 手工审定后脚本化。
5. 失败告警与日志 → 真实可观测系统。
6. 被重复修复的同一类错误 → 类型、Lint、测试和回归用例。
7. 有足够实践后才考虑自动 triage、自动修复 PR、独立 Reviewer、多任务编排。

### 13.3 安全的无人值守合约

```text
允许连续执行的目标：______
允许操作的仓库/分支/环境：______
允许的动作：读取、改指定任务代码、测试、提交、推送候选分支（按需要）
禁止：生产改变、数据删除、修改权限/密钥、强推、擅自合并或发布、扩大任务范围
停止条件：验收全通过；或不可恢复错误、权限/安全/数据问题、预算上限、关键证据缺失
报告：每个任务真实 SHA、测试、CI、决策原因、未处理项。失败不能通过关闭测试解决。
```

若你明确授权自动合并，仍应限定批准的分支、检查、审查规则和失败停止条件；不要为了“早上之前必须完成”允许绕过 CI 或生产门禁。小白阶段默认不授予自动合并、生产部署。

---

# 第七篇：可复制的模板、清单与日常排障

## 14. 提示词库（可直接复制，自行替换括号）

### A. 环境诊断（不修改）

```text
请诊断当前开发环境：操作系统、CPU架构、Shell、工作目录、Git/gh、项目要求的语言版本和依赖、可用测试命令。实际执行只读命令核对 PATH 和版本。列出缺失项和官方安装建议。不要自动安装或改变系统配置。
```

### B. 调研技术和组件（避免追潮流）

```text
我要解决【实际问题】。阅读当前项目真实代码与需求，查询官方文档/仓库、维护情况、版本、License、依赖、安全和接入成本。在不引入组件、轻量依赖、成熟方案中比较。给最小可行实施和对照实验。不要直接装依赖或写正式代码。
```

### C. 产品设计/原型

```text
围绕【用户角色】完成【旅程】设计。给两种具有真实差异的最小原型；分别模拟正常、空、加载、错误、权限与取消流程。用可运行 HTML/原型和截图证明流程，不复制专有界面。对比步骤、误操作风险、可维护性；等待我确认重大差异后实施。
```

### D. 调查根因

```text
【症状】，发生条件【】，预期【】。先不改代码。复现并记录具体输入、输出和版本，从调用链、Git历史、日志或测试中找证据。区分事实、推断和假设，给可证伪的根因与下一步最小验证。
```

### E. 小功能

```text
实现【功能】。先理解现有代码与接口，复用已有能力；只修改相关文件。完成意味着【验收1/2/3】。用测试及真实应用行为证明，保持旧行为。给变更、命令和证据；未通过或不能运行的检查明确列出。
```

### F. 独立代码审查

```text
只读审查当前 diff 和候选 SHA。站在反方角度找影响用户或数据的实证缺陷：错误、回归、安全、资源、重启/失败、测试漏洞。每个发现给文件/行、复现命令、预期与实际、影响。无复现证据的仅标风险；不要为主观风格阻塞。不改文件、不合并。
```

### G. 全面真实用户测试

```text
按一位真实用户的完整业务旅程测试当前候选：从启动、登录/权限（适用时）、新建、查询、编辑、取消、删除、异常、重试、刷新、重启到结果导出。用实际浏览器/CLI/API驱动，不仅静态检查。覆盖空数据、非法输入、权限、重复、失败恢复、兼容性和相关旧功能。逐项给测试证据、PASS/FAIL/BLOCKED/NOT_RUN/N/A、缺陷复现和严重程度。不绕过测试，不把未执行标通过。
```

### H. CI 失败

```text
核对 PR 的真实 SHA、失败 check 与日志，先定位失败可否在本地/干净 runner 复现。保留失败证据，区别产品/环境/测试不稳定。修根因、重跑同一检查及受影响测试，不删除断言、关闭 CI 或无依据扩大权限。给最终 SHA 与真实运行结果。
```

### I. 发布资格

见第 11.5。不要把「准备好交付」等同「授权正式上线」。

### J. 会话收口/交接

```text
请在当前任务边界收口。按实际 Git、Issue/PR、测试证据报告：完成了什么（真实 SHA 与文件），正在做什么，未完成/阻塞、原因、风险、下一步唯一建议。停止扩大范围，别伪造未来工作或测试。
```

### K. Agent 工具/规则审计

见 8.5。将可确定的约束转为验证代码，而不是增加文字；对使用频率不明的规则先收集证据再删。

---

## 15. 常见故障排查（小白遇到问题先看这张表）

| 症状 | 先看什么 | 正确动作 |
|---|---|---|
| command not found | 你到底在哪个终端？PATH 是否包含安装位置？ | 重开终端；确认 which/command -v；按对应 OS 安装 |
| Windows Node 与 WSL Node 不同 | pwd、which node、node -v | 统一工作区与运行时，不在 Windows 和 WSL 混管同仓 |
| GitHub push 认证失败 | gh auth status、git remote -v、账号与协议 | 更新正确的认证；不要贴 token 或关闭安全验证 |
| git pull --ff-only 失败 | 分支是否分叉、是否有本地改动 | fetch、只读比对；责任人决定保留或整理，不 reset 硬覆盖 |
| 安装依赖失败 | 版本、锁文件、镜像/代理、日志 | 按原项目版本；不要删 lockfile 或随意升级依赖 |
| 端口被占用 | 是谁在使用？服务身份是否确认？ | 为本次任务选另外端口或只停止自己创建进程 |
| Docker daemon unreachable | Docker Desktop 是否启动、Linux daemon 是否正常 | 确认正确 runtime/权限，别用永久管理员权限凑合 |
| Docker 构建 x86/ARM 失败 | uname -m、目标镜像架构 | 对应架构构建/CI，检查所有依赖 |
| 页面白屏 | 浏览器 Console、Network、后端 logs | 用实际错误定位，别只修改样式 |
| API 401/403 | 环境、身份、权限、token 过期 | 使用授权测试凭据；测试权限逻辑，别移除认证 |
| 只有本地通过、CI 失败 | OS、版本、锁、测试状态、时区、路径 | 干净环境复现，修差异而非关掉 CI |
| Agent 不调用 Skill | 安装位置、名称、描述、当前宿主、实际命令列表 | 用简单真实请求触发；缺能力时报告 |
| MCP 不工作 | transport、认证、scope、工具列表、网络 | 按官方配置验证；gh/官方文档可作为合法替代 |
| Agent 一直反复修 | 是否有明确定义的 finish check？ | 先复现、缩小范围、建立可靠检查 |
| Agent 自称完成但看不到应用 | 启动、真实端口、UI/API 实测 | 要求可复现证据，实际手动验收 |
| 生产出现问题 | 是否达到回滚触发条件、数据兼容性 | 先保护业务和证据，按验证过的预案执行 |

---

## 16. 一页式执行清单（推荐打印或放在项目 wiki）

### 环境一次性

- [ ] 确认 OS 和 CPU 架构；Windows Web/服务开发优先 WSL2。
- [ ] 安装 Git、gh、rg、fd、jq；按需装 Node/Python/Go。
- [ ] 安装一个主 ADE；相关版本/认证/目录已验证。
- [ ] GitHub MFA、作者信息与正确授权。
- [ ] 项目置于独立目录；真实密钥不进 Git。
- [ ] Docker/浏览器工具仅按需要安装、验证。
- [ ] AGENTS.md 尽量短，Skill 有真实触发与检查，MCP 最小只读。
- [ ] Dev/Stage/Prod 独立；不在生产试错。

### 绿地进入开发前

- [ ] 明确用户、核心目标、版本范围与不做项。
- [ ] 关键需求可判定，设计与数据权威清楚。
- [ ] 最小原型/骨架能启动。
- [ ] README、锁文件、Git、CI、最小测试已建立。
- [ ] 先验证一个垂直用户旅程，再扩功能。

### 棕地进入开发前

- [ ] 当前仓库、分支、HEAD、远端和工作区状态已核对。
- [ ] 既有改动保护；一分支/工作树一个写入者。
- [ ] 当前代码、历史、依赖和环境已理解。
- [ ] 实际启动及基线测试结果有证据。
- [ ] 先复现问题；保留现有契约和数据。

### 每个任务循环

- [ ] Issue/目标/范围/验收明确。
- [ ] 新任务分支或独立 worktree。
- [ ] 根因或设计有实证依据。
- [ ] 最小相关改动。
- [ ] 自动检查和真实用户操作。
- [ ] 审查 diff、无敏感/无关文件。
- [ ] 提交 SHA、PR、真实 CI、缺陷与未验证项。
- [ ] 获得审查或授权后合并。

### 上线前后

- [ ] 构建、Stage 实测、制品、SHA/digest一致。
- [ ] 权限、备份、迁移、回滚和监控验证。
- [ ] 生产发布明确授权。
- [ ] 发布后健康/业务探测与监控通过。
- [ ] 异常按预案恢复；记录发布版本及后续事项。

---

## 17. 学习安排：七天掌握一个完整闭环

| 练习日 | 目标 | 实际完成证据 |
|---|---|---|
| 第 1 天 | 安装 OS 工具链、ADE、GitHub | 版本正确；成功登录 gh；创建项目目录 |
| 第 2 天 | 运行练习项目 | npm run check PASS；真实新增/完成/删除 |
| 第 3 天 | Git、Issue、PR、CI | 私有仓库；一个任务分支；CI 结果 |
| 第 4 天 | Agent 需求/设计/实施 | 实现未完成计数；真实验收通过；审查 diff |
| 第 5 天 | 棕地接续和 Bug | 先查历史和基线，修一个可复现缺陷 |
| 第 6 天 | Playwright、测试环境 | 实际浏览器旅程、日志/截图；隔离 Docker 服务 |
| 第 7 天 | 发布与回滚演练 | Stage 指定 SHA；验证旧制品恢复；报告完整证据 |

学习成果不是“读完一本手册”，而是自己走完一次从目标到已验证交付的全过程。

---

## 18. 参考来源与本手册的边界

### 核心思想

- [Lauren Tan (@poteto), How I Use Cursor](https://poteto.fyi/en/articles/how-i-use-cursor/)：可访问的文章整理页；其核心在于先扎实委托与验证，再扩展并行。此处未将整理页的文字当成未能直接访问的 X 原帖逐字引用。
- [Cursor 官方 pstack 仓库（MIT）](https://github.com/cursor/plugins/tree/main/pstack)：已通过 GitHub 文件接口核验 README、官方指南 Setup、Understand、Design、Verify and ship 等内容。安装方式、命令、验收思路来自该来源。本手册对工作流进行了面向小白的重组，并非翻译原手册。
- [pstack Guide](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/README.md)
- 用户指定 [X @shing19_eth 帖文](https://x.com/shing19_eth/status/2131631652044677537)：检索与页面访问均失败（访问受限，包括 HTTP 403），未能读取正文；因此没有将其具体观点写作已核验来源。提供内容截图或正文后可补充到参考手册中。

### 官方工具文档

- [Microsoft WSL 安装](https://learn.microsoft.com/en-us/windows/wsl/install)
- [Homebrew](https://brew.sh/)
- [Node.js 官方下载](https://nodejs.org/en/download/)
- [nvm 官方仓库](https://github.com/nvm-sh/nvm)；[nvm 安全公告及修复版本](https://github.com/nvm-sh/nvm/security/advisories/GHSA-54hj-mm25-7846)
- [uv 安装](https://docs.astral.sh/uv/getting-started/installation/)
- [Go 安装](https://go.dev/doc/install)
- [Docker](https://docs.docker.com/get-started/get-docker/)；[Ubuntu Engine](https://docs.docker.com/engine/install/ubuntu/)；[Compose Plugin](https://docs.docker.com/compose/install/linux/)
- [GitHub CLI 快速入门](https://docs.github.com/en/github-cli/github-cli/quickstart)；[gh repo create](https://cli.github.com/manual/gh_repo_create)
- [GitHub Actions workflow 语法](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)；[Actions 安全建议](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions)
- [GitHub Rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)；[Branch Protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- [AGENTS.md 规范](https://agents.md/)
- [Cursor Agent Best Practices](https://cursor.com/blog/agent-best-practices)；[Cursor MCP](https://cursor.com/guides/coding-agent-mcp)
- [Codex Goals](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)；[Codex](https://developers.openai.com/codex/)
- [Claude Code](https://code.claude.com/docs/en/quickstart)；[Claude Skills](https://code.claude.com/docs/en/skills)
- [GitHub 官方 MCP Server](https://github.com/github/github-mcp-server)；[Server 配置](https://github.com/github/github-mcp-server/blob/main/docs/server-configuration.md)
- [Playwright](https://playwright.dev/docs/intro)；[ripgrep](https://github.com/BurntSushi/ripgrep)；[fd](https://github.com/sharkdp/fd)；[jq](https://jqlang.github.io/jq/)

### 交付验证说明

- 已在本次制作环境 Node v24.24.0 / npm v11.21.3 下生成依赖锁文件，并实际运行练习项目的 `npm run check`：4 项测试全部通过，覆盖页面及健康端点、添加/读取/完成/删除、无效输入/资源、独立服务隔离。
- 已通过独立 Node 进程启动服务并执行 curl 健康检查、真实页面获取、添加及读取任务，响应符合预期。已提供 GitHub Actions CI、Dockerfile/Compose、Playwright E2E 和 Skill 示例。真实浏览器验证尝试启动 Playwright Chromium，但当前执行环境缺失浏览器二进制，状态为 BLOCKED；没有实际执行浏览器用户旅程。未将练习仓推送 GitHub，未运行 GitHub CI、Docker，也未在 Windows/macOS 实际完成安装；这些均不能写作 PASS。
- 本手册选定单仓、单默认主分支、最小权限、Node 24 零运行依赖练习项目作为教学默认路线。不是要求你以后所有真实项目都使用 Node、Cursor、Docker 或同一分支策略。
- 具体 ADE 界面、插件命令、模型定价、GitHub 免费/私有仓库规则功能、软件安装方法会演进；操作前核对官方版本和计划支持。已有组织项目以已批准的真实规则、安全政策及生产流程为准。

**结束。现在请先去做一次真正的小任务。让它跑通，而不是多装一个工具。**
