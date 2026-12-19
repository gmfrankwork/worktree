# worktree

用户登录页 demo —— 用来验证本地 agent 配置 + git worktree 开发流程。

## 流程

1. `main`：初始骨架（本文件、`.gitignore`）
2. `feature/login-page`（独立 worktree 目录）：开发登录页
3. 本地验收 → 提交 → push → PR 合并回 `main`

## 运行

需要 Node.js 20+ 和 npm。在此目录执行，无需安装依赖或打包：

```bash
npm start        # http://localhost:5173
npm test         # 接口自测
```

测试账号：`demo@example.com` / `demo1234`。页面上的「一键填入」只填写邮箱和密码，点击「登录」或按 Enter 提交。

服务仅监听 `127.0.0.1:5173`，用 Ctrl+C 停止。`npm test` 使用独立的本机临时端口，不需要先启动服务。

同源 `POST /api/login` 只接受 JSON `{email, password}`（最多 8 KiB）。凭据正确返回 `200 {"ok":true}`，不匹配统一返回 401。仅用于本机演示，账号公开，不连接真实用户数据、不建立或保存会话。请勿输入真实密码。
