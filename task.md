# PortraitBase 域名迁移任务清单

目标是将 `https://cyber-shot.tuntun.site` 迁至 `https://portraitbase.cc`，保留中、英、日页面路径、用户账号、收藏和已有搜索入口。

**当前进度**　DNS 托管已完成，生产网站尚未切换。建议用裸域作为主站，等新站登录和核心功能验收通过后，再开启旧站永久跳转。

## 1. DNS 托管

- [x] 在 NameSilo 注册 `portraitbase.cc`，将名称服务器切换到 `rene.ns.cloudflare.com` 和 `ursula.ns.cloudflare.com`。
- [x] 确认 Cloudflare 免费计划已激活，Google DNS 和 Cloudflare DNS 都返回新名称服务器。
- [x] 核对并保留根域和 `www` 各 3 条原停放 A 记录，当前均为「仅 DNS」，尚未指向项目。

## 2. 切换前准备

### 2.1 确定切换范围和时间

- [ ] 确认主站用 `https://portraitbase.cc`，`www` 和旧站分别在第 5 节验收通过后开启跳转。
- [ ] 决定是否同步将 Cyber Shot 更名为 PortraitBase，记下网站、Clerk 登录页和 Google 授权页应显示的名称。
- [ ] 对照 [wrangler.jsonc](wrangler.jsonc) 核对线上资源，沿用 `cyber-shot` Worker、D1 `cyber-shot`（`DB`）、R2 `oss`（`BUCKET`）、原对象路径和 `oss.tuntun.site` 图床。
- [ ] 选定低流量切换时段，写明日期、时区、预计登录中断时间和回退负责人。

### 2.2 保存回退所需的配置

把以下记录按日期保存在仓库外，标明对应的生产环境。截图遮住密钥和令牌。

- [ ] 确认能在 Cloudflare 部署和回退 `cyber-shot` Worker，并管理其自定义域名。
- [ ] 确认能在 Cloudflare 管理旧站 `cyber-shot.tuntun.site` 及其子域名的 DNS 记录。
- [ ] 确认能在 Cloudflare 管理新站 `portraitbase.cc` 及其子域名的 DNS 记录。
- [ ] 确认能修改 Clerk Production 实例的主域名和登录地址。
- [ ] 确认能修改现有 Google OAuth 客户端的已授权 JavaScript 来源和重定向 URI。
- [ ] 记录当前线上 Worker 的部署 ID、版本 ID 和自定义域名，确认能找到该版本的回退入口。若旧站随后发布了公告或导出功能，切换前更新这份记录。
- [ ] 导出旧站及 Clerk 相关 DNS 记录，保留主机名、类型、目标值、TTL 和代理状态。
- [ ] 单独保存 `portraitbase.cc` 和 `www` 各 3 条停放 A 记录，标出第 4 节要替换的 6 条记录。
- [ ] 记录 Clerk 生产实例 ID、当前主域、站内登录地址和公钥，确认 Worker 的 `CLERK_SECRET_KEY` 对应同一实例。密钥不写入仓库。
- [ ] 记录 Google Cloud 项目和 OAuth 客户端 ID，保存已授权的 JavaScript 来源、重定向 URI、品牌首页和隐私政策链接。
- [ ] 在回调列表中核对旧地址 `https://clerk.cyber-shot.tuntun.site/v1/oauth_callback`，保留到第 6 节确认稳定。

### 2.3 保存搜索和统计基线

- [ ] 在 Search Console 确认当前账号是旧站 `https://cyber-shot.tuntun.site/` 的已验证所有者。
- [ ] 用同一账号验证新站 `https://portraitbase.cc/` 的所有权，确认能打开两个站点的报告。
- [ ] 下载旧站 [sitemap.xml](https://cyber-shot.tuntun.site/sitemap.xml)，提取每个 `<loc>` 的网址并去重。
- [ ] 切换当天在部署前重新导出旧站网址列表，记录时间和总数。以当天的列表为准，上次的 340 个网址仅供参考。
- [ ] 为每个旧网址生成预期新网址，只替换主机名。按 `/zh`、`/en`、`/ja` 分组统计，留给第 5 节逐条核对。
- [ ] 保存旧站近期的搜索点击量、展示量和热门着陆页，标明统计日期范围。
- [ ] 记录现有 GA4 网站数据流网址和衡量 ID，对照 Worker 的 `GA_MEASUREMENT_ID`，保存同期访问量和 `copy_prompt` 事件数。

### 2.4 准备账号和收藏验收样本

- [ ] 用有历史收藏的普通账号在旧站通过 Google 登录，记下登录前的页面和登录后的回跳地址。
- [ ] 用该账号打开 `/zh/likes`，记录收藏总数和可复查的素材 ID，切换后用同一账号对照。
- [ ] 确认普通账号无法进入 `/admin`，再用已有管理员账号验证能进入后台。

### 2.5 处理浏览器里的提示词草稿和存档

新域名无法读取旧站的 `localStorage`。现有的单份提示词 JSON 导入无法恢复全部存档。

- [ ] 决定是否提供完整迁移。若不提供，在公告中写明哪些内容不会带过去、用户如何逐份保存，跳过以下导出和导入步骤。
- [ ] 按 [存储结构](src/lib/prompt/versions.ts) 确定备份内容，包含当前草稿 `cyber-shot:prompt-builder` 和所有 `cyber-shot:prompt-builder:version:*` 存档，保留版本 ID、名称、创建时间和完整配置。
- [ ] 在旧站上线完整导出，确认下载的备份包含草稿和全部存档，导出后原数据仍可打开。
- [ ] 为新站准备导入功能，明确重复版本和已有草稿的处理方式，避免静默覆盖。
- [ ] 在测试环境重复导入同一份备份，再导入损坏的文件，确认已有草稿和存档不会丢失。
- [ ] 用 1 份草稿和至少 2 个不同存档演练跨域恢复，刷新后逐一核对版本名称、创建时间、素材、手填内容、输出语言和格式。保留样本供第 5 节开启跳转前在新站复测。

### 2.6 通知用户并准备偏好验收

- [ ] 在旧站发布中、英、日三语公告，写明新网址、切换时间、可能需要重新登录，以及如何找回原账号的收藏。
- [ ] 在提示词工具页说明保存步骤和旧站开始自动跳转的时间，提醒用户在存有草稿的原设备、原浏览器中操作。
- [ ] 提醒用户在新站重新选择语言，并到对应语言的隐私页（如 `/zh/privacy`）重新设置统计偏好。旧站关闭统计的选择不会自动带到新域名。
- [ ] 在旧站验证统计开关，确认开启时能看到访问和复制事件。关闭统计并刷新，再访问公开页、复制提示词，应无新增 `page_view` 和 `copy_prompt` 事件。第 5 节开放跳转前在新站复测。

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
