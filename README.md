# ADE · AI 协同开发实战手册

从零到上线，面向零基础用户、技术人员和小团队的 AI Agent 协同开发教程。V1.0（2026-12-24）。

## 在线阅读

**[打开 GitHub Pages 手册](https://pwl1987.github.io/ade-handbook/)**（Pages 发布完成后可访问）。

手册内含章节目录、可复制命令及提示词、完整下载入口。

## 原始文件

- [Markdown 手册](downloads/ADE-AI协同开发小白实战手册.md)
- [离线 HTML 手册](downloads/ADE-AI协同开发小白实战手册.html)
- [实战练习包 ZIP](downloads/ADE-实战练习包.zip)
- [展开的练习源码和模板](examples/)

## 练习项目

进入 `examples/lesson-demo/`，使用 Node.js 24：

```bash
npm ci
npm run check
npm start
```

打开 http://127.0.0.1:3000。练习项目无运行依赖，任务存于内存，仅作教学，不适合直接开放公网。

## 为什么这份手册从绿地和棕地项目出发

- **绿地：** 需求 → 最小架构 → 可运行工程 → 验收。
- **棕地：** 现状、Git 历史与工作区 → 基线 → 复现 → 增量改动。
- 共用工具链：OS、Git / GitHub、ADE、Skill、MCP、CI、测试、部署与回滚。

核心原则：先理解，再实施；用真实测试和运行证据判定结果；先做好一个 Agent，再扩展并行。

## 验证状态与边界

基础练习项目 Node 24 的 4 项自动化测试与独立 HTTP smoke test 已通过；Playwright 浏览器二进制缺失导致浏览器验收 BLOCKED，GitHub CI、Docker 及跨平台安装仍需在实际环境运行。网站托管的是静态文档和下载文件，不执行练习项目后端。

参考资料及未核验情况见手册第 18 章。
