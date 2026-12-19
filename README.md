# worktree

用户登录页 demo —— 用来验证本地 agent 配置 + git worktree 开发流程。

## 流程

1. `main`：初始骨架（本文件、`.gitignore`）
2. `feature/login-page`（独立 worktree 目录）：开发登录页
3. 本地验收 → 提交 → push → PR 合并回 `main`

## 运行

```bash
npm start        # http://localhost:5173
npm test         # 接口自测
```

测试账号：`demo@example.com` / `demo1234`
