# 第二阶段｜战术方案共享中心

## Windows 快速启动（无需答辩现场联网）
1. 先在电脑安装 **Node.js 22.12+** 和 **64 位 Python 3.12（带 py 启动器）**。解压压缩包。
2. 双击 `Start-Windows.cmd`。交付包有前端构建产物和 Windows x64 / Python 3.12 专用 wheel，启动脚本会在需要时用本地 wheel 安装 Flask。不要关闭这个命令窗口。
3. 打开 `http://127.0.0.1:3000/library/`。原生布阵是 `http://127.0.0.1:3000/demo/`，Flask 投稿室是 `http://127.0.0.1:5000/submit`。只绑定本机。旧离线入口依然是双击 `dist/index.html`。
4. 资料库预置“围墙折线 · 八人演示样例”，含 JSON、地图图像和一页预览 PDF。若删除了样例，可用项目虚拟环境运行 `scripts/seed-demo.py` 恢复，不会重复生成同名样例。

Windows 启动脚本未在 Windows 实机运行；两套服务、预置资料、前端构建及浏览器验收已在开发环境核验。离线 wheel 仅适用于上述系统与版本，Node、Python 安装程序未打包。移动到其他平台或 Python 版本，请在联网时按下方开发说明安装依赖。

## 分开启动和重新构建
- 依赖：`py -3.12 -m venv .venv`，再运行 `.venv\Scripts\python.exe -m pip install -r flask-server/requirements.txt`；Linux/macOS 使用 `python3 -m venv .venv` 和 `.venv/bin/python`。
- Flask：`.venv\Scripts\python.exe flask-server/app.py`。
- Node：`node node-server/server.mjs`；无 Express 或其他运行依赖。
- 前端开发：`npm --prefix frontend ci` 后运行 `npm --prefix frontend run dev`。Vite 开发入口 `http://127.0.0.1:5173/library/`，请求代理到本地 Node。生产构建：`npm --prefix frontend run build`，产物由 Node 直接提供。原生 Demo 的构建命令仍为 `node build.mjs`。
- 可用虚拟环境 Python 运行 `scripts/run-local.py` 一起启动。包内没有虚拟环境和 node_modules。正常情况下，已构建版启动无需 npm。
- 默认固定 3000/5000，避免答辩时链接错位。若必须改端口，给两服务设置 `TACTICAL_NODE_PORT` / `TACTICAL_FLASK_PORT`，Flask 同时设置 `TACTICAL_LIBRARY_URL`，Vue 构建时设置 `VITE_FLASK_PORT`。给独立离线 Demo 的默认共享链接仍使用 3000。两个服务可通过相同的 `TACTICAL_MATERIALS` 指定另一资料根。
- 这是课程本机资料库，不开放其他机器或公网登录；团队分享时可直接发送导出的 JSON 文件。

## 目录与接口
```text
src/ + dist/             原生 Demo 和新增导入导出；dist/index.html 可独立打开
frontend/                Vue 源码、依赖锁、Vite、组合式组件；dist 为已构建网页
flask-server/            两步投稿、模板和上传校验
node-server/             原生 HTTP 只读服务和 API 测试
protocol/                共享方案的字符集校验数据
shared-materials/       预置样例与本地资料；只有 Flask 写入
fixtures/                可直接导入的八人 JSON
scripts/                 启动、样例、集成测试脚本
docs/                    第一阶段复审、第二阶段接口与交付文档
```

详细交换 JSON、文件格式、目录约定和 API 见 [phase2-api.md](phase2-api.md)。旧的 `sweep-field02-eight-v1` 与 `-name` 键仍然兼容；导入预览或拒绝无效文件都不会写本地阵型。应用后只有主动点「保存方案」才会覆盖持久化阵型。同一个浏览器内，不同地址／端口仍是不同存储作用域；跨地址迁移请用导出导入。

## 第 3、11、12 周证据

| 周次 | 技术 | 代码位置及使用 |
|---|---|---|
| 3 | Python、Flask、Jinja、GET、模板渲染 | `flask-server/app.py:57–100,179–186`，实际渲染登记页、上传页与成功回执；模板在 `flask-server/templates/`。 |
| 3 | POST、urlencoded | `templates/register.html` 的 enctype 和实际表单；`app.py:102–116` 用 request.form 验证并创建草稿。 |
| 3 | multipart、文件上传 | `templates/upload.html` 的 file input；`app.py:118–176` 读取 request.files、校验内容、大小、阵型和上传阶段，并原子发布。 |
| 11 | Vue 3、Vite | `frontend/vite.config.js`；`frontend/src/main.js` 实际建立、构建并挂载 Vue 应用。 |
| 11 | Vue Router、路由参数、路由守卫 | `frontend/src/router.js:8–20`；`views/Detail.vue:7–13` 根据 id 调 API；`views/Draft.vue:21` 保护未保存草稿。 |
| 11 | Pinia、Axios | `frontend/src/store.js` 维护列表、搜索、选项及错误/加载状态，请求 Node 的列表、详情、目录 API。 |
| 11 | Element Plus、表单校验 | `main.js` 注册组件；`views/List.vue` 的搜索、筛选、分页，`views/Draft.vue:5–32` 的 el-form 校验、保存与转交，`views/Detail.vue` 对话框及 `components/MaterialDetail.vue` 附件状态。 |
| 10/11 | v-for、v-show、动态与事件绑定、组件通信 | `views/List.vue:16–25`；`components/MaterialGrid.vue:4–17` prop 接数据、emit 选中；`components/TreeNode.vue:2–15` 递归传递 props 和事件。 |
| 10/11 | 生命周期与定时器 | `views/Home.vue` onMounted 加载；`views/Detail.vue` 卸载取消在途请求；`views/Files.vue:26–27` 清理 hash 监听；`views/Draft.vue:13–22` 草稿提示定时消失，卸载清理。 |
| 11 | localStorage | `frontend/src/state.js:6–16` 和 `store.js`、`views/Draft.vue` 持久化筛选偏好、最近访问和本机草稿。 |
| 12 | Node 原生 HTTP、fs、path、url | `node-server/server.mjs:1–5,25–33,131–178`；HTTP 监听、扫描/读取真实文件、URL 路由、真实路径约束。 |
| 12 | 目录树 JSON、文件流、MIME | `server.mjs:14–19,37–60,97–123,149–160`；递归白名单目录、createReadStream/pipe，提供 JSON / 图像 / PDF 正确类型。 |
| 12 | 404、405/Allow、500 | `server.mjs:148,165–172`；`node-server/server.test.mjs` 实测响应和越界符号链接拒绝。 |
| 12 | Vue 递归目录、hash 恢复 | `components/TreeNode.vue:7–15` 和 `views/Files.vue:8–27`，刷新恢复选中及展开层级，不存在时安全回退。 |

## 测试结果
- 基线 `16825aff45d96a92fece8b3be587857d82277498` 工作区干净，原 **24/24** 通过；`src/model.js`、地图/干员/盟约数据和模型原测试未改。
- 节点测试 **35/35**（原 24 + 方案交换 4 + Node 4 + Vue 状态 3），Flask **5/5**。前端 Vite 生产构建成功。
- **真实 HTTP 集成验证**：Flask GET → urlencoded 登记 → multipart 上传阵型/图片/PDF → Jinja 回执 → Node 列表、目录和文件 → JSON 下载 → 同一浏览器导入校验模块确认八人部署和叠层完全一致。
- **Chrome 实测**：Vue 显示本地真实资料、按干员搜索、详情/下载、递归目录展开、刷新恢复文件选中；空 Vue 草稿显示实际校验错误；原生布阵导入预置文件恢复 8/8、计算含黑键 14/28 并再次真实下载导出文件。Flask POST 和上传全流程是 HTTP 集成与 Flask 测试，不声称每一步在浏览器完整点过。
- 复跑命令：
  ```text
  node --test tests/model.test.cjs tests/presentation.test.cjs tests/xhr-lab.test.cjs tests/share-plan.test.cjs node-server/server.test.mjs frontend/tests/state.test.mjs
  .venv\Scripts\python.exe -m unittest discover -s flask-server -v
  .venv\Scripts\python.exe scripts/integration.py
  ```

## 3–5 分钟答辩
1. **45 秒**：从布阵页导入准备好的八人样例，挪一位干员、转向并计算，导出 JSON。或提前摆好八人。
2. **50 秒**：打开 Flask 投稿室，填名称和说明并勾选已部署的黑键；点击继续，再上传刚导出的 JSON 和图片，展示成功回执。
3. **45 秒**：由回执进 Vue 详情，按名称搜索，打开文件树并刷新，看选中状态恢复；展示可预览的图片和 PDF。PDF 如没有为现场新稿上传，使用预置样例演示。
4. **40 秒**：下载新投稿的 JSON，回布阵导入并应用，核对八人位置、朝向和精锐；打开两种表单 enctype 和 Node 文件流对应源码。
5. 答辩前先启动并试打开三处本地地址。若现场不演示投稿，仍可通过预置样例完成下载、导入和回显。
