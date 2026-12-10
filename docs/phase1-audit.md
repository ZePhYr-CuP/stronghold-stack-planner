# 卫戍协议·战术实验室｜第一阶段技术复审

审计基准：`d24848f42862b0c47b0307cd62b5d5904b211445`。开工前 HEAD 与该基准一致，Git 工作区和暂存区均无用户未提交修改；备份了基线，原模型测试 **12/12**。本次只优化 HTML / CSS / 原生 JavaScript 和独立静态 XHR 实验，不引入 Vue 或任何 HTTP 后端。

## 1. 覆盖率对照

| 口径 | 修改前 | 修改后 | 变化 |
| --- | --- | --- | --- |
| 已使用 | 26 | 46 | +20 |
| 部分使用 | 5 | 5 | 数量不变，构成有变化 |
| 未使用 | 53 | 33 | −20 |
| 总数 | 84 | 84 | 0 |
| 严格覆盖率 | 26/84 = 30.95% | 46/84 = 54.76% | +23.81 个百分点 |
| 宽松覆盖率 | 31/84 = 36.90% | 51/84 = 60.71% | +23.81 个百分点 |

- **新达到「已使用」20 项**：外链 CSS、表格、列表、inline-block、clear、transform、transition、this、构造函数、原型、rest 参数、sort、reduce、Promise、async/await、addEventListener、appendChild、blur 事件、正则表达式校验、XMLHttpRequest。其中「列表」「构造函数」由部分升为已使用，其余 18 项由未使用升为已使用。
- **新达到「部分使用」2 项**：HTTP GET 在 XHR 实验中真实请求静态 JSON，但没有 Flask 路由；名称字段确实有原生校验，但不是 Vue 表单校验。这两项只计宽松覆盖率。
- 原有 3 项部分使用仍是 Node.js、fs、MIME：打包／测试和图片 data URL 不等于 Node 原生 HTTP 文件服务。未把外链 CSS 计到离线产物，实际实现入口为 HTTP 外链版。

## 2. 完整技术对照表（84 项）

| 周次 | 技术名称 | 修改前状态 | 修改后状态 | 文件路径 | 实际用途 | 代码位置 |
| --- | --- | --- | --- | --- | --- | --- |
| 第1、4周 | HTML5 语义化标签 | 已使用 | 已使用 | src/index.html | 工作台、方案区、结果与来源信息 | L6–35 |
| 第1、4周 | 外链 CSS | 未使用 | 已使用 | src/index.html、build.mjs | HTTP 页面加载独立样式；离线入口内嵌 | HTML L5；构建 L13–22；浏览器确认 /web/style.css 生效 |
| 第1、4周 | 图片 | 已使用 | 已使用 | src/index.html、src/app.js、build.mjs | 头像、原图和格内头像 | HTML L22；JS L17–18、L51、L74、L210；构建 L4–5 |
| 第1、4周 | 表格 | 未使用 | 已使用 | src/app.js、src/style.css | 按结算阶段列示盟约、原有区间和状态 | JS L140–172；CSS L28–37 |
| 第1、4周 | 列表 | 部分使用 | 已使用 | src/index.html、src/app.js | 可交互的语义化干员名册 | HTML L16；JS L44–53 的 ul/li/button |
| 第1、4周 | 超链接 | 已使用 | 已使用 | src/index.html、src/lab/index.html | 进入资料实验、返回主页面与来源链接 | 主 HTML L34；实验 L11 |
| 第1、4周 | CSS 变量 | 已使用 | 已使用 | src/style.css、src/app.js | 主题、范围颜色与方向 CSS 角度 | CSS L1–3、L6、L19；JS L72 |
| 第1、4周 | 段落排版 | 已使用 | 已使用 | src/index.html、src/style.css | 地图、结果及方案摘要的说明文字 | HTML L7、L18、L21–22、L32–33；CSS L2、L27 |
| 第5、6周 | CSS 盒模型 | 已使用 | 已使用 | src/style.css | 控制面板与控件边距尺寸 | L2–4、L29–37 |
| 第5、6周 | inline-block | 未使用 | 已使用 | src/style.css、src/app.js | 阶段计数和状态徽标在表格单元格内带间距排版 | CSS L35–36；JS L153–164 |
| 第5、6周 | float | 已使用 | 已使用 | src/style.css、src/app.js | 已部署坐标右浮动 | CSS L5；JS L47–51 |
| 第5、6周 | clear | 未使用 | 已使用 | src/style.css、src/app.js | 含右浮动坐标的名册标题清除自身浮动，避免挤入职业行 | CSS L5、L14–15；JS L47–51 |
| 第5、6周 | overflow | 已使用 | 已使用 | src/style.css | 地图和结果表可横向滚动，校验提示区域预留高度 | L6、L25、L28 |
| 第5、6周 | BFC | 已使用 | 已使用 | src/index.html、src/style.css | 块级地图滚动容器形成独立格式化上下文 | HTML L19；CSS L6 |
| 第5、6周 | 页头、主体、页脚三段式布局 | 已使用 | 已使用 | src/index.html、src/style.css | 标题、布阵结果、来源三段 | HTML L6–35；CSS L2–3、L7 |
| 第7周 | Flexbox | 已使用 | 已使用 | src/style.css | 页头、按钮、图例及窄屏 | L2–3、L6–8 |
| 第7周 | CSS Grid | 已使用 | 已使用 | src/style.css、src/app.js | 三栏、九列地图与方案区 | CSS L3、L5–6、L21；JS L195–209 |
| 第7周 | object-fit | 已使用 | 已使用 | src/style.css | 头像裁切和原图等比例展示 | L5–7 |
| 第7周 | transform | 未使用 | 已使用 | src/style.css、src/app.js | 只旋转方向箭头，四方向与模型一致 | CSS L19；JS L71–74 |
| 第7周 | transition | 未使用 | 已使用 | src/style.css、src/app.js | 选中、徽标与箭头的短过渡；范围出现淡入，可关闭动效 | CSS L16–19、L39；JS L65、L71–74 |
| 第7周 | z-index | 已使用 | 已使用 | src/style.css、src/app.js | 攻击范围、选中轮廓、前方虚线叠层 | CSS L6；JS L60–74 |
| 第8周 | 变量 | 已使用 | 已使用 | src/app.js | 保存当前阵型、朝向和拖放状态 | L2–16 |
| 第8周 | 条件判断 | 已使用 | 已使用 | src/model.js | 是否合法放置、交换和八人限制 | L5–10、L18–26 |
| 第8周 | 循环 | 已使用 | 已使用 | src/app.js、src/model.js | 地图格渲染和每阶段盟约计算 | JS L62–75、L195–209；模型 L40–63 |
| 第8周 | 函数 | 已使用 | 已使用 | src/app.js、src/model.js | 界面调用独立移动与叠层函数 | JS L29–38、L131–140；模型 L18–26、L38–67 |
| 第8周 | 对象 | 已使用 | 已使用 | src/app.js、src/model.js | 阵型、计算分组和贡献行 | JS L14；模型 L24–26、L42–45、L59–66 |
| 第8周 | this | 未使用 | 已使用 | src/presentation.js、src/app.js | 方案摘要实例方法读取自己的阵型与干员索引 | 模型外助手 L33–46；调用 L107 |
| 第8周 | 构造函数 | 部分使用 | 已使用 | src/presentation.js、src/app.js | 每次渲染实例化 PlanPreview，显示当前阵型概要 | 助手 L33–36；调用 L107 |
| 第8周 | 原型 | 未使用 | 已使用 | src/presentation.js、src/app.js | 实例实际调用共享的摘要方法 | 助手 L37–47；调用 L107 |
| 第8周 | 闭包 | 已使用 | 已使用 | src/app.js | IIFE 的事件回调读取局部干员和格坐标 | L1、L14、L47–49、L195–209、L241 |
| 第8周 | rest 参数 | 未使用 | 已使用 | src/app.js | 一次渲染多条阵型名称校验消息 | L114–126、L228 |
| 第8周 | map | 已使用 | 已使用 | src/app.js、src/model.js | 配置索引、攻击格投影、方向摘要 | JS L3、L60、L111；模型 L14–16 |
| 第8周 | filter | 已使用 | 已使用 | src/app.js、src/model.js | 名册联合筛选、截断越界格子 | JS L40–43；模型 L14–16 |
| 第8周 | sort | 未使用 | 已使用 | src/presentation.js、src/app.js | 在复制的名单上按名称或职业排序 | 助手 L3–10；JS L40–53、L212 |
| 第8周 | reduce | 未使用 | 已使用 | src/presentation.js、src/app.js | 按阶段统计计算结果条目；不在阶段之间合计层数 | 助手 L12–20；JS L140、L151–156 |
| 第8周 | Promise | 未使用 | 已使用 | src/lab/xhr-lab.js | 封装和实际调用同源 XHR，请求成功解析或拒绝 | L5–26、L28、L39–48、L65–70 |
| 第8周 | async/await | 未使用 | 已使用 | src/lab/xhr-lab.js | 点击后等待请求结果并用 try/catch 显示错误、允许重试 | L39–51、L61–70 |
| 第9周 | addEventListener | 未使用 | 已使用 | src/app.js、src/lab/xhr-lab.js | 点击、拖放、搜索、筛选、失焦和加载都接到真实处理器 | 主 JS L19、L188–212、L220–238；实验 L39 |
| 第9周 | createElement | 已使用 | 已使用 | src/app.js、src/lab/xhr-lab.js | 头像、格子、表格、资料节点动态创建 | 主 JS L17–19、L44–53、L141–172；实验 L53–59 |
| 第9周 | appendChild | 未使用 | 已使用 | src/app.js、src/lab/xhr-lab.js | 将 li/button 放入批量名册片段；实验页插入真实资料 | 主 JS L44–53；实验 L55–61 |
| 第9周 | input 事件 | 已使用 | 已使用 | src/app.js | 即时搜索与名称提示刷新 | L211、L221 |
| 第9周 | blur 事件 | 未使用 | 已使用 | src/app.js | 名称失焦即校验；有效和无效反馈分开 | L114–129、L220 |
| 第9周 | 正则表达式校验 | 未使用 | 已使用 | src/presentation.js、src/app.js | 校验方案名字符和长度，反馈多项错误 | 助手 L22–31；主 JS L117–129、L220–228 |
| 第9周 | XMLHttpRequest | 未使用 | 已使用 | src/lab/xhr-lab.js、src/lab/field-notes.json | HTTP 静态同源实读地图资料，判断状态并渲染 | 实验 JS L5–26、L39–66；浏览器成功读取 4 条 |
| 第9周 | JSON 数据处理 | 已使用 | 已使用 | build.mjs、src/app.js、src/lab/xhr-lab.js | 静态配置、旧阵型保存恢复和异步资料解析 | 构建 L2–10；主 JS L16、L224；实验 L15–18 |
| 第10周 | v-for | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第10周 | v-show | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第10周 | 事件绑定 | 未使用 | 未使用 | — | 主页面用原生事件；无 Vue v-on 或 @。 | — |
| 第10周 | 动态绑定 | 未使用 | 未使用 | — | 主页面用 className、setAttribute 和 CSS 自定义属性；无 Vue v-bind。 | — |
| 第10周 | 生命周期 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第10周 | 定时器 | 未使用 | 未使用 | — | XHR 的 timeout 是请求超时设置，不是页面 JS 定时器。 | — |
| 第11周 | Vite | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第11周 | Vue Router | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第11周 | Pinia | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第11周 | Axios | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第11周 | Element Plus | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第11周 | 组件通信 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第11周 | 路由参数 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第11周 | 路由守卫 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第11周 | 表单校验 | 未使用 | 部分使用 | src/index.html、src/app.js、src/presentation.js | 名称字段在失焦与保存时实际校验；没有 Vue 表单 | HTML L28–29；主 JS L117–129、L220–235；助手 L22–31 |
| 第11周 | localStorage | 已使用 | 已使用 | src/app.js、src/model.js | 旧阵型键与载荷不变；名称单独保存 | JS L5–6、L16、L213–235；模型 L28–36 |
| 第3周 | Python | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第3周 | Flask | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第3周 | Jinja | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第3周 | HTTP GET | 未使用 | 部分使用 | src/lab/xhr-lab.js | 显式 GET 静态 JSON，并消费响应；没有 Flask GET 路由 | L5–16、L24、L48；第 3 周 Flask 入口仍空缺 |
| 第3周 | HTTP POST | 未使用 | 未使用 | — | 实验只发 GET；无 POST 客户端或后端。 | — |
| 第3周 | 普通表单编码 | 未使用 | 未使用 | — | 没有提交或解析 urlencoded 请求。 | — |
| 第3周 | multipart/form-data | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第3周 | 文件上传 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第3周 | 模板渲染 | 未使用 | 未使用 | — | build.mjs 静态内联，不是 Flask 服务端模板。 | — |
| 第12周 | Node.js | 部分使用 | 部分使用 | build.mjs、tests/model.test.cjs | 打包与测试实际运行；仍不是后端 | 构建 L1–23；测试 L1–3 |
| 第12周 | 原生 http | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | fs | 部分使用 | 部分使用 | build.mjs、tests/model.test.cjs | 读写产物和复制实验资源；不做服务器文件管理 | 构建 L1、L15–23；测试 L65–69 |
| 第12周 | path | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | url | 未使用 | 未使用 | — | 实验页使用同源相对 URL；未使用 Node URL API。 | — |
| 第12周 | 目录树 JSON | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | 路径校验 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | MIME | 部分使用 | 部分使用 | build.mjs、src/app.js | 内嵌 WebP 的 data URL 由浏览器实际加载；无 HTTP 内容类型映射 | 构建 L4–5；JS L18、L210 |
| 第12周 | 文件流 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | 404 处理 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | 405 处理 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | 500 处理 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | Vue 递归组件 | 未使用 | 未使用 | — | 本阶段未接入，保留为后续项。 | — |
| 第12周 | hash 状态恢复 | 未使用 | 未使用 | — | 阵型仍通过 localStorage 键恢复，未读写 URL hash。 | — |

## 3. 新增与修改文件

| 文件 | 改动与实际用途 |
| --- | --- |
| `src/index.html` | 真正的独立样式链接；名册 ul，职业／排序筛选，阵型名称与摘要，实验页入口。 |
| `src/style.css` | 列表、浮动隔离、表格与横向滚动、可减少的短过渡；方向箭头用 CSS 旋转，不触碰范围计算。 |
| `src/app.js` | 真实事件监听、名册批量 DOM 插入、方案名校验、分阶段结果表和方案摘要；旧阵型存储不变。 |
| `src/presentation.js` | 复制后排序、按阶段 reduce 计数、名称规则，以及使用 this 和 prototype 的摘要实例。 |
| `src/lab/index.html`、`lab.css`、`xhr-lab.js`、`field-notes.json` | 独立的资料读取页和实际请求的数据。可处理状态码、网络、超时、无效 JSON 和失败后重试。 |
| `build.mjs`、`dist/index.html`、`dist/web/*`、`dist/lab/*` | 构建离线单页、外链样式版与静态实验页。网页构建产物是源码的同版本副本。 |
| `tests/presentation.test.cjs`、`tests/xhr-lab.test.cjs` | 各新增 6 个回归用例。原 `tests/model.test.cjs` 未改。 |
| `README.md`、`docs/phase1-audit.md` | 运行方式、阶段验收与逐项审计。 |

`src/model.js`、`src/data/`、`src/media/` 和原测试与基准逐字节不变。现有阵型继续通过 `sweep-field02-eight-v1` 保存 `{map, plan}`，名称只写 `sweep-field02-eight-v1-name`。无效名称不会阻止原有阵型保存，也不会覆盖原有有效名称。

## 4. 验证记录

- 修改前：`node --test tests/model.test.cjs` **12/12**。
- 修改后：原测试仍 **12/12**；`node --test tests/*.test.cjs` 合计 **24/24**。新增测试含不可变排序输入、使用实际模型结果的独立计数、正则与多错误、构造函数摘要、兼容旧载荷、双构建入口、XHR 解析与失败重试。
- Chrome 实测：原 8 人存档无迁移恢复；名称排序、搜索及盟约/职业联合筛选；拖动互换、转向、范围开关；各阶段结果表（验证莱塔尼亚本回合区间仍是 +3 至 +35）；名称失焦双错误，修正后一键保存，刷新同时恢复名称与阵型；HTTP 外链样式与图片正常；从主页面进入独立实验、实读静态 JSON 的 4 条资料并重新加载。
- 失败状态、超时和不合规 JSON 由自动测试注入并验证；没有把这些测试算作线上故障实测。离线主入口的依赖检查与浏览器交互验证相互独立。

## 5. 运行与演示

1. **离线主 Demo**：解压后双击 `dist/index.html`，或直接双击单页附件。图像、脚本和核心数据均内嵌，无联网依赖。存档仍遵循浏览器对当前地址／本地文件的存储限制。
2. **在线、外链 CSS 与 XHR**：在项目根目录运行 `node build.mjs`。可用已安装的静态服务器服务 `dist`，例如 `python -m http.server 8000 --bind 127.0.0.1 --directory dist`。打开 `http://127.0.0.1:8000/web/`，从页脚进入「原生数据加载演示」并点「加载资料」。也可直接进 `/lab/index.html`。XHR 页需要 HTTP(S)，`file://` 下会显示说明。该静态服务器只是开发预览，不是课程 Python/Flask 功能。
3. **查看源工程外链行为**：先构建，再以项目根目录为静态根，打开 `/src/`。这里的 HTML 直接引用 `src/style.css`，核心配置仍是从构建生成的静态脚本获得，不通过 XHR 改写。
4. **答辩顺序**：先加载主页面，演示排序、拖放和原有结算，再展示表格统计与方案名称的错误提示／恢复；最后用独立页面点击真实 XHR，展示网络面板和出现在页内的资料。

## 6. 仍未覆盖（33 项）

- 第10周：v-for、v-show、事件绑定、动态绑定、生命周期、定时器。
- 第11周：Vite、Vue Router、Pinia、Axios、Element Plus、组件通信、路由参数、路由守卫。
- 第3周：Python、Flask、Jinja、HTTP POST、普通表单编码、multipart/form-data、文件上传、模板渲染。
- 第12周：原生 http、path、url、目录树 JSON、路径校验、文件流、404 处理、405 处理、500 处理、Vue 递归组件、hash 状态恢复。

部分覆盖（5 项）：HTTP GET、表单校验、Node.js、fs、MIME。后续建议先做 **独立 Flask 登记与上传**，再做 **Node 原生 HTTP 只读目录和文件预览**，最后用 **Vue 工程化资料页** 接入接口。原生布阵与结算保留为离线基线。

