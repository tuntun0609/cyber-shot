# PortraitBase 开发与维护

[网站功能导览](../README.md) · [环境变量](#环境变量) · [素材数据](#素材数据) · [命令](#命令) · [部署到 Cloudflare](#部署到-cloudflare)

基于 TanStack Start、Rsbuild、React、TypeScript、Tailwind CSS v4 和 shadcn。由 Cloudflare Workers 在请求时渲染页面并运行服务端函数，图片和前端资源由 Workers Static Assets 提供。

## 开发

使用 Bun 1.4.0 和 Node.js 22.12+。首次运行前，参考 `.env.example` 创建 `.env`，按[环境变量](#环境变量)说明填写配置。

```bash
bun install
bun run db:migrate:local
bun run dev
```

打开[本地首页](http://localhost:3000/zh)。迁移不会导入线上素材，浏览素材前还需准备本地数据。素材图片存放在远程对象存储，通过 `IMAGE_BASE_URL` 读取，并由 Cloudflare Images Transformations 按尺寸和格式自动优化。

### 素材图片

动作参考图采用黑线白底的无五官白模，原图为 `3:4` 竖版（`1152×1536`），缩略图为 `384×512`。人物内部与背景均为纯白，保留动作所需的肢体交叠线和手指分界。部分持物动作保留眼镜或饮料瓶的抽象轮廓。名称、动作提示词、标签和图片路径保存在 D1 的 `catalog_items` 表中。

发型使用自然黑色或深棕发色，早期生成模板和提示词保存在 `content/hairstyles-generation.json`；用于复制的发型提示词、标签、性别和图片路径以 D1 的 `catalog_items` 表为准。

## 语言与译文

- 公开页面使用 `/zh`、`/ja`、`/en` 前缀。分享 `/ja/hair/12` 始终打开日文；只有裸首页 `/` 按手动偏好、浏览器语言、简体中文的顺序选择语言。旧公开链接永久重定向到中文并保留筛选参数。
- 界面文案在 `messages/{zh,ja,en}.json`，由 Paraglide 在构建时编译。单独运行 `bun run i18n` 可生成类型与运行时；不要手改 `src/paraglide/`。
- 素材名称在中文后台的素材编辑页补录译名；共享标签在 `/admin/tags` 集中管理。留空只回退该字段的中文原文，不经英文，也不隐藏素材。筛选按标签 ID 关联，旧中文标签链接仍可用。搜索匹配已录入的各语言名称、标签和原有提示词。
- 编辑已有素材时，在英文或日文下点击「从中文翻译」，后台才会将当前中文名和素材类别发送给 Workers AI（`AI` 绑定，`@cf/google/gemma-4-26b-a4b-it`）。模型按发型、身材或摄影姿势的语境生成一个候选译名；只有采用并保存后才会更新。更换模型不会重译已有素材。不需要 API Key 或数据库迁移。`bun run dev` 下实际翻译需要 Wrangler 已登录并能访问远程 AI，计入该账户的 Workers AI 用量；手动编辑不依赖 AI。
- 素材的日文提示词可在新增或编辑素材时手动填写，也可留空。日语界面的素材卡片和详情优先提供日文；未录入时会说明缺译，并提供英文复制。日文正文也可用于搜索。
- 提示词构建工具仍只输出中英文：无草稿时中文界面默认输出中文，日英界面默认输出英文。已有草稿、手写内容及中英 JSON 格式不变。
- 发布时先将 D1 迁移至 `0008_catalog_japanese_prompt`，再部署 Worker。该迁移仅新增可空的 `prompt_ja` 列，不修改既有提示词，也不自动生成译文。

## 博客

在 `content/blog/` 下创建中文原文 `<slug>.mdx`（slug 使用小写英文、数字和连字符），按需添加 `<slug>.ja.mdx`、`<slug>.en.mdx`。访问 `/<语言>/blog/<slug>` 时，缺译会保留界面语言并注明中文原文；只有真实译本会进入 sitemap 与 `hreflang`。文章列表按日期倒序，无需修改路由或数据库。

```mdx
---
title: 文章标题
description: 在列表和文章开头展示的一句话摘要。
date: '2026-11-30'
---

## 第一个小节

这里写正文。
```

Rsbuild 在构建时编译 MDX。Fumadocs 根据标题生成目录和锚点，正文可直接使用 `<Callout>` 等组件。文章随应用一起发布，Worker 不在运行时读取源文件。

封面和正文图片复用现有对象存储，通过 `https://img.portraitbase.cc` 公开读取，不放入 `public/blog/`。在 frontmatter 中用 `cover` 保存完整、不过期的 HTTPS 原图地址，并用 `coverAlt` 描述图片内容；没有封面时可省略这两个字段。

```yaml
cover: https://img.portraitbase.cc/portraitbase/blog/ai-face-design/cover-b7b648e8.webp
coverAlt: 胶片横排的四张人像，底部标题为「AI 捏脸指南：20 套提示词与参考图」。
```

- 对象 key 按 `portraitbase/blog/<slug>/cover-<内容哈希>.webp` 组织，哈希取文件 SHA-256 前 8 位；换图时生成新 key，不覆盖旧文件。
- 上传前导出压缩后的 WebP；上传时设置 `Content-Type: image/webp` 和 `Cache-Control: public, max-age=31536000, immutable`。本地上传使用 `.env` 中的 `R2_*` 配置。
- 先验证公开地址可访问且内容正确，再修改 MDX。原图和候选封面保存在已忽略的 `outputs/`，不随应用发布。
- 封面组件会按展示尺寸请求 Cloudflare 图片变换，失败时回退原图；文章的 `og:image` 同样使用 `cover` 地址，因此不要填写临时签名链接或带变换参数的地址。
- 正文使用 Markdown 图片语法 `![图片说明](原图地址)`，页面会按栏宽和屏幕像素密度加载转换图。自定义 MDX 卡片从 `@/components/blog/blog-image` 导入 `BlogImage`，用 `card="portrait"` 或 `card="landscape"` 指定竖图或横图。两种写法都支持懒加载和转换失败时回退原图。

## 色彩分析

公开工具位于 `/tools/color`，可从首页、主导航和页脚进入。无需新增环境变量、数据库表或第三方分析服务。

- 支持选择、拖拽、粘贴 JPG / PNG / WebP，单图上限 20 MB、4000 万像素；动态图按浏览器解码的首帧分析。
- 所有处理在浏览器进行，不上传图片、不持久化分析记录；刷新页面后需重新导入。分析在可取消的 Web Worker 中运行，替换图片或参数变化时终止旧任务。
- 浏览器按图片方向解码并绘制到 sRGB Canvas，长边最多 1280 px。使用 CIE Lab D65；全透明像素排除，半透明像素按 alpha 加权。
- 面积色板与有彩色板分别进行确定性 Lab 聚类，默认最多 6 个代表色，可调 3–12 个。有彩色板先筛选 `C* ≥ 12` 的像素再聚类，两组占比均以当前范围内全部有效像素为分母。
- 默认 `C* > 60` 计入高彩度占比。色相分布按 12 个 30° 区间统计；区间不等同于语义上的色相家族。明度百分位以 1 L* 精度计算。
- 通用与人像模式均支持鼠标、触摸和键盘框选局部。全图和局部结果独立保留，人像模式补充观察提示，不自动识别或剔除肤色。
- 双图共享色板数量、彩度阈值和眯眼强度；黑白预览按线性亮度转换，眯眼预览在 400 px 长边上进行预乘 alpha 的重复盒式模糊。
- 常用参数与视图切换固定在顶部工具栏。关键指标优先展示，桌面单图采用左图右数据布局；色彩、明暗和解读按标签切换，双图同步切换视图。
- 支持复制 HEX、下载 PNG 报告与 JSON。导出包含可见图片的全图和已有局部分析、参数与采样信息。JSON 不包含图片字节或临时地址。

颜色聚类、缩小采样和阈值都会影响结果，工具解释测量指标，不提供美感评分。核心数值与透明度、选区、报告结构验证：

```bash
bun test tests/lib/color/analysis.test.ts
```

## 提示词构建

公开工具位于 `/tools/prompt`，可从首页、主导航和页脚进入。只拼接提示词，不调用生图模型，不需要登录、数据库表或环境变量。

- 按人物生图提示词的常见构成分为 17 块，人物外貌在前：参考图、主体、发型、妆容皮肤、服装、配饰、表情视线、姿势、取景、构图、光线、背景、氛围风格、技术参数、画幅、负面词、生成张数。每块都有补充文本框；服装只保留自由填写，不设预选单品。空着的块不输出。
- 「取景」控制景别和机位；「构图」控制人物在画面中的位置、构图手法和留白。例如可组合「偏左」「三分法」「右侧」为标题预留空间，在 JSON 中对应独立的 `composition` 分块。
- 模块目录默认展开：桌面位于右栏「完整提示词」上方，窄屏吸顶在表单上方。滚动时标出当前模块；点击目录会定位并展开对应模块。收起目录不影响表单、提示词或版本存档。
- 「主体」中的年龄可留空，也可直接输入任意非负数（含小数）。「+」「−」在当前年龄上加减 5 岁，不会对齐到 5 的倍数，也不会减到 0 岁以下。文本按所选语言显示年龄，JSON 将 `subject.age` 输出为数字。
- 「生成张数」可指定一次生成 1 至 9 张图片；其他张数可跳过预设，直接写在补充中。
- 发型和姿势可各选一条素材，带入它的中英文提示词，补充文本接在其后。选择器默认按「主体」的性别筛选，已下架素材不可选。
- 选中发型后会在后台准备完整原图，不影响继续编辑。准备好后点击「复制发型图片」即可复制；加载失败可以重试，也可以随时打开原图手动复制。
- 输出支持中文与英文、自然语言与 JSON。自然语言每块一行并带标签；JSON 键名固定英文，值使用当前语言。预设选项和素材提示词随语言切换，补充文本按原样输出，不会翻译。
- 点击「导入 JSON」，可粘贴本页格式的提示词 JSON，核对分块和提示后再替换当前草稿。未提及的字段会清空（包括默认预设）；取消、格式错误或内容为空都不会改动草稿，已存版本不受影响。
- 导入会回填中英文预设。发型和姿势的描述只有唯一匹配在用素材时才会关联原图；无法匹配的文字保留在该块的「补充」。结果切换为 JSON，混合语言或只有画幅、备注等无法判断语言的内容时，沿用当前语言。
- 首次打开或重置表单时，技术参数和负面词均不预选。表单、语言和格式保存在浏览器 localStorage，刷新不丢；保存的素材失效时静默清除。
- 点击「版本存档」可为当前配置命名并保存多个独立版本。恢复版本会替换当前草稿；继续编辑或重置不会改动已存版本。存档只在当前浏览器中可用，清除站点数据后无法找回。
- 预设选项定义在 `src/lib/prompt/fields.ts`，拼接逻辑在 `src/lib/prompt/build.ts`。

```bash
bun test tests/lib/prompt
```

## 环境变量

| 变量                    | 说明                                                                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `IMAGE_BASE_URL`        | 远程素材对象 key 对应的图片域名，如 R2 的 `r2.dev` 地址或自定义域名。该域名需在 Cloudflare 启用 Images Transformations；留空则从站点根路径读取 |
| `GA_MEASUREMENT_ID`     | 可选，GA4 网站数据流的衡量 ID（`G-…`）。配置后默认统计公开页面访问及关键操作；留空时不加载标签。                                               |
| `CLERK_PUBLISHABLE_KEY` | Clerk Publishable Key，开发使用 `pk_test_`，生产使用 `pk_live_`                                                                                |
| `CLERK_SECRET_KEY`      | 同一 Clerk 实例的 Secret Key，仅供服务端使用，生产通过 Worker secret 设置                                                                      |

### 管理方式

- 公开配置（如 `IMAGE_BASE_URL`）写入 `wrangler.jsonc` 的 `vars`，随代码提交；密钥不要写入该文件，用 `bun x wrangler secret put <NAME>` 设置。
- 本地只维护 `.env`（参考 `.env.example`）：`bun run dev` 直接读取，`bun run start` 会先把 `.env` 复制为 `.dev.vars`。`R2_*` 仅供本地脚本使用，不会上传到 Worker。
- 新增变量时：在 `src/lib/env.ts` 的 schema 中加一行，业务代码统一通过 `getEnv()` 读取；修改 `wrangler.jsonc` 后运行 `bun run cf-typegen` 更新 `worker-configuration.d.ts`。
- 每个变量只选一个来源，避免同时在控制台和 `wrangler.jsonc` 中配置。

### Google Analytics 4

1. 在 [Google Analytics](https://analytics.google.com/) 选择 GA4 媒体资源，在「管理 → 数据流」将现有网站数据流的网址更新为 `https://portraitbase.cc`，沿用原衡量 ID。首次配置时再创建数据流。
2. 在该数据流关闭「增强型衡量」（Enhanced measurement）。本站手动上报 `page_view`；关闭自动采集可避免路由跳转重复计数及自动记录搜索词、表单等内容。不要再通过 GTM 或其他渠道安装同一标签。
3. 将数据流详情中的「衡量 ID」填入 `wrangler.jsonc` 的 `vars.GA_MEASUREMENT_ID` 后发布。无需 API 密钥。本地默认留空；开发验证请使用独立测试数据流。
4. 上线后用未关闭统计的浏览器打开首页并点击「发型库」，在 GA「报告 → 实时」中确认两个页面的访问，无需点击确认。筛选发型不应新增页面浏览。后台和登录页不计入统计。访客可以在 `/privacy` 中关闭或重新开启统计；原先已拒绝统计的浏览器仍保持关闭。

行为事件与页面访问使用同一统计开关，不发送提示词、剪贴板内容、图片、文件名或账号标识。

| 事件                       | 触发时机                                           | 自定义参数                                                                                  |
| -------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `copy_prompt`              | 提示词成功写入剪贴板，桌面和移动端口径相同         | `copy_source`：`catalog_card`、`catalog_detail`、`case_gallery`、`prompt_tool`、`lens_tool` |
| `reference_download_click` | 点击素材详情的下载链接，不代表文件已保存           | `image_kind`：`photo`、`skeleton`                                                           |
| `copy_reference_image`     | 提示词工具成功复制发型参考图                       | 无                                                                                          |
| `color_analysis_complete`  | 每张导入图片首次分析成功；调整参数或选区不重复计数 | 无                                                                                          |
| `export_color_report`      | 色彩报告已生成并触发浏览器下载，不代表文件已保存   | `report_format`：`png`、`json`                                                              |

验证时可在测试数据流复制一次提示词，在「实时」中确认出现 `copy_prompt`；关闭统计后再复制，不应新增事件。要比较哪些入口带来实际使用，可在「管理 → 事件」将 `copy_prompt` 和 `export_color_report` 标记为关键事件，再在「着陆页」报告比较各页的会话关键事件率。若要按复制入口、图片类型或报告格式细分，在「管理 → 自定义定义」将对应参数注册为事件范围的自定义维度。

### Clerk 与后台权限

使用独立的 `PortraitBase` Clerk 应用。开发和生产实例均采用 **Public** 注册模式，允许用户自行注册。登录方式由 Clerk 控制台管理，管理员与普通用户使用同一登录流程。新注册用户默认没有后台权限，需要另行授予管理员角色。

首次配置：

1. 复制 `.env.example` 为 `.env`，填写同一开发实例的两个 Clerk key。已安装 Clerk CLI 时，也可以执行 `clerk link --app <application_id>` 和 `clerk env pull --file .env`。
2. 先注册账号，再在 Clerk 控制台的 **Users** 中找到该用户，将 **Public metadata** 设置为 `{"role":"admin"}`。也可以在控制台手动创建账号。不要写入 Unsafe metadata；普通用户不设置 `role`。
3. 启动或重启 `bun run dev`，访问 `/admin`，通过站内 `/sign-in` 页面登录。已有账号但没有 `admin` 角色时会返回首页并提示无权限。

`src/start.ts` 注册 Clerk 请求中间件并保留服务端函数的 CSRF 检查。`CLERK_PUBLISHABLE_KEY` 在服务端运行时读取，通过 Clerk 的 SSR 初始状态传给 `ClerkProvider`，无需构建工具的环境变量前缀；Secret Key 不进入客户端构建产物。

`/admin` 的 `beforeLoad` 检查访问资格。每个后台服务端函数还通过 `adminMiddleware` 独立鉴权，覆盖读取、上传、新建、修改、上下架和删除。每次权限检查都从 Clerk 获取用户当前的 `publicMetadata.role`，不缓存角色，也不使用 session claims 或客户端传入的角色授权。移除角色后的下一次检查即拒绝访问。Clerk 查询失败时不放行。已开始执行的操作和已下载的数据不受撤权追回。管理员账号被封禁或锁定时同样拒绝访问。

主站 Header 提供登录按钮，使用 Clerk 弹窗登录或注册后返回当前页面；登录后显示头像，点击可管理账户或退出登录。后台侧栏也提供账户菜单，无权限提示中可切换账号。前台浏览、复制提示词和图片访问仍公开。

验证权限逻辑与安全回跳：

```bash
bun test ./tests/lib/admin/auth
```

真实登录验收：未登录打开后台应跳到登录页并保留原路径；新注册的普通用户登录后回到首页；管理员能打开后台；保持会话登录、在 Clerk 控制台移除角色后，刷新后台或进行下一次操作应被拒绝。首个管理员角色由项目维护者在 Clerk 控制台授予。

## 素材数据

动作参考图的生成、服装分界清理、验收与入库流程见[动作参考图生成与入库流程](pose-reference-workflow.md)。

发型、身材、动作三类素材存放在 Cloudflare D1（绑定名 `DB`）的 `catalog_items` 表中，用 `category`（`hair`、`body`、`pose`）区分类别，表结构定义在 `src/db/schema.ts`，迁移文件在 `drizzle/`。`content/` 下的 `faces.json` 和 `hairstyles-generation.json` 不是素材数据源：前者的面貌模块暂不启用，后者是生图用的模板数据，站点都不读取。

首页只读取 `catalog_library_counts` 的 `id = 1` 记录，统计已上架的发型和姿势。部署前将 D1 迁移至 `0014_repair_library_counts`，迁移会根据现有素材重新校准计数。

`catalog_items` 的触发器在正常自增插入、删除、变更分类或上下架时增减计数。`max_item_id` 记录素材 ID 的上界，删除时无需回退。插入不超过该上界的 ID 或修改主键时，触发器通过 `catalog_library_totals` 视图重新统计，避免 `REPLACE` 隐式删除旧行造成重复计数。批量导入已有素材建议使用 `ON CONFLICT(id) DO UPDATE`，避免逐行重新统计和级联删除关联数据。

素材由 `/admin` 后台维护，后台写入经过权限与数据校验。也可以直接用 `wrangler d1 execute` 或 Cloudflare 控制台修改；直接写库会绕过应用层校验，仅由表上的 CHECK 和 NOT NULL 约束兜底。

`catalog_items` 的主要字段：

| 字段                    | 说明                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`                    | 自增整数主键，三类素材共用一个序列，用于详情页地址                                                                                                     |
| `name`                  | 中文名称                                                                                                                                               |
| `promptEn` / `promptZh` | 中英文提示词                                                                                                                                           |
| `promptJa`              | 可选日文提示词，未录入时为 `NULL`                                                                                                                      |
| `tags`                  | 标签，JSON 数组文本，用于筛选                                                                                                                          |
| `gender`                | `female`、`male` 或 `any`                                                                                                                              |
| `image` / `thumb`       | 远程对象 key，如 `portraitbase/xxx.webp`                                                                                                               |
| `imageAspectRatio`      | 可选，原图宽高比，如三视图为 `1.5`；不填则按 `4 / 5` 展示                                                                                              |
| `thumbAspectRatio`      | 可选，缩略图有效画面的宽高比；列表据此裁掉原有侧边填充，将完整有效画面居中放入统一的 `4 / 5` 预览框，剩余空间用同图模糊背景铺满；不填则按 `4 / 5` 展示 |
| `skeleton`              | 仅动作类，可选                                                                                                                                         |
| `deprecated`            | 下架标记，默认 `0`，下架时设为 `1`                                                                                                                     |

列表按 `id` 升序展示，已分配的 `id` 不修改、不复用。每条素材有独立页面 `/<类别>/<id>`，类别与 id 不匹配或素材已删除时返回 404。旧的 `h-001` 形式地址已失效。

在后台素材列表选择「下架」会将 `deprecated` 设为 `1`，之后可重新上架。需要永久删除时，可直接在列表选择「删除」或在编辑页选择「删除素材」，无需先下架。确认后，D1 会一并删除该素材的成图案例、译名、标签关联和喜欢记录，无法撤销。标签词条和 R2 图床文件会保留，供其他素材、案例和文章继续使用。

### 成图案例

在 `/admin/hair/<id>` 或 `/admin/pose/<id>` 选择「管理成图案例 → 添加案例」，粘贴本站图床的 PNG、JPG 或 WebP 原图地址，或直接上传本地文件。完整生成提示词选填。案例只属于当前素材，单独保存，不必再点素材的「保存」。

每个素材内同一图片只录一次。不同素材可以使用同一张图，但各自保存提示词和作者，编辑或删除不会影响其他素材，也不会删除图床文件。新案例的 `author_id` 由服务端从创建者的 Clerk 会话取得，仅在后台展示；后续编辑不会更改作者。

添加或编辑案例时可设置「精选优先级」：`0` 是普通案例，正整数是精选，数值越大越靠前。例如 `20` 排在 `10` 前，改回 `0` 即取消精选。同值按案例 ID 从大到小排列。后台列表显示具体数值；访客在同一组案例中看到「精选」角标，看不到数值。排序只影响当前素材，不影响首页。

后台保存新案例时直接标记为已通过（`approved`），同时记录 `reviewed_by`（当前管理员的 Clerk ID）和 `reviewed_at`。编辑提示词或精选优先级不会触发审核或改写审核记录。数据库默认状态为待审核（`pending`），为后续用户投稿预留。

发型和姿势的列表弹窗仅预览素材，不加载案例。「查看完整详情」打开独立详情页，在底部仅展示当前素材已通过的成图；待审核和未通过的案例不公开。

部署前将 D1 迁移至 `0005_case_featured_priority`。`0003_item_owned_cases` 将共享案例按素材拆开，保留图片和提示词；没有作者信息的历史记录仍显示「未记录」。`0004` 将既有后台案例标为已通过，不补填未知的审核人和审核时间。`0005` 新增默认值为 `0` 的优先级，已有案例无需补录，展示顺序不变。

### 相似发现

独立发型、姿势详情页在成图案例后展示最多 4 张同类卡片。列表弹窗、身材和已下架素材不读取推荐。`src/lib/catalog/similarity.ts` 先合并发长别名，再按共同特征、分类内标签频率和发长差异为每条素材保留前 8 个 ID。不会用点赞数打分。

部署前应用 `0015_recommendation_snapshots`。`catalog_recommendation_snapshots` 按主键各存一行（1 发型、2 姿势），`cards` 只存卡片所需字段和性别，译文复用详情页已有词典。D1 触发器随素材变更维护卡片，改名或换缩略图保留原排名。新增、删除、上下架、性别或标签变动会清空对应分类的 `related`，后台保存后主动重算。提示词、译文和点赞变更不更新推荐快照。

迁移或直接批量写入 D1 后，首次未命中缓存的详情请求从该分类的快照行补算排名，按版本条件写回一次。更换算法时需在迁移中将对应分类的 `related` 置空并递增 `revision`。正常请求只在实例缓存未命中时读取一行，无额外写入。后台修改会清理当前实例对应分类的缓存，其他实例最多延迟 5 分钟。推荐不可用时隐藏模块。分类快照接近 D1 单行大小上限前需分片。

## 代码目录

- `src/components/home/` 放首页画廊、素材推荐和搜索结果，`src/components/site/` 放跨页面使用的站点组件。
- `src/components/catalog/browser/` 放素材列表的筛选控件、结果卡片和弹窗导航，`src/lib/catalog/browse/` 放搜索参数、标签分组和计数逻辑。`src/lib/catalog/likes/` 处理点赞及登录回跳。
- `src/components/admin/cases/` 和 `src/lib/admin/cases/` 分别放后台案例表单和业务逻辑，`src/lib/admin/auth/` 集中管理后台访问权限。
- 测试按源码目录组织在 `tests/` 下。D1 和 R2 的本地测试配置放在 `tests/db/`，运行 `bun test ./tests` 可以避开 `outputs/` 里的历史构建副本。

## 路由

- 首页由 `index.tsx` 定义，画廊和精选素材配置在 `src/lib/catalog/home-data.ts`，搜索建议配置在 `src/lib/catalog/home.ts`。
- `/hair`、`/pose`：发型库和姿势库，由 `_catalog/hair.tsx`、`_catalog/pose.tsx` 定义，与弹窗共享 `_catalog/route.tsx` 提供的无路径布局。筛选条件保存在 `g`（性别）、`q`（搜索）、`t`（标签）参数中，姿势页不显示性别筛选。
- `/$category/$id`：由 `$category/$id.tsx` 定义，Worker 在请求时渲染详情；不存在的素材返回 404。
- `/admin` 及其子页面：素材后台，仅 `publicMetadata.role === "admin"` 的用户可访问。
- `/<语言>/sign-in`：Clerk 官方登录组件，访客回到站内公开页面。原有后台登录入口 `/sign-in` 保留，后台回跳仍须鉴权。
- 在 `/hair`、`/pose` 点击素材时，TanStack Router 通过路由掩码显示弹窗，地址栏仍使用独立详情页的地址。直接访问或刷新时打开独立页，关闭弹窗或后退会恢复列表筛选。

## 内容规范

- 只收录成年人，不模仿真实名人和知名角色。
- 不收录裸露或擦边内容，身材素材只用日常着装。
- 预览图统一构图、背景和光线。发型用头肩像，身材用全身像。
- 发型使用无五官中性模特，原图提供正面、侧面、背面三视图，缩略图使用正面视角；提示词描述发型本身，避免混入模特材质与拍摄布局。
- 仅添加已具备实际图片的素材记录，图片文件与数据一起入库。

## 命令

```bash
bun test ./tests   # 运行 tests/ 下的全部测试
bun run check      # Ultracite / Biome 检查
bun run fix        # 自动修复格式和检查问题
bun run typecheck  # TypeScript 检查
bun run build     # 生产构建
bun run start     # 在 Wrangler 中运行已构建的 Worker
bun run deploy    # 构建并发布到 Cloudflare Workers
bun run db:generate        # 根据 src/db/schema.ts 生成迁移
bun run db:migrate:local   # 对本地 D1 应用迁移
bun run db:migrate:remote  # 对远程 D1 应用迁移
```

本地开发（`bun run dev`）通过 Wrangler 的平台代理读取 `.wrangler/state` 下的本地 D1，首次使用前先执行 `bun run db:migrate:local` 并导入素材。

`bun install` 会通过 Lefthook 安装提交前检查。VS Code 默认使用 Biome 扩展格式化。

UI 基于 shadcn（`base-rhea` 风格、`neutral` 基础色、lucide 图标），组件在 `src/components/ui/`。主题由 `next-themes` 管理，支持浅色、深色和跟随系统，颜色变量在 `src/styles/globals.css` 的 `:root` 与 `.dark` 中。新增组件：

```bash
bun x shadcn add button
```

## 部署到 Cloudflare

运行 `bun run build` 生成 `dist/client`（静态资源）和 `dist/server`（SSR）。`wrangler.jsonc` 将未匹配静态资源的请求交给 `worker.mjs`，再由 TanStack Start 处理页面、服务端函数和服务端路由。首次发布前用 `bun x wrangler login` 登录，确认 Worker 名称后运行 `bun run deploy`。

本地用 `bun run start` 验证 Worker；只检查发布打包、不上传时，可在构建后执行 `bun x wrangler deploy --dry-run`。

生产域名 `portraitbase.cc` 绑定到 Worker `portraitbase`。D1 数据库为 `portraitbase`，R2 存储桶为 `oss`。图片对象统一使用 `portraitbase/` 前缀，通过 `https://img.portraitbase.cc` 读取。

从旧环境导入数据时，先将对应图片复制到 R2 的 `portraitbase/` 目录，再应用 `0009_portraitbase_image_keys` 迁移。迁移只更新素材原图、缩略图、骨架图和案例图片的路径，不复制 R2 对象。本地模拟的 R2 与生产桶相互独立。

Clerk 应用已从 `cyber-shot` 更名为 `PortraitBase`，沿用原生产实例。主域名为 `portraitbase.cc`，站内登录地址为 `https://portraitbase.cc/sign-in`，隐私政策地址为 `https://portraitbase.cc/privacy`。生产实例的用户与开发实例独立，首次设置管理员时需在生产实例注册账号并设置 Public metadata 中的 `role`。

生产 `CLERK_PUBLISHABLE_KEY` 配置在 `wrangler.jsonc` 的 `vars` 中，对应的 `CLERK_SECRET_KEY` 通过 Worker secret 保存。更换密钥时运行 `bun x wrangler secret put CLERK_SECRET_KEY`，再执行 `bun run cf-typegen`、构建与部署。不要混用开发和生产实例的密钥。

Google 登录使用 Clerk 生产实例中的自定义 OAuth 凭据。切换前在 Google OAuth 客户端添加新站来源 `https://portraitbase.cc` 和回调地址 `https://clerk.portraitbase.cc/v1/oauth_callback`（以 Clerk 控制台显示为准），保留旧配置直到新站登录验证通过。公开隐私政策位于 `/privacy`，可从网站页脚访问。
