# 域名迁移清单（cyber-shot.tuntun.site → portraitbase.cc）

## 切换前

- [x] 注册 `portraitbase.cc` 并完成 Cloudflare DNS 托管。
- [ ] 确认使用裸域作为主站，决定是否同步更名为 PortraitBase。
- [ ] 选定低流量切换时段，确认回退负责人和操作权限。
- [ ] 备份 Worker 版本、域名绑定、DNS、Clerk 和 Google OAuth 配置。
- [ ] 在 Search Console 验证新旧站，切换当天导出旧站 sitemap，保存搜索和 GA4 数据。
- [ ] 记录测试账号的历史收藏和后台权限，供切换后核对。
- [ ] 确定草稿和存档的迁移方式，提供完整导出和导入功能，或说明如何逐份保存。
- [ ] 发布中、英、日三语公告，说明切换时间、重新登录、草稿备份及语言和统计偏好重设。

## 代码与部署

- [ ] 更新主域名、SEO 元数据、站内链接和文档。若更名，同步更新三语文案。
- [ ] 准备旧站和 `www` 的 301 规则，保留路径和查询参数，暂不启用。
- [ ] 更新测试，运行 `bun run check`、`bun run typecheck`、`bun test` 和 `bun run build`。
- [ ] 在 Google OAuth 添加新站来源和 Clerk 回调，保留旧配置。
- [ ] 将裸域绑定到现有 Worker，保留旧域名、D1 和 R2。
- [ ] 为 `www` 配置代理，验证裸域和 `www` 的 HTTPS。
- [ ] 在原 Clerk 生产实例切换主域，验证 DNS 和证书，更新公钥后运行 `bun run deploy`。

## 验收与跳转

- [ ] 检查三语页面、图片、复制、下载、草稿和存档恢复、统计开关。
- [ ] 用原账号验证 Google 登录、退出、回跳、历史收藏和后台权限。
- [ ] 对照旧站网址逐一检查新站页面、语言和 canonical，核对 robots.txt 和 sitemap。
- [ ] 验收通过后启用 `cyber-shot.tuntun.site` 和 `www.portraitbase.cc` 的 301，逐条验证跳转目标。

## 上线后

- [ ] 在 Search Console 提交新 sitemap 和地址变更，保留旧域名、证书和跳转至少一年。
- [ ] 更新 GA4 数据流网址，沿用原衡量 ID，确认访问和复制事件无重复上报。
- [ ] 首周跟踪报错、登录、404、索引和流量，稳定后移除旧 OAuth 来源和回调。
- [ ] 如持续出现 5xx、登录失败或收藏异常，关闭跳转，恢复旧版 Worker、域名和登录配置并复测。
