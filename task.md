# PortraitBase 域名迁移任务清单

目标是将 `https://cyber-shot.tuntun.site` 迁至 `https://portraitbase.cc`，保留中、英、日页面路径、用户账号、收藏和已有搜索入口。

**当前进度**　DNS 托管已完成，生产网站尚未切换。建议用裸域作为主站，等新站登录和核心功能验收通过后，再开启旧站永久跳转。

## 1. DNS 托管

- [x] 在 NameSilo 注册 `portraitbase.cc`，将名称服务器切换到 `rene.ns.cloudflare.com` 和 `ursula.ns.cloudflare.com`。
- [x] 确认 Cloudflare 免费计划已激活，Google DNS 和 Cloudflare DNS 都返回新名称服务器。
- [x] 核对并保留根域和 `www` 各 3 条原停放 A 记录，当前均为「仅 DNS」，尚未指向项目。

## 2. 切换前准备

- [ ] 记录当前 Worker 部署版本、域名绑定、DNS 记录、Clerk 生产域名和 Google OAuth 配置，供回退时使用。密钥不写入仓库。
- [ ] 在 Search Console 验证新旧站的所有权，保存旧站 [sitemap](https://cyber-shot.tuntun.site/sitemap.xml) 的网址列表。上次检查为 340 个，以切换当天为准。
- [ ] 确定是否同步将对外品牌从 Cyber Shot 改为 PortraitBase。沿用现有 `cyber-shot` Worker、D1 数据库、R2 存储桶、对象路径及 `oss.tuntun.site` 图床。
- [ ] 处理旧域名下的本地数据。提示词草稿和版本保存在 `localStorage`，新域名无法直接读取。若要保留，先在旧站提供完整导出、在新站提供导入，用一份草稿和多个存档验证恢复，再启用跳转。现有的单份提示词 JSON 导入不能代替完整备份。
- [ ] 提醒用户切换后可能需要重新登录、重设语言及统计偏好。确认新站的统计退出选项可用。

## 3. 准备代码和测试

- [ ] 修改 [wrangler.jsonc](wrangler.jsonc)，为同一 Worker 增加 `portraitbase.cc` 自定义域名，保留旧域名绑定以支持过渡和回退。保留 D1、R2、AI 和 GA4 配置。
- [ ] 更新 [src/lib/canonical.ts](src/lib/canonical.ts) 的 `SITE_ORIGIN` 和 [public/robots.txt](public/robots.txt) 的站点地图地址，检查 canonical、hreflang、分享图和动态 sitemap。
- [ ] 更新 `messages/{zh,en,ja}.json` 中的隐私政策、`content/blog/` 中的旧站链接和 [README.md](README.md) 中的生产配置说明。站内链接保留对应语言。
- [ ] 若同步更名，更新 [src/lib/site.ts](src/lib/site.ts) 的 `SITE_NAME`，核对导航、登录页、博客、三语文案及分享图。保留内部资源前缀和存储键。
- [ ] 准备两条可独立启用的永久跳转规则，分别匹配 `www.portraitbase.cc` 和 `cyber-shot.tuntun.site`。保留路径与查询参数，排除主域、图床和 Clerk 子域名。
- [ ] 更新 [页面元数据测试](tests/lib/catalog/item-head.test.ts)，在 `tests/` 补充相应的跳转或存档测试。运行 `bun run check`、`bun run typecheck`、`bun test` 和 `bun run build`。

## 4. 切换生产域名和登录

安排在低流量时段操作。Clerk 更换主域和签发证书期间，登录可能短暂中断。

- [ ] 在现有 Google OAuth 客户端预先添加来源 `https://portraitbase.cc` 和新回调，预计为 `https://clerk.portraitbase.cc/v1/oauth_callback`，最终以 Clerk 面板为准。保留旧回调用于回退，更新 OAuth 品牌页的首页和隐私政策链接。
- [ ] 在 Cloudflare 替换根域的 3 条停放 A 记录，将裸域绑定至现有 Worker。为 `www` 替换另外 3 条停放记录，配置可执行跳转的代理入口。确认两个主机名的 HTTPS 证书都可用。
- [ ] 在现有 Clerk Production 实例中将主域改为 `portraitbase.cc`。按面板要求添加「仅 DNS」的 CNAME，完成域名验证和证书签发，核对站内登录路径和 Google 回调。保留原实例和用户 ID。
- [ ] 在 `wrangler.jsonc` 更新生产 `CLERK_PUBLISHABLE_KEY`，核对 Worker 的 `CLERK_SECRET_KEY` 仍对应同一实例。重新运行检查和测试，执行 `bun run deploy`。

## 5. 验收后再开放跳转

- [ ] 验证 `/` 的语言选择，以及 `/zh`、`/en`、`/ja` 下的发型、姿势、详情、博客和工具页。测试图片加载、复制、下载及提示词保存。
- [ ] 使用原账号验证 Google 登录、退出、回跳和历史收藏。确认管理员能进入 `/admin`，普通用户无法访问。
- [ ] 检查新站 [robots.txt](https://portraitbase.cc/robots.txt) 和 [sitemap.xml](https://portraitbase.cc/sitemap.xml)，对照旧网址列表检查缺页、错误语言、旧 canonical 和意外的 `noindex`。
- [ ] 启用旧站及 `www` 的 301 跳转。逐条检查旧 sitemap 中的网址，确保目标页可访问，无循环、无批量跳首页。抽查以下场景。

| 请求 | 预期结果 |
| --- | --- |
| `cyber-shot.tuntun.site/zh/hair/12?utm_source=test` | 301 到 `https://portraitbase.cc/zh/hair/12?utm_source=test` |
| `www.portraitbase.cc/ja/pose` | 301 到 `https://portraitbase.cc/ja/pose` |
| `portraitbase.cc/en/tools/prompt` | 直接返回英文工具页，状态码 200 |

## 6. 搜索与统计跟进

- [ ] 在 Search Console 提交新 sitemap，并从旧站提交地址更改。保留旧域名、证书和重定向至少一年，记录实际切换日期。
- [ ] 将现有 GA4 网站数据流网址改为 `https://portraitbase.cc`，沿用原衡量 ID，验证实时访问和关键事件没有重复上报。
- [ ] 上线当天及首周检查 Worker 错误、登录失败、404、索引和流量。确认稳定后再移除旧 OAuth 来源及回调。

## 故障回退

若新站持续出现 5xx、登录失败或收藏异常，暂停后续切换。先关闭旧站到新站的跳转，恢复旧 Worker 版本和域名绑定。若已切换 Clerk，同步恢复旧主域、DNS、证书、对应公钥及 Google 回调。验证旧站登录、收藏与后台访问后再重试。保留新域名的 Cloudflare 托管及原 D1、R2 数据。

操作参考可查阅 [Cloudflare 自定义域名](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)、[Clerk 更换主域](https://clerk.com/docs/guides/development/deployment/changing-domains)、[Google 登录配置](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google) 和 [Google 网站迁移指南](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes?hl=zh-cn)。
