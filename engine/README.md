# 全球字体索引引擎

本地 MCP 原型提供作品字标参考检索、字符覆盖推荐和透明标题生成。参考目录沿用现有项目数据，并新增有来源的字体识别记录。

## 当前数据

- 作品与版本记录按收录进度变化，可用 reference_stats 查看当前数量。
- 有设计或字体出处的参考数量随收录变化，当前值见 reference_stats。
- 24 个归一化的已识别字族。作品版本分别保存，同一字族共用 typefaceKey。
- 每条记录保存具体版本、资料范围、识别状态和字样资源状态。
- 新增资料来自 Typewolf 第 1–3 期字体识别以及字厂的 Devil House 作品集。来源作者提出的疑问和修订保存在记录中。
- 标签推荐使用规则排序。单字 PNG 模式使用现有的实验性轮廓模型。作品专属的高精度生成模型仍待训练和验证。
- 原海报字样、字体文件、训练资源需按具体版本逐条接入。当前目录中的资源状态为 not_imported。

## 运行

基础检索需要 Node.js 18 或更新版本。原生字体生成使用 macOS 的 CoreText，需系统已安装 Swift 编译工具。

在此目录运行

```sh
mkdir -p bin
swiftc -module-cache-path /private/tmp/gfi-swift-cache native-masks.swift -o bin/native-masks
node server.cjs
```

服务器使用 MCP 2025-06-18 的 JSON-RPC 行分隔 STDIO 协议。stdout 只输出协议消息。

可供审核的 Codex 项目配置示例

```toml
[mcp_servers.global_font_index]
command = "node"
args = ["/绝对路径/work/font-engine/server.cjs"]
```

工具包括 reference_stats、search_references、get_reference、recommend_title、inspect_reference_image、extract_reference_samples、register_reference_assets、generate_title。服务尚未注册到用户 Codex 配置，也未对外部署。

## 生成标题

直接用本地字体生成

```json
{"title":"动静等观","local_font":"Songti SC","color":"#dbad59"}
```

根据用户提供的单字透明 PNG 拟合新字

```json
{
  "title":"动静等观",
  "base_font":"Songti SC",
  "samples":{"繁":"/已配置本地目录/繁.png","花":"/已配置本地目录/花.png"}
}
```

结果包括透明 PNG 的本地路径、图片内容和逐字生成方法。轮廓预览分辨率为每字 96 × 96，实验结果需要逐字检查。

通过 reference_id 指定作品时，引擎先查询本地资源绑定。资源齐备后可直接生成，无需用户每次填写样本。使用 GFI_ASSETS_FILE 指定一个 JSON 文件，其键是具体作品版本的 id，值包含 local_font 或 samples 和 base_font。配置本地字体只表示调用者选择了该字体，具体作品用字身份仍需核实。

GFI_LIBRARY_ROOTS 用操作系统的路径分隔符列出允许读取的本地字样目录。默认允许当前项目根目录。GFI_OUTPUT_DIR 控制输出目录，默认 artifacts。GFI_MASK_RENDERER 可指定预编译的本机轮廓读取程序。

## 验证

```sh
node build-catalog.cjs
node --test tests/engine.test.cjs
```

测试覆盖识别存疑记录、同字族跨作品共用、未知作品、字体缺字、字体不存在、PNG 校验、协议错误恢复、实际字体生成和双样本候选生成。生成测试使用系统宋体样本，测量的是流程可执行性。影视海报风格精度需要另行盲测和用户验收。

## 资料来源

- https://www.typewolf.com/blog/fonts-in-popular-culture-identified-vol-1
- https://www.typewolf.com/blog/fonts-in-popular-culture-identified-vol-2
- https://www.typewolf.com/blog/fonts-in-popular-culture-identified-vol-3
- https://pintassilgoprints.com/fonts-in-use/ars-nova-devil-house/
- https://modelcontextprotocol.io/specification/2025-06-18/server/tools
- https://developers.openai.com/codex/mcp

## 批量收录与中文优先

三个板块分别设定 10,000 条作品或版本参考记录的目标。记录数量不等同于已核实的独立字体数量。reference_stats 的 coverage 同时给出作品记录、中文标注、有图片链接、有设计出处、本机资源绑定和精度已验收数量。

collect-references.py 查询公开 Wikidata 元数据。--require-image 优先收集带作品图片链接的条目，--language zh 按来源中的语言属性筛选中文。图片的具体版次、是否含字标、字形分离效果需进一步核实。程序遇到空页会记录该查询已完成，后续可以继续其他来源。

```sh
python3 collect-references.py --category screen --target 10000 --require-image --folder collection-images
python3 collect-references.py --category album --target 10000 --require-image --language zh --folder collection-images
python3 collect-references.py --category novel --target 10000 --require-image --folder collection-images
node build-catalog.cjs
```

每批先保存数据，再原子更新游标。重试或重跑按来源实体去重。运行时 collection 目录是断点缓存，发布数据保存在 data/reference-shards，search-index 提供可搜索的摘要。

references.html 提供三个板块的参考浏览、中文筛选、作品图片链接和出处查看。页面按需加载分片，图片在用户点开时请求原站。

register_reference_assets 可以将本机样本绑定到具体作品版本，后续 generate_title 只需 reference_id 和新标题。目录里的字体身份与本地绑定身份分别记录，防止把测试绑定误当作原作用字识别。

中文补充资料的出处

- https://www.chinawriter.com.cn/n1/2020/1010/c419387-31886586.html
- https://magazine.mplus.org.hk/imaging-cantopop-design-and-performativity-side-b/sc/

采集程序的离线回归测试

```sh
python3 tests/collector_test.py
```

该测试验证中文语言属性、作品图片状态、断点续传，以及网络失败后游标仍可重试。封面字标分离、字体身份确认和作品风格生成精度另需逐条验收。

参考字样本提取与新标题推导

extract_reference_samples 接收海报路径、前景色、背景色和每个原字的归一化框选坐标，输出带透明度的单字 PNG。生成前先检查样本边缘，再调用 generate_title。未提供的字使用实验性轮廓与纹理候选，结果状态为 experimental_candidate。

本机图片文字定位

```sh
swiftc -module-cache-path /private/tmp/gfi-swift-cache native-inspect.swift -o bin/native-inspect
```

inspect_reference_image 接收本地图片绝对路径和参考标题，返回文本区域与候选标题框。复杂艺术字可能返回 needs_manual_selection。macOS Vision 需要能访问本机识别资源的运行环境。识别到文字只用于辅助框选，仍需检查标题内容、样本边缘和字形风格。

### 批量绑定海报字样

`prepare-assets.cjs` 按作品 ID 批量执行“提取单字样本 + 绑定版次”。任务文件使用 `reference_id`，不需要再次输入片名；每个任务提供海报路径、前景/背景色和 1–12 个归一化字框。示例见 `asset-tasks.example.json`。

```bash
node prepare-assets.cjs --manifest asset-tasks.example.json --report artifacts/asset-import-report.json
```

样本绑定后，`generate_title` 可以只传 `reference_id` 和新标题。样本结果仍标记为实验性，发布前需检查边缘、纹理和具体版次。

有公开图片链接的记录可以先批量下载，不需要输入电影名称：

```bash
node download-reference-images.cjs --category screen --limit 50 --out artifacts/reference-images
```

下载报告会保留来源 URL 和 SHA-256，便于复核具体海报版次。下载后的图片再进入 `prepare-assets.cjs` 提取字样。
