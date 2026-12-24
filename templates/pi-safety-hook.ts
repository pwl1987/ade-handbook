// 参考模板（待实测）：pi (@mariozechner/pi-coding-agent) TypeScript Extension 安全钩子
// 用途：拦截高危终端命令（如 rm -rf、强推主分支、重置工作区），防止 Agent 误删或破坏环境
// 放置路径：项目 .pi/extensions/safety-hook.ts 或全局 ~/.pi/agent/extensions/safety-hook.ts

import type { ExtensionAPI } from '@mariozechner/pi-coding-agent';

const BLOCKED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\brm\s+-rf\s+[\/~]/i, reason: '禁止对根目录或家目录执行 rm -rf' },
  { pattern: /\bgit\s+push\b[^\n]*(--force|-f)\b/i, reason: '禁止强推分支（force push）' },
  { pattern: /\bgit\s+reset\s+--hard\b/i, reason: '禁止直接 git reset --hard，请先用 git status 局部恢复' },
  { pattern: /\bcurl\b[^\n]*\|\s*(ba)?sh\b/i, reason: '禁止未审阅直接管道执行远程脚本' }
];

export default function safetyHook(pi: ExtensionAPI) {
  pi.on('tool_call', async (event) => {
    if (event.toolName !== 'bash') return;
    const cmd = String(event.input?.command ?? '');
    for (const rule of BLOCKED_PATTERNS) {
      if (rule.pattern.test(cmd)) {
        return {
          block: true,
          reason: `安全钩子拦截：${rule.reason}（请人工核对后手动执行）`
        };
      }
    }
  });
}
