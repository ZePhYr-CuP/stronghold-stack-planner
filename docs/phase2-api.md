# 共享中心：数据格式与 API

## 阵型交换文件 v1
UTF-8 JSON，最大 64 KiB；字段白名单：

```json
{"format":"tactical-lab-plan","version":1,"name":"围墙折线 01","map":"m02-field1","plan":{"key":{"x":2,"y":1,"dir":0,"tier":1}}}
```

`plan` 为 1–8 名已部署干员，键来自本地干员库；坐标从 0 开始，`dir` 为 0 东、1 南、2 西、3 北；`tier` 为 0 初始、1 精锐。地图、格位合法性和重复占位按现有规则判定。名称可省略／空，最多 24 字。仅浏览器导入兼容旧版 `{map,plan}` 存档；导出统一生成 v1，Flask 只接收 v1。导入先预览再应用，不自动覆盖已保存的旧存档。

## 两个本地服务
默认 Flask `127.0.0.1:5000`；Node `127.0.0.1:3000`。课堂离线使用；无用户体系，不应暴露到公网。Node 为资料只读服务及页面静态托管，上传只由 Flask 写入。

| 服务 | 方法与路径 | 说明 |
|---|---|---|
| Flask | GET /submit | Jinja 登记页 |
| Flask | POST /materials/register | urlencoded 表单；生成带随机 ID 的草稿，返回上传页 |
| Flask | POST /materials/upload | multipart，字段 id、csrf、plan、image、report；完成发布后 303 |
| Flask | GET /materials/success?id=… | Jinja 回执 |
| Node | GET /api/materials | `{materials: Material[]}`，仅已完成投稿 |
| Node | GET /api/materials/:id | 单条详情；ID 是服务端生成的 32 位小写十六进制 |
| Node | GET /api/tree | `{tree:{id,name,type,children}}`；文件叶含 fileId、size、previewUrl/downloadUrl |
| Node | GET /files/:id/:kind | kind 为 plan/image/report；缺省 plan；`?preview=1` 仅允许图像、PDF 内联 |
| Node | GET /demo/ | 本地原生布阵入口；独立单文件仍可双击 |
| Node | GET /library/ | 构建后的 Vue 前端，hash 路由 |

`Material`：id、name、map、mapName、coreIds、category、tactics、count、submittedAt、files。对外 files 包含种类、受控 URL、文件名和字节数，不暴露物理路径。浏览器错误响应包含简短 error，405 含 Allow，404/500 不暴露内部路径。

## 磁盘协议
`shared-materials/records/<id>/metadata.json` 与固定相对路径 `plans/strategy.json`、`images/map.<ext>`、`reports/analysis.pdf`。metadata 的 files 对象以 kind 为键，每项包含 `filename`（仅文件名）、`size`（字节）。草稿 .drafts 与提交暂存 .staging 不被 Node 扫描；整个目录经原子重命名后才可见。附件使用服务生成的名称，服务按根目录真实路径、ID 与固定槽位读取。
