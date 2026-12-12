# 项目任务清单（Task Registry）

> 版本：**v1.17.2** ｜ 更新日期：2026-12-12 ｜ 单一来源：`docs/tasks.md`
> 本文件**仅登记未完成任务**；已交付任务一律归档至 [`docs/tasks-done.md`](./tasks-done.md)（含里程碑索引与验收留痕）。

---

## 未完成任务（Open）

> 优先级：P0 / P1 / P2 / P3；工作量：S（<0.5d）/ M（0.5–2d）/ L（>2d）。

### SEO-4 修复 Pages 自定义域名解析 ｜ P1 ｜ 待域名后台操作

GitHub Pages 仍绑定自定义域名 `github.appti.cn`，但该子域在 DNS 中**不存在**（`appti.cn` 的 A 记录指向 `123.207.17.15`，无 `github` 子域记录），导致 `sutchan.github.io/GitHub_Chinese` 被 301 到不可达地址、站点整体打不开，`sitemap.xml` 与 `robots.txt` 爬虫无法取得。二选一：① 在 `appti.cn` 的 DNS 后台为 `github` 添加 CNAME → `sutchan.github.io`，并开启 Pages 的 HTTPS；② 删除 Pages 自定义域名（`PUT /repos/sutchan/GitHub_Chinese/pages` 置空 `cname`），退回 `https://sutchan.github.io/GitHub_Chinese`。验收：站点 200 可达，`/sitemap.xml` 与 `/robots.txt` 返回的绝对地址与 canonical 一致。代码侧兜底值已对齐 `https://github.appti.cn`（见 `docs/seo-geo.md` §3.2）。域名恢复可达后再把仓库 About 的 `homepage` 字段设为该地址（当前留空，是避免 About 区出现死链）。

### SEO-1 上传仓库社交预览图 ｜ P1 ｜ 待网页操作

把 `docs/assets/social-preview.jpg`（1280×640 / 74.9 KB）上传到 GitHub：仓库 Settings → Social preview → Edit → Upload。GitHub 未提供该设置的 API，只能网页操作。验收：分享仓库链接时卡片显示自定义图。

### SEO-2 创建 Wiki 首个页面 ｜ P1 ｜ 待网页操作

Wiki 已启用（`has_wiki: true`），但 `.wiki.git` 只有在网页端「Create the first page」后才初始化。步骤：打开 `https://github.com/sutchan/GitHub_Chinese/wiki` → Create the first page → 页面标题 `Home` → 粘贴 `docs/wiki/Home.md` 内容 → Save。之后即可 clone wiki 仓库，把 `docs/wiki/` 下另外三页批量推送。

> **2026-11-07 核对（v1.13.31）**：全量扫描 `docs/` 后确认——① 无已完成任务待迁移（v1.13.28 全量代码审查交付已归档至 `tasks-done.md`）；② Open 清单为空，无剩余任务待推进；③ 顺手修正审查模板（`code-review/CHECKLIST.md` / `STANDARDS.md`）中失真的函数行数阈值（100 → 150 有效行）与失效章节号（§5.6/§5.8 → 实况 §13 与 ESLint 配置）。
> **2026-12-04 重构交付（v1.13.35）**：REF-1~REF-8 在分支 `refactor/structural-cleanup` 全量执行完成并已归档至 `tasks-done.md`；方案与实施偏差见 [refactor-plan.md](./refactor-plan.md) §9。最终实测 177 文件 / 14902 行 / 83 模块 / 190.74 KB，178 单测全绿。Open 清单清零。
> **2026-12-04 缺陷修复（T40，未发版）**：修复「脚本导致 GitHub 页面加载不完全」——`translateElement` 改为只改写直接文本节点的 `nodeValue`（不再摘除/回插子元素），隐藏判定换 `Element.checkVisibility()`，容器跳过内容指纹，Trie 部分匹配加 120 字符上限。新增 `tests/element-translator.test.mjs` 8 用例，全量 186 用例全绿，产物 191.36 KB。Open 清单仍为空。
> **2026-12-07 重构交付（T41，未发版）**：参照 `Vercel-cn` 的清单化与校验体系治理词典——分册清单收敛到 `registry.js`，消除 77 处跨分册重复键（去重前后逐键一致），删 `codespaces.js` 与 `misc.js` 门面，新增 `lint:dict` / `lint:i18n` 门禁，版本校验 3 → 7 槽位，修复词典管理台完成率恒 100%。产物 188.47 KB / 82 模块 / 186 单测全绿。Open 清单清零，详见 `tasks-done.md`。
> **2026-12-07 结构重构（T42，未发版）**：用户脚本按「底座→业务→适配→装配」重排依赖方向——解除 `core` 对 `translation-core` 的反向依赖（改钩子注入）、`isPageUnloading` 由 6 处副本收敛为 `core/pageLifecycle` 唯一事实源（另修掉 `perfPanel` 读幽灵全局）、`pageModeDetector` 下沉 `core`、`main/lifecycle` 作为装配根向页面监控与 UI 注入能力、`errorHandler` 拆出 `overflow.js`、删除 `translationCore` 五个零引用转发。产物 192.88 KB / 83 模块 / 186 单测全绿，方案与实施见 `refactor-plan.md` §12。
> **2026-12-08 归属统一与元信息修复（未发版）**：仓库 owner 由 `Tanox` 变为 `sutchan`，全仓 73 处现行链接与元信息统一（`CHANGELOG` 历史条目保留）；顺带修掉仓库 description 中文被终端编码打成 `?`、`layout/robots/sitemap` 兜底值指向已 404 的 `tanox.github.io`；7 条历史 Release 说明改用 `PATCH /releases/{id}` 全部补齐（原「无写入 API」判断有误）。Open 仅剩三条平台无 API 的动作：SEO-1 社交预览图、SEO-2 Wiki 首建、SEO-4 Pages 域名解析。
> **2026-12-08 页面内容翻译交付（T43，v1.14.0）**：新增 `contentTranslator.js`，把 README / 文件页 / Wiki 的 `.markdown-body` 文本节点纳入本地词典替换（代码块、行内代码、链接地址、纯英文长句跳过），面板新增「翻译页面内容」开关；顺带修掉配置持久化从未生效的老问题（扁平键落盘 + 启动未 merge）。产物 200.24 KB / 84 模块 / 189 单测全绿，7 槽位版本一致；口径为「本地词典、全程离线」，不做通用机器翻译。详见 `tasks-done.md`。
> **2026-12-08 个人主页界面字符串补漏（T44，v1.14.1）**：修掉个人主页仍显示英文的三类成因——`/label/` 一刀切跳过（`Button-label` / `p-label` 被连坐）、React 拆文本节点造成的「Contribution 设置」半翻、`aria-hidden` 一律跳过导致贡献日历缩写 `Dec` / `Sun` 停在英文；词典新增 40 条（月份/星期全称与缩写、`Customize your pins`、`Loading` 等），458 → 499 条。真实登录态页面复验通过（tab 栏、置顶区、贡献日历均中文），192 单测全绿，产物 204.54 KB / 84 模块。详见 `tasks-done.md`。
> **2026-12-08 全局导航面板补漏（T45，v1.14.2）**：汉堡菜单 `Home / Feed / All issues / All pull requests / All repositories / Projects / Discussions / Codespaces / Copilot / Explore / Marketplace / MCP registry / Top repositories / Show more` 点开后仍是英文。根因：观察器只盯 `main` 等常规根节点，而弹窗与下拉菜单经 Primer Portal 挂到 `#__primerPortalRoot__`；且触发后被限制在「关键区域」，Portal 不在其列。处置：Portal 根纳入观察（启动绑定 + 回调幂等补绑 + 1s×6 重试）、Portal 有内容时并入关键区域、`owner/repo` 标识符取消部分匹配（修掉 `Tanox/OpenPNR` → `Tanox/打开PNR`）。词典 +7 条 → 506。真实登录态实测菜单全中文，192 单测全绿，产物 209.74 KB。详见 `tasks-done.md`。
> **2026-12-08 头像下拉菜单与贡献图例补漏（T46，v1.14.3）**：头像下拉菜单里 `Settings` / `Copilot settings` / `Appearance` / `Accessibility` / `Try Enterprise` / `Sign out` 等项即便词典有词条也永不翻译，而同一菜单的 `Repositories` / `Stars` 却能翻。根因：id 跳过规则 `/\d+/`、`/-\d+/`、`/_\d+/` 把 React useId 生成的 id（`_r_10_--label`）判成技术标识——同一菜单里 `_r_q_--label`（无数字）能翻、`_r_10_--label`（两位数）不能翻，差异只来自这一条。处置：收紧为 `/-\d+$/`（只跳过以编号结尾的实体 id），构建哈希改由 `/[0-9a-f]{12,}/i` 兜住；补 26 条词条（头像菜单 13 条 + 贡献图图例与活动区 13 条），并修掉 `Organizations` 被 `Organization` 部分匹配成「组织s」。真实登录态实测头像菜单 16 项与图例 7 条全中文，192 单测全绿，产物 211.25 KB。详见 `tasks-done.md`。
> **2026-12-08 统计类动态文案翻译（T47，v1.15.0）**：用户第五张截图，贡献区仍是英文——带变量的句子（`12,894 contributions in the last year`、`Created 338 commits in 21 repositories`、`Created 2 repositories`、`December 2026`、`This contribution was made on Dec 3`）词典无法整串收录，逐词部分匹配只会产出半句。新增 `translation-core/patternTranslations.js`（7 条「正则识别 + 变量回填」规则，位于 Trie 部分匹配之前）与 `elementTranslator.translatePatternWithChildren`（把子树文本拼成整串后整句替换，数字在 span 里也成立；`sr-only` 文本排除、链接与按钮内部不覆盖），另补 4 条词条（`Learn how we count contributions`、`Seeing something unexpected? Take a look at the`、`GitHub profile guide`、`Community`），词典 532 → 536。实测模板句整句中文、页脚与下拉菜单回归正常，199 单测全绿，产物 219.91 KB / 85 模块。详见 `tasks-done.md`。
> **2026-12-08 仓库列表页补漏（T48，v1.16.0）**：用户第六张截图，仓库列表页仍有英文与半翻——搜索框提示 `Find a repository…`（写在 `placeholder` 属性里，整条元素翻译链路都碰不到）、筛选按钮 `Type` / `Language` / `Sort`、带变量的 `Updated 7 minutes ago`、被部分匹配拆开的 `Starred` →「星标red」、半翻的 `Edit profile`（「编辑 profile」）与 `GNU General Public License v2.0`（「GNU General Public 许可证 v2.0」），以及 `Other` / `Change your avatar` / `MIT License`。处置：新增 `placeholderTranslator.js`（收尾扫 `input[placeholder]` / `textarea[placeholder]`，只改属性值、带标记防重写）；模板新增 `updated-ago` / `updated-just-now` / `relative-time` 三条相对时间规则（秒到年全覆盖），规则表拆到 `patternRules.js` 以守住 200 行；词典 +12 条 → 548 条。同构 DOM 走真实引擎实测全部命中，202 单测全绿，产物 223.98 KB / 87 模块。详见 `tasks-done.md`。

> **2026-12-08 全功能审查与修复（T49，v1.16.1）**：用户要求「审查项目所有功能是否正常」后接「修复所有问题」。审查结论：版本 7 槽位、行数门禁、词典、lint/prettier/tsc、208 单测、userscript 与 Next.js 构建、最近 5 次 CI 全绿、Release 资产可下载。发现并修复 8 类缺陷——① 仓库名被部分匹配拆词（`JD-Auction-Search` → 「JD-Auction-搜索」、`SmartHomeQuote` → 「Smart首页Quote」、仓库名 `Name` → 「名称」），新增 `identifierGuard.js` 统一识别斜杠/连字符/驼峰标识符，元素层面对 `itemprop="name codeRepository"` 直接跳过；② `TypeScript` 被 `Type` 拆成「型Script」，堵住纯字母键的无边界退化匹配；③ 更新行 `Updated <relative-time>` 不翻或「更新d」，补 `div.f6`/`relative-time` 选择器与 `updated-date`/`full-date` 模板，并让整串模板先于逐点匹配；④ 元素缓存死锁（`Previous`/`Achievements` 永不翻），缓存改带文本快照；⑤ `checkVisibility` 的 `checkOpacity` 误杀下拉弹层；⑥ 「按需展开」内容不触发翻译（`mutationAnalyzer` default 恒 false），新增 `elementTextProbe.js` 文本探针；⑦ 词条 548 → 600（语言名自映射 16 条、许可证 3 条、编辑表单 8 条、筛选下拉 10 条、分页与状态 6 条等）；⑧ 版本槽位与文档同步（1.16.0 → 1.16.1）。真实登录态实测 30 个仓库名、语言名原样，更新行与表单文案全中文；208 单测全绿，产物 231.96 KB。详见 `tasks-done.md`。
> **2026-12-08 仓库页顶部菜单补译（T50，v1.16.2）**：用户第八张截图，仓库页 tab 栏 `Code / Issues / Pull requests / Agents / Actions / Projects / Wiki / Security and quality / Insights / Settings` 仍是英文。注入产物实测定位到 4 个具体原因——① `Actions` 词条被写成自映射 `Actions: 'Actions'`，等于没翻；② `Agents`（Copilot 智能体入口）无词条；③ `Security and quality` 没有整串词条，被 Trie 拆成「安全 and quality」；④ 许可证串含连字符，被标识符保护挡住部分匹配（`GPL-2.0 license` 一直英文）。处置：`Actions` → 操作、新增 `Agents` → 智能体与 `Security and quality` → 安全与质量整串；补 `Apache-2.0 license` / `GPL-2.0 license` / `GPL-3.0 license` / `AGPL-3.0 license` / `BSD-3-Clause license` / `MPL-2.0 license` 六条整串，`MIT license` 由既有 `MIT License` 经大小写不敏感查询覆盖（避免重复键）。登录态仓库页实测 14 项菜单与次级标签全部中文（`README` 按惯例保留原文），208 单测全绿，词典 600 → 608，产物 232.41 KB。详见 `tasks-done.md`。

> **2026-12-08 入口按钮可拖动（T51，v1.17.0）**：右下角脚本入口按钮原本固定 `right/bottom`，挡住页面内容也挪不开。新增 `ui/configUI/dragController.js`（84 行）：pointer 事件的按下/移动/抬起三段式拖拽，位移 >4px 才算拖动；位置存 `localStorage`（`github-i18n-floating-button-position`，视口坐标），刷新与切页后恢复；`clampToViewport()` 按实测尺寸夹取并留 8px 边距，拖到屏幕外自动贴边、窗口 resize 再夹一次；触边重算抓取偏移避免回拖「黏住」；拖动结束抑制一次 click，松手不会误开配置面板。`bootstrap.js` 改为先挂载再恢复位置、再绑定拖动，CSS 补 `cursor: grab` / `touch-action: none` / 拖动态关掉 hover 缩放与过渡。新增 `tests/floating-button-drag.test.mjs` 4 用例，212 单测全绿，修好了 `finishPress` 依赖 `getBoundingClientRect` 在无布局环境返回 0 的问题（改取样式值）。真实鼠标拖拽实测：右下角 → (275,174)，越界夹取、刷新恢复、单击开面板、拖动不误触全部通过，产物 238.46 KB。详见 `tasks-done.md`。

> **2026-12-08 根目录清理（T52，未发版）**：用户要求清理根目录冗余文件。用项目自带 `npm run clean:tmp` 清空 `.tmp/`（4.0 MB / 657 项，含 75 个采集工具 `mkdtemp` 残留的 `gh-i18n-ct-*` 目录、178 个 `.log`、87 个调试脚本），删除 `.next/`（66.9 MB 构建缓存）与 `.playwright-cli/`（3 个 9 月旧快照）；另把 IDE 配置目录 `/.codebuddy`、`/.workbuddy` 补进 `.gitignore` 并 `git rm --cached -r .codebuddy`（14 个 memory 文件取消跟踪，本地与历史均保留）。保留 `node_modules`、已入库的 `build/`、`data/` 与唯一的 `GitHub_Chinese.code-workspace`。清理后根目录 15 个目录 + 19 个配置文件，`git status` 干净。详见 `tasks-done.md`。

> **2026-12-08 Pages 部署修复（T53，未发版）**：T52 提交后 CI `deploy-pages` 失败（`tar: ./.workbuddy: File removed before we read it`）。`.workbuddy` 是被 git 跟踪的软链（→ `.codebuddy`），取消 `.codebuddy` 跟踪后 runner 上软链悬空，`upload-pages-artifact` 的 `tar --dereference` 因此 exit 1。已 `git rm --cached .workbuddy` 并在该 job 检出后加 `rm -rf .workbuddy .codebuddy` 防御步骤。详见 `tasks-done.md`。

> **2026-12-09 审查治理（T54，v1.17.1）**：用户要求「审查代码 / 更新文档 / 改进设计」三方面具体成果。前端 + 后端并行审查共识别 25 项问题，落地 12 处低风险改进——修复 autoScroll 序列化闭包导致整批采集 0 文本的严重 bug（补 3 例回归单测）、dictionaryManager 类型守卫、llm-suggest 超时值校验、collect-service 数量上限、dictionary-io 原型键加固（补 1 例）、品牌绿对比度达 WCAG AA、词库管理页窄屏译文可见、预览表空状态、三个兜底页语义地标与不确定态进度、页脚导航与顶栏滚动裁剪。文档侧全量校准版本行与实算指标。216 单测全绿、门禁全过、版本 7 槽位一致。Open 清单仍为三条平台无 API 动作（SEO-1 / SEO-2 / SEO-4），未变化。详见 `tasks-done.md` 与 `CHANGELOG.md` v1.17.1。

> **2026-12-11 菜单与增量触发链路修复（T55，并入 v1.17.1）**：仓库页顶部 tab 全英文未翻。排除词典（608 键全命中）与选择器/跳过规则后，定位三处运行时崩溃：打包剥离 import 不解析 `import as` 别名致 `isPageUnloadingNow` ReferenceError（3 处改回原名导入）、observer 快捷路径数组误作 WeakMap 抛 TypeError（改复用单个 WeakMap）、Text 节点访问 classList 抛错（补 ELEMENT_NODE 守卫）；另补 `characterDataOldValue`、属性权重列表同源配置。新增 `tests/observer-trigger.test.mjs` 3 例，全量 219 单测绿，门禁与产物重建通过。受 GitHub CSP / 混合内容限制，Issues 等页未能浏览器复验；首页菜单别名修复后实测 10/10 全翻。Open 清单仍为三条平台无 API 动作，未变化。详见 `tasks-done.md` 与 `CHANGELOG.md` v1.17.1。

> **2026-12-12 设置页词条补齐（T56，并入 v1.17.1）**：用户四张截图反馈汉堡菜单 / 头像下拉 / 页脚 / Settings 页全英文。词典探针核对前三类词条均已收录，漏翻主因是 T55 链路崩溃；本轮补齐 Settings 侧栏 14 项 + 正文短标题 6 项共 20 条缺失词条。jsdom 复刻菜单结构跑 `translate()`，37/38 命中（`Pages` 保留原文）；两句长说明按离线策略跳过。219 单测绿、词典 628 唯一键、门禁与产物重建通过。受内置浏览器 profile 与 CSP / 混合内容限制，未能真实页面复验。Open 清单仍为三条平台无 API 动作，未变化。详见 `tasks-done.md` 与 `CHANGELOG.md` v1.17.1。

> **2026-12-12 菜单链路回归测试加固（T57，并入 v1.17.1）**：逐项复核截图 1–4 全部菜单词条覆盖，确认均已收录（`MCP registry` 由 explore 分册覆盖，`Pages` 保留原文），未新增词条；撤销一处大小写不敏感跨分册重复键。新增 `tests/menu-structure.test.mjs` 复刻 `<a><span><svg/></span><span>Issues</span></a>` 真实结构，锁定图标 span 不进候选、文本 span 命中词典、图标节点不被摘除；菜单用例增多后拆出独立文件守 200 行门禁。221 单测绿、词典 628 唯一键、长度 / i18n / 版本 7 槽位 / ESLint 通过，产物重建 239.51 KB / 91 模块。受内置浏览器 profile 与 CSP / 混合内容限制，未能真实页面复验。Open 清单仍为三条平台无 API 动作，未变化。详见 `tasks-done.md` 与 `CHANGELOG.md` v1.17.1。

> **2026-12-12 README 精简 / 工作台修复 / 构建警告治理（T58，未发版）**：README 257 → 149 行，合并重复表、压缩冗余段落；工作台 `extractUrls` 逐项 trim 去重并剔除非字符串项，新增 `parse-urls.ts` 纯函数统一提交与计数规则，无合法地址时禁用提交按钮，日志消息统一 trim，补 3 例回归单测；`engines.node` 收紧为 `">=22.22.2 <23"` 消除 Vercel 无界区间告警，`cache-dir` 告警根因在平台侧环境变量、仓库内无法根除。223 单测绿、门禁通过。详见 `tasks-done.md`。

> **2026-12-12 治理文档迁入 .github/（T59，未发版）**：`CODE_OF_CONDUCT.md`、`CONTRIBUTING.md` 由根目录 `git mv` 迁入 `.github/`（保留历史），`SECURITY.md` 本已就位；内部相对链接与外部引用（README / llms.txt / docs/ / wiki）全部同步为 `.github/` 路径，CHANGELOG 历史条目与 seo-geo 基线快照保留原貌。223 单测绿、版本 7 槽位一致。详见 `tasks-done.md`。

> **2026-12-12 全量代码审查与治理（T60，并入 v1.17.2）**：审查后端路由 / 鉴权 / SSRF 防护 / 采集核心 / 浏览器池 / 子进程桥接 / 词典管理 / userscript 翻译与独立服务鉴权。修复性能面板译文条数元素缺失（`stat-texts` 漏配致 UI 漏显）、直连采集服务复用统一 URL 归一化、词条导出委托统一下载入口、两处导出 Blob URL 延迟回收；移除 `data/` 过期历史副本、修正两处注释路径漂移、补 URL 上限回归用例。复核源码 ≤200 行、id 语义化、安全红线无命中。224 单测绿、集成 10 例绿、词典 628 唯一键、版本 7 槽位一致。详见 `tasks-done.md` 与 `CHANGELOG.md` v1.17.2。

---

> 登记格式：`- [ ] **编号** 任务描述 ｜ 优先级 ｜ 状态`。任务完成后从本清单移除，并在 `docs/tasks-done.md` 补一条交付记录。
