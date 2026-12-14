# 域名迁移清单（cyber-shot.tuntun.site → portraitbase.cc）

## 切换前

- [x] 注册 `portraitbase.cc` 并完成 Cloudflare DNS 托管。
- [x] 确认主域名为 `portraitbase.cc`，品牌名为 PortraitBase。

如果自己有要保留的草稿或存档，切换前逐份复制提示词 JSON。新域名无法直接读取旧站的浏览器存储。

## 代码与部署

- [x] 将站名从 Cyber Shot 改为 PortraitBase，同步更新主域名、三语文案、SEO 元数据、站内链接和文档。
- [x] 更新测试，运行 `bun run check`、`bun run typecheck`、`bun test` 和 `bun run build`。
- [x] 在 Google OAuth 添加新站来源和 Clerk 回调，保留旧配置。
- [x] 将 `portraitbase.cc` 绑定到现有 Worker，沿用 D1 和 R2。迁移初期同时绑定旧域名。
- [x] 在 Cloudflare 将原 Worker 从 `cyber-shot` 更名为 `portraitbase`，同步更新 `wrangler.jsonc` 的 `name`。
- [x] 将包名改为 `portraitbase`。将原生产和本地 D1 分别迁移到 `portraitbase`，应用 `0009_portraitbase_image_keys`，逐表核对数据和外键。
- [x] 保留 R2 存储桶 `oss`，将 `cyber-shot/` 下 328 个对象复制到 `portraitbase/` 并核对大小和 ETag。将图床改为 `https://img.portraitbase.cc`，开启图片转换。
- [x] 核对独立 SQL 备份及新旧库数据后，删除生产和本地的旧 D1、R2 中 328 个旧对象和本地模拟桶中 3 个旧对象。复查新库数据、图片接口和旧站 301 跳转。
- [x] 在 Cloudflare 配置 `www.portraitbase.cc` 到 `https://portraitbase.cc` 的 301，保留路径和查询参数。
- [x] 记下原 Clerk 生产实例的域名和登录地址，切换到新域名并更新登录地址。验证 DNS 和证书，更新公钥后运行 `bun run deploy`。

### Clerk 切换记录

- 切换前，Clerk 应用 `cyber-shot` 的生产主域名为 `cyber-shot.tuntun.site`，登录及退出后均使用 Account Portal 的 `https://accounts.cyber-shot.tuntun.site/sign-in`，隐私政策地址为 `https://cyber-shot.tuntun.site/privacy`。
- 切换后，原应用更名为 `PortraitBase`。生产登录地址为 `https://portraitbase.cc/sign-in`，隐私政策地址为 `https://portraitbase.cc/privacy`。Clerk 已验证全部 6 条 DNS 记录，并为 `clerk.portraitbase.cc` 和 `accounts.portraitbase.cc` 签发证书。
- Worker `cyber-shot` 从 `a7753583-7a5b-4e04-b735-26b4803c4e7a` 更新至 `c9f9b8a9-1e32-4a9c-a882-70524b122a9a`，保留新旧域名绑定。原公钥见 `4728a3d` 的 `wrangler.jsonc`。如需回退，恢复 Clerk 域名和路径后重新核对 DNS、证书与公钥。

## 验收与跳转

- [ ] 抽查三语首页和素材详情页，检查图片、复制、下载、草稿保存和存档恢复。
- [ ] 用管理员账号验证 Google 登录、回跳、后台访问、收藏和退出。
- [x] 确认 canonical、robots.txt 和 sitemap 使用新域名。线上站点地图的 400 个网址均指向 `portraitbase.cc`。
- [x] 在中、英、日首页添加 `WebSite` 结构化数据，站名为 PortraitBase，网址为 `https://portraitbase.cc/`。已部署并检查三个首页的 HTML。
- [x] 验证主域名和 `www` 的 HTTPS，确认 `www` 跳转后路径和查询参数不变。
- [x] 在 Cloudflare 的 `tuntun.site` 区域启用单一重定向规则 `Cyber Shot to PortraitBase (301)`，仅匹配 `cyber-shot.tuntun.site`。HTTP 和 HTTPS 均跳转到 `https://portraitbase.cc`，保留原路径和查询参数。
- [x] 在同一区域启用 `PortraitBase legacy image links (301)`。仅将 `oss.tuntun.site/cyber-shot/*` 的 GET 和 HEAD 请求跳转到 `https://img.portraitbase.cc/portraitbase/*`，保留子路径和查询参数。抽查 3 张旧图片直链，均经一次跳转返回 200。
- [x] 解除 `cyber-shot.tuntun.site` 的 Worker 自定义域绑定，改用已代理的 A 记录 `192.0.2.0` 和现有重定向规则。已验证 HTTP 和 HTTPS 均通过 301 保留路径和查询参数，Worker 概述页的“访问”链接已指向 `https://portraitbase.cc/`。
- [ ] 2027-12-13 之后根据旧链接流量评估是否继续保留跳转。停用前保留旧域名的代理 DNS、证书和重定向规则。

## 上线后

- [x] 在 Search Console 验证新旧站，提交从 `cyber-shot.tuntun.site` 到 `portraitbase.cc` 的地址更改。Google 已通过验证并显示正在迁移。
- [x] 将 GA4 媒体资源及网站数据流改名为 PortraitBase，网址更新为 `https://portraitbase.cc`。保留衡量 ID `G-6ZRZ2F7JEC`，关联新站 Search Console 网域资源。
- [x] 将 Google Cloud 项目显示名称改为 PortraitBase，保留项目 ID 和 OAuth 客户端。
- [x] 用 Google 账号登录 Bing Webmaster Tools，手动添加 `https://portraitbase.cc/`。通过 Cloudflare 中指向 `verify.bing.com` 的仅 DNS CNAME 记录验证所有权，保留该记录。
- [ ] 确认 GA4 访问和复制事件无重复上报。
- [ ] 首周跟踪报错、登录、404、索引和流量，稳定后移除旧 OAuth 来源和回调。
- [ ] 如需回退到旧域名，先停用上述 Cloudflare 重定向并取消 Search Console 地址迁移，再恢复域名绑定和登录配置并复测。保留现用的 `portraitbase` 数据库和图片路径。迁移前的 Worker 版本引用了已删除的资源，不能直接回滚。

本次未向搜索平台提交 sitemap，保留 `robots.txt` 中的站点地图链接。
