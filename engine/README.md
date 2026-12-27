# 全球字体索引引擎

本地 MCP 原型提供作品字标参考检索、字符覆盖推荐和透明标题生成。参考目录沿用现有项目数据，并新增有来源的字体识别记录。

## 当前数据

- 4,036 条作品与版本记录。
- 54 条有设计或字体出处的参考。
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

工具包括 reference_stats、search_references、get_reference、recommend_title、generate_title。服务尚未注册到用户 Codex 配置，也未对外部署。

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
