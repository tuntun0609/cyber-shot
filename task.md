# 域名迁移清单（cyber-shot.tuntun.site → portraitbase.cc）

## 切换前

- [x] 注册 `portraitbase.cc` 并完成 Cloudflare DNS 托管。
- [x] 确认主域名为 `portraitbase.cc`，品牌名为 PortraitBase。

如果自己有要保留的草稿或存档，切换前逐份复制提示词 JSON。新域名无法直接读取旧站的浏览器存储。

## 代码与部署

- [x] 将站名从 Cyber Shot 改为 PortraitBase，同步更新主域名、三语文案、SEO 元数据、站内链接和文档。
- [ ] 准备旧站和 `www` 的 301 规则，保留路径和查询参数，暂不启用。
- [ ] 更新测试，运行 `bun run check`、`bun run typecheck`、`bun test` 和 `bun run build`。
- [ ] 在 Google OAuth 添加新站来源和 Clerk 回调，保留旧配置。
- [ ] 将裸域绑定到现有 Worker，保留旧域名、D1 和 R2。
- [ ] 为 `www` 配置代理，验证裸域和 `www` 的 HTTPS。
- [ ] 记下原 Clerk 生产实例的域名和登录地址，切换到新域名并更新登录地址。验证 DNS 和证书，更新公钥后运行 `bun run deploy`。

## 验收与跳转

- [ ] 抽查三语首页和素材详情页，检查图片、复制、下载、草稿保存和存档恢复。
- [ ] 用管理员账号验证 Google 登录、回跳、后台访问、收藏和退出。
- [ ] 确认 canonical、robots.txt 和 sitemap 使用新域名。
- [ ] 验收通过后启用 `cyber-shot.tuntun.site` 和 `www.portraitbase.cc` 的 301，抽查路径和查询参数是否保留。

## 上线后

- [ ] 在 Search Console 验证新站并提交 sitemap。若旧站已有收录，再验证旧站并提交地址变更。
- [ ] 更新 GA4 数据流网址，沿用原衡量 ID，确认访问和复制事件无重复上报。
- [ ] 首周跟踪报错、登录、404、索引和流量，稳定后移除旧 OAuth 来源和回调。
- [ ] 如持续出现 5xx、登录失败或收藏异常，关闭跳转，恢复旧版 Worker、域名和登录配置并复测。
