<div align="center">

<img src="assets/typography-banner.svg" alt="Global Font Index typography gallery" width="100%">

### 全球字体索引

面向图片与视频创作者的多文字字体搜索、预览与标题设计工具。

[在线体验](https://ethan6287.github.io/global-font-index/) · [字体来源](https://fonts.google.com/) · [项目代码](https://github.com/Ethan6287/global-font-index)

</div>

## 项目介绍

输入自己的标题，比较字体的视觉效果。在线预览提供多文字目录、题材排序和标题编辑，方便创作者探索不同风格。

## 在线预览

[打开字体画廊](https://ethan6287.github.io/global-font-index/)

- 搜索字体名称、风格和题材
- 按文字类别筛选，查看原生文字示例
- 调整字号、字距、颜色和图片背景
- 收藏字体，编辑标题位置与描边，导出 PNG
- 查看字体来源与许可证信息

在线预览由 `gh-pages` 分支提供，目前目录包含 64 款字体。默认分支保留早期静态原型。

## 本地运行

默认分支的静态原型可直接打开 `index.html`，也可在项目目录运行

```bash
python3 -m http.server 8000
```

访问 http://localhost:8000 。

如需运行与在线预览一致的版本，请切换至 `gh-pages` 分支。

## 技术与资源

- HTML、CSS 和原生 JavaScript
- Google Fonts 在线字体
- 浏览器 Canvas 标题渲染与 PNG 导出

字体加载需要网络。不同字体的字符覆盖范围和许可条件各异，使用前请查看字体来源的许可证。上传图片在浏览器本地处理。

## 项目方向

持续扩充文字系统与字体目录，逐步探索中文碑帖风格、影视字标参考和画面辅助标题推荐。
