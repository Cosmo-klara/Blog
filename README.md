# Astro Theme Pure

一个由 Astro 构建的，轻便简洁、快速强大的博客 & 文档主题。

[![GitHub deployments](https://img.shields.io/github/deployments/cworld1/astro-theme-pure/production?style=flat&logo=vercel&label=vercel)](https://astro-pure.js.org/)
[![NPM Version](https://img.shields.io/npm/v/astro-pure?logo=npm&style=flat)](https://www.npmjs.com/package/astro-pure)
[![GitHub Release](https://img.shields.io/github/v/release/cworld1/astro-theme-pure?include_prereleases&style=flat&label=template)](https://github.com/cworld1/astro-theme-pure/releases)
[![GitHub License](https://img.shields.io/github/license/cworld1/astro-theme-pure?style=flat)](https://github.com/cworld1/astro-theme-pure/blob/main/LICENSE)

![image](./.github/assets/header.webp)
![image](./.github/assets/body.webp)

> [!NOTE]
> 已知问题：1. Head 标签和自定义选项仍在开发中（已经暴露模板直接改）；2. 主题模板 v4.0.5^ CSS 预设被换到 PresetMini。如有任何问题，请及时反馈。

## For self usage (Cosmo)

### 可能需要做的一些开发

- [] 图床
- [] 图像压缩工具: 考虑做一个一键上传图床的工具，上传时压缩后放到图床上
- [] 评论系统：目前的评论系统我禁用了，可能后续会启用？

### 编写 Blog 流程

- 在 `src/content/blog` 目录下创建你需要的 `blog.md/mdx` 文件或者文件夹，如果是文件夹，你的 `md/mdx` 文件需要命名为 `index.md/mdx`。
    > [!NOTE] 文件夹感觉架构出来不太美观，创建时也相对麻烦，用文件夹大概率时为了放图片，或者考虑自己做一个图床？大概还需要做一个图像压缩工具

- 使用 `mdx` 时的可以用到的[组件](https://astro-pure.js.org/docs/integrations/components)


## 简介

查看 [预览 →](https://astro-pure.js.org/)

### :fire: 特性

- [x] :rocket: 快速高性能
- [x] :star: 简单干净的设计
- [x] :iphone: 响应式设计
- [x] :mag: 使用 [pagefind](https://pagefind.app/) 构建的全站搜索
- [x] :world_map: 站点地图和 RSS 订阅
- [x] :spider_web: 友好的 SEO
- [x] :book: 目录（table of contents）
- [x] :framed_picture: 动态为文章生成可供三方媒体预览的分享图像
- [x] :framed_picture: Mediumzoom 图像灯箱

### :package: 组件

主题包含了许多组件，不仅可以在主题中使用，还可以在其他 Astro 项目中使用。

> 其他 Astro 项目使用需要 UnoCSS。更多详情请查阅 [Package README](https://github.com/cworld1/astro-theme-pure/blob/main/packages/pure/README.md#use-with-common-astro-project)。

- 基础组件：`Aside`、`Tabs`、`Timeline`、`Steps`、`Spoiler`...
- 高级组件：`GithubCard`、`LinkPreview`、`Quote`、`QRCode`...

## :white_check_mark: Lighthouse 分数

[![lighthouse-score](./.github/assets/lighthouse-score.png)](https://pagespeed.web.dev/analysis/https-cworld-top/o229zrt5o4?form_factor=mobile&hl=en)

## 文档

[文档](https://astro-pure.js.org/docs) | [展示台](https://github.com/cworld1/astro-theme-pure/issues/10)

## NPM 包

在 NPM 上查看：[astro-theme-pure](https://www.npmjs.com/package/astro-pure)

## 本地开发

环境要求：

- [Node.js](https://nodejs.org/) 22.13+ 和 npm

在仓库根目录安装依赖。npm 工作区会链接本地主题 `packages/pure`。Vercel 使用 Astro 默认构建设置，构建时生成静态页面、图片和 Pagefind 搜索索引。

向 `main` 推送或提交合并请求时，GitHub Actions 会独立运行 `npm run check`。Vercel 同时运行 `npm run build`，不会等待类型检查。仅 `/_astro/` 下带内容哈希的构建文件使用一年浏览器缓存，请勿把固定文件名的资源放入该目录。

克隆存储库：

```shell
git clone https://github.com/Cosmo-klara/Blog.git
cd Blog
```

有用的命令：

```shell
# Install dependencies
npm ci
# Start the dev server
npm run dev
# Check types separately before building
npm run check
# Build the project
npm run build
# Preview (after the build)
npm run preview
# Create a new post
npm run pure -- new
```

## 贡献

为了花更多时间编写代码，减少在空白上纠结的时间，本项目使用代码约定和样式来鼓励一致性。风格一致的代码更容易（且更不容易出错）进行审查、维护和理解。

## 鸣谢

- [Astro Cactus](https://github.com/chrismwilliams/astro-theme-cactus)
- [Astro Resume](https://github.com/srleom/astro-theme-resume)
- [Starlight](https://github.com/withastro/starlight)

Other third party references are on [Docs#Contributions](https://astro-pure.js.org/docs/advanced/about). Appreciate for all open source libraries.

## 许可证

本项目基于 Apache 2.0 许可证。

[![Star History Chart](https://api.star-history.com/svg?repos=cworld1/astro-theme-pure&type=Date)](https://star-history.com/#cworld1/astro-theme-pure&Date)
