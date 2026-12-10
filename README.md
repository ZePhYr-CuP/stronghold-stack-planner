# 卫戍协议 · 战术实验室
苯人web课程设计，卫戍入脑产物。
-序列Ⅰ（2026-12-02）｜#02 围墙折线・场地 1｜完整赛季名册 · 每队最多八人

## 运行
- 直接双击 `dist/index.html`，在 Chrome 或 Edge 中打开。没有外链运行依赖，图片、样式、数据和脚本已内嵌。
- 点左侧头像，再点部署格，也可拖放。点图中干员后可移动或与另一人交换；右栏调整初始 / 精锐和东南西北、开关范围、撤下。
- 点「保存方案」后，同一浏览器、同一页面地址刷新会恢复。双击离线文件时，若浏览器禁用了 file 页面存储，界面会提示存储未成功。
- 开发：Node 20+，运行 `node build.mjs` 生成离线单页，然后 `node --test tests/model.test.cjs`。不用安装依赖。地图、干员、盟约门槛在 `src/data`，规则纯函数在 `src/model.js`。

## 第一阶段：原生 Web 与独立 XHR 实验
- 名册可联合筛选职业与盟约、按名称或职业排序。地图部署和计算规则未变；结果改为按结算阶段的语义表格。
- 方案名可选，失焦校验，随阵型保存；无效名称不阻止阵型保存，也不会替换旧名称。阵型原键和值的格式不变。
- 运行 `node build.mjs` 后，`dist/index.html` 仍可直接双击离线使用。要演示外链 CSS 或 XHR，可在项目根目录用 `python -m http.server 8000 --bind 127.0.0.1 --directory dist` 打开静态预览，访问 `http://127.0.0.1:8000/web/`，点击页脚「原生数据加载演示」。也可直接打开 `/lab/index.html`。实验页需 HTTP(S)，不会为主地图请求数据。
- 运行 `node --test tests/*.test.cjs` 验证原有和新增用例。Windows 若未展开 glob，可用 `node --test tests/model.test.cjs tests/presentation.test.cjs tests/xhr-lab.test.cjs`。
- 完整变更、逐项覆盖和验收记录见 [第一阶段技术复审](docs/phase1-audit.md)。

## 数据与限制
- [客户端地形](https://raw.githubusercontent.com/Kengxxiao/ArknightsGameData/master/zh_CN/gamedata/levels/activities/act3autochess/level_act3autochess_m02.json)：源数组零基行 1–4、列 2–10；A1 是裁切左上。互动底图和按钮共享逐格数据。4 格围墙具有飞行通行限制，客户端部署标志为 ALL；此裁切没有独立的仅高台可部署格。入口、保护点、禁入、不可部署地面不放人。[游戏斜视原图与裁切参考](https://takina.moe/blog/stronghold-protocol/leithanien)可展开对照，未硬套像素。
- 范围取客户端镜像的 [character_table](https://github.com/Kengxxiao/ArknightsGameData/blob/master/zh_CN/gamedata/excel/character_table.json)、[range_table](https://github.com/Kengxxiao/ArknightsGameData/blob/master/zh_CN/gamedata/excel/range_table.json) 与 [skill_table](https://github.com/Kengxxiao/ArknightsGameData/blob/master/zh_CN/gamedata/excel/skill_table.json)。初始 Ⅰ/Ⅱ 阶按精一，Ⅲ–Ⅵ 阶按精二；精锐按精二。完整名册使用活动表逐卡指定的练度和默认技能；有明确范围的技能可独立预览，暂无明确范围则留空。
- 特质以 [PRTS 干员数据库](https://prts.wiki/w/卫戍协议·规程/PRTS盟约记录/干员数据库) 及 [12 月 2 日调整](https://prts.wiki/w/卫戍协议·规程/更新记录) 为准；[数据镜像活跃门槛](https://github.com/yeyeye613/Arknights-alliance-tool/blob/8b2a4ee4f5bde41c6edc2f27ae4d1b2a5a108b6b/frontend/src/data/covenants.guicheng.json) 与 [盟约报告](https://prts.wiki/w/卫戍协议·规程/PRTS盟约记录/盟约报告) 交叉核对。头像取 [客户端资源镜像](https://github.com/yuanyan3060/ArknightsGameResource/tree/main/avatar)；游戏美术归权利人所有。
- 该 Demo 计算**本方案新增层数**，不追溯历史累计，不引入整备区/联防/策略。按场上不同干员人数判定基础激活，未激活归零。折光在休整期结束时贡献定额；地灵和黑键仅给出已知文本上限，绝不从坐标推算事件。黑键保留初始/精锐 14/28。
- 单场战斗与单次获得独立显示；空弦在进入下一休整期时才取当前正前方一格，独立列示。空弦与前方干员共享同一盟约时，双目标是否重复结算待实测，使用区间，不伪造精确值。
- 每个盟约单独汇总。同口径的区间上界可用于比较，但不承诺所有事件可同时达到。

## 测试
自动测试覆盖裁切、合法格、八人上限、移动换位、旋转、保存数据校验、黑键 14/28、未激活归零、分结算口径、空弦朝向、离线资源。浏览器验证实放八人，移动/交换、转向、范围开关、计算、保存且刷新恢复。

## 第二阶段：战术方案共享中心

入口、Windows 离线启动、开发构建、课程技术代码位置、测试结果及 3–5 分钟演示流程见 [第二阶段交付](docs/phase2-delivery.md)。方案交换格式与 API 见 [接口文档](docs/phase2-api.md)。独立离线主 Demo 仍可双击打开。

## 名册更新：全赛季干员

国服「规程·序列Ⅰ」V3_1_1。包含 144 条预设/特殊棋子、67 条原型替补配置和 76 名自选候选（Ⅴ、Ⅵ各一套配置）；26 个盟约。档案可按来源、职业、等阶及盟约筛选。范围、特质与已知限制见 [名册数据与验证](docs/roster.md)。
