# PortraitBase

[打开网站](https://portraitbase.cc/zh) · [English](https://portraitbase.cc/en) · [日本語](https://portraitbase.cc/ja) · [创作笔记](https://portraitbase.cc/zh/blog)

PortraitBase 是一个 **AI 人像素材库**。先挑发型和姿势，再搭配服装和光线，把参考图和中英文提示词带到你常用的 AI 生图工具里，生成想要的人像。

不需要准备照片，也无需登录。可以直接在首页搜索「短发」「坐姿」等关键词，或进入[发型库](https://portraitbase.cc/zh/hair)和[姿势库](https://portraitbase.cc/zh/pose)按标签筛选。

[![PortraitBase 首页：搜索发型、姿势或提示词，浏览素材的成图案例](docs/screenshots/home.webp)](https://portraitbase.cc/zh)

## 1. 挑一款发型

比如，想生成一张短发女生在窗边托腮的近景人像。先在[发型库](https://portraitbase.cc/zh/hair)按发长、刘海、分缝和卷度筛选，挑出一款[短发半扎小马尾](https://portraitbase.cc/zh/hair/80)。

三视图能看清正面的齐眉碎刘海、侧面的马尾高度和背面披散的发尾。选好后，可以下载三视图作为生图参考，也可以点「复制中英双语」获取发型描述。

[![短发半扎小马尾的正面、侧面和背面参考图，以及对应的中文提示词和复制按钮](docs/screenshots/hair.webp)](https://portraitbase.cc/zh/hair/80)

## 2. 用线稿选姿势

在[姿势库](https://portraitbase.cc/zh/pose)选中[「近景」](https://portraitbase.cc/zh/pose?t=id%3A72)，可以并排比较头部朝向、手放在哪里，以及画面裁到肩膀还是手臂。线稿省去了五官和服装，方便只看动作。

这次选[屈肘托颊近景](https://portraitbase.cc/zh/pose/46)。如果还有几个动作拿不准，登录后点爱心，就能在[我的喜欢](https://portraitbase.cc/zh/likes)里一起找回来。

[![姿势库按近景筛选，第一排中间是屈肘托颊，旁边是侧倾头肩等不同姿势](docs/screenshots/pose.webp)](https://portraitbase.cc/zh/pose?t=id%3A72)

## 3. 组合人像提示词

打开[提示词构建](https://portraitbase.cc/zh/tools/prompt)，在「发型」和「姿势」里分别选取刚才的素材，再填上浅蓝色衬衫、柔和的侧窗光和 3:4 画幅。右侧会实时拼出完整提示词，没填的模块会自动跳过。

[![提示词构建器：左侧选中短发半扎小马尾和屈肘托颊近景，右侧显示完整的中文提示词](docs/screenshots/prompt.webp)](https://portraitbase.cc/zh/tools/prompt)

## 4. 带到生图工具里生成图片

在「完整提示词」里选择「中文」或「English」，切到「文本」，点击「复制提示词」。预设和素材描述会随语言切换，手写的补充内容保留原文。

把提示词粘贴到你常用的生图工具里。如果工具支持多张参考图，还可以同时添加发型三视图和姿势线稿，注明「发型参考图 1，动作参考图 2」。图片由你选择的工具生成，PortraitBase 本身不生图。

## 色彩分析：对比成图的配色与明暗

把生成的人像拖进[色彩分析](https://portraitbase.cc/zh/tools/color)，查看主色和明暗分布。下图以窗边人像为例，灰米色和蓝灰色占了画面的大半。想单独看衬衫的颜色，直接在图上框选；想比较两版成图，可以同时拖入两张，切换到「感知黑白」比较光影。

图片只在浏览器里处理，不会上传。色板可以复制 HEX 色值，分析结果可以导出为 PNG 报告或 JSON。

[![窗边人像的色彩分析结果：原图、主色占比、Lab 色相与彩度、黑白预览和明度分布](docs/screenshots/color.webp)](https://portraitbase.cc/zh/tools/color)

---

更多示例：[10 款发型提示词](https://portraitbase.cc/zh/blog/hairstyle-prompts) · [20 套面部特征提示词与参考图](https://portraitbase.cc/zh/blog/ai-face-design)

项目文档：[本地开发与部署](docs/development.md) · [动作参考图生成与入库](docs/pose-reference-workflow.md)
