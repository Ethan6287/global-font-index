<div align="center">

<img src="assets/typography-banner.svg" alt="Global Font Index typography gallery" width="100%">

### 全球字体索引

面向图片与视频创作者的多文字字体搜索、预览与标题设计工具。

[AI 自动匹配](https://ethan6287.github.io/global-font-index/#autoMatch) · [推导新字](https://ethan6287.github.io/global-font-index/#glyphInference) · [字体画廊](https://ethan6287.github.io/global-font-index/#gallery)

</div>

## 项目介绍

导入图片或视频，输入标题，挑选适合画面的字体和排版方案，再进编辑器调整并导出。也可用喜欢的字体或参考字样推导新字。

## 在线预览

| 精选板块 | 字体数 |
| --- | ---: |
| [音乐专辑封面](https://ethan6287.github.io/global-font-index/#album-covers) | 33 |
| [小说封面](https://ethan6287.github.io/global-font-index/#novel-covers) | 35 |
| [影视剧名](https://ethan6287.github.io/global-font-index/#screen-titles) | 36 |

三个板块共 104 款精选字体，按字体家族去重。作品案例标注设计来源或版次，推荐字样用于创作预览。

- 搜索字体名称、风格和题材
- 按文字类别筛选，查看原生文字示例
- 调整字号、字距、颜色和图片背景
- 收藏字体，编辑标题位置与描边，导出 PNG
- 查看字体来源与许可证信息

在线预览由 `gh-pages` 分支提供，当前字体画廊收录 420 款。默认分支保留早期静态原型。

[推导新字](https://ethan6287.github.io/global-font-index/#glyphInference) 支持选参考字体或导入单字透明 PNG。未见过的字会生成待复核的候选，可导出透明 PNG。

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

字体加载需要网络。不同字体的字符覆盖范围和许可条件各异，使用前请查看字体来源的许可证。导入的图片、视频和参考字样在浏览器本地处理。画面识别首次运行需下载模型。

## 项目方向

持续扩充文字系统与字体目录，逐步探索中文碑帖风格、影视字标参考和画面辅助标题推荐。
