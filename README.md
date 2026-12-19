# 山野手记 · 登录页

**[在线体验 →](https://gmfrankwork.github.io/worktree/)**　点击「一键填入」，再点击「登录」或按 Enter。成功后可返回重试。

仅使用公开演示账号 `demo@example.com` / `demo1234`，**请勿输入真实密码**。在线版只在浏览器中比对，不发送或持久保存输入，不建立登录会话。

<p>
  <img src="docs/desktop.png" alt="在线演示桌面版：左侧营地插画，右侧登录表单" width="75%">
  <img src="docs/mobile.png" alt="在线演示手机版：插画横幅和单列登录表单" width="22%">
</p>

## 本机运行

需要 Node.js 20+ 和 npm，无需安装依赖。在仓库根目录运行：

```bash
npm start       # 打开 http://localhost:5173，Ctrl+C 停止
npm test        # 接口及静态构建自测，不需要预先启动服务
npm run build   # 重新生成在线版 dist/，不影响本机服务
```

本机版仅监听 `127.0.0.1:5173`，使用同源 `POST /api/login`。接口只接受 JSON `{email, password}`（最多 8 KiB）。演示凭据正确返回 `200 {"ok":true}`，不匹配统一返回 401。接口测试使用独立临时端口。两种版本都不连接真实账号系统。

## GitHub Pages 部署

在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。推送到 `main` 或在 Actions 中选择 `main` 手动运行 [GitHub Pages 工作流](.github/workflows/pages.yml)，会依次执行测试、构建和部署。

仅发布 `dist/` 中的 HTML、CSS、JavaScript 和插画到 `github-pages` 环境。无需提交生成目录；本机服务、测试和 README 截图不会发布到站点。
