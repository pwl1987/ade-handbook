# ADE V5.4 R3.1 设计候选
打开 ADE-V5.4-R3.1-交互原型.html（离线、独立HTML，不需要服务端）。查看 svg/ 内20路由各两尺寸，可编辑设计板；R3.1 首页及移动 Goal PNG 为SVG渲染，不是浏览器截图。所有接口状态是演示，无凭证输入或真实网络。
设计规范、内容清单（MD/JSON）、Goal.schema.json、增量Goal合同（原R3完整全文）、验收矩阵（原90项+18）、测试及缺陷记录均在包内。content/ 是本轮固定远程 JSON 语义副本；baseline/ 是远程设计SVG/复盘和历史R2规范及合同，不用于覆盖生产。
复验：
node tests/verify-r31.js（模拟 DOM）
python tests/verify-schema.py（需要 jsonschema 包）
人工浏览器测试受当前云端环境限制未完成；打开本地HTML后按首页→需求配置→Goal、四模式/异常/撤销、证据、知识来源、普通指令、移动端及键盘逐项验证。不能上传公开站、不能视为已批准实施。完整验收仍按合同。
