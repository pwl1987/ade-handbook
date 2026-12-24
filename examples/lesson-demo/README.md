# ADE 练习项目：任务清单
这是教学项目，而不是生产应用。Node.js 24，零运行依赖，任务存内存，重启清空，不含登录、持久化、多用户隔离或正式安全审计；请勿直接发布至公网。

## 本地运行
```sh
npm ci
npm run check
npm start
```
访问 http://127.0.0.1:3000，新增、完成、恢复、删除任务。另一个终端执行 `curl -fsS http://127.0.0.1:3000/healthz`。

## 可选真实浏览器自动化
```sh
npm install -D @playwright/test
npx playwright install chromium
npx playwright test
npx playwright show-report
```
Ubuntu 若缺浏览器依赖，按 Playwright 文档执行 `npx playwright install --with-deps chromium`（可能需授权）。安装 Playwright 后 package.json/lockfile 会改变，请通过 PR 审查是否纳入项目；默认 npm test 不包含 E2E。

## 可选容器
```sh
docker compose up --build -d
docker compose ps
curl -fsS http://127.0.0.1:3000/healthz
docker compose logs app
docker compose down
```
容器 HTTP 只映射本机，不对公网开放；down 不带 -v。Docker 需要自行安装并启动。

## 练习路线
1. 运行检查并验证增删改查。
2. 新建 Issue：增加显示未完成任务数量；先说明验收条件。
3. 新建分支，先测试/实现，再补真实用户验证。
4. 提交、push、开 PR，查看 CI，通过后审查合并。
5. 棕地练习：不要重做项目；先检查 Git 历史、锁文件、API 与测试，再新增「只显示未完成」筛选。

## 证据
运行 `git rev-parse HEAD`（有提交后）、`npm run check`、HTTP 健康检查和可选 browser E2E，记录实际结果。
注意：三套 Skill 目录是可选适配示例，真实项目只保留当前 ADE 使用的一套，避免重复指令。
