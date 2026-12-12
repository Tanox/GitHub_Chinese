# Changelog
## [1.17.2] - 2026-12-12

### Fixed（代码审查发现的缺陷修复）
- **性能监控面板译文条数未渲染（UI 缺失）**：`src/userscript/ui/components/perfPanel.js` 更新统计时读取 `github-i18n-stat-texts` 元素，但创建统计项数组时漏配该 id，导致 `textsTranslated`（译文条数）在面板上恒为 `null`、从不显示。补入「译文条」统计项，与数据源字段对齐；面板导出的 Blob URL 改为延迟到下一个任务回收，避免 `click()` 后立即回收在部分浏览器取消下载。
- **直连采集服务绕过统一 URL 归一化**：`server/collect-service/index.js` 的 `/api/batch-collect` 此前仅判断数量上限，未复用 `extractUrls`（逐项 trim、剔除非字符串 / 空串、去重、上限 20）。直连服务现与 Next 路由走同一套入口校验：非法项不启动浏览器，错误仍以 SSE `error`（code=3001）返回，避免超量请求放大 CPU 与 SSE 输出。
- **词条导出复用统一下载入口**：`src/components/data-center/download-terms.ts` 原先自带一份 Blob 下载与 URL 回收逻辑，改为委托 `@/lib/download-json` 统一入口，消除重复实现；下载 URL 同样延迟回收。

### Changed（冗余清理与注释校准）
- **移除过期历史副本**：`data/collect-history.json` 为旧副本，权威历史件是 `docs/collect-history.json`；旧副本 3 条记录的时间戳全部被权威件覆盖、无独有数据、无代码引用，已从版本控制移除。
- **注释路径漂移修正**：`src/lib/project-metrics.ts` 与 `scripts/collect-history.cjs` 注释中写的 `data/collect-history.json` 与实际路径不符，改为 `docs/collect-history.json`。
- **补充回归用例**：`tests/request-body.test.mjs` 新增 URL 数量上限用例（超过 20 个时拒绝并提示数量），与入口前置拦截契约对齐。

### Verified（全量门禁）
- 224 单测全绿（基线 223 + 上限用例 1）；集成测试 10 例全绿（真实起服务校验 `/api/collect`、`/api/batch-collect`、`/api/dictionary/suggest` 与 5 个页面 axe）；词典 628 唯一键、翻译抽样 18 条通过；lint / typecheck / 长度门禁 / Next 生产构建 / 产物 validate 3 例 / 版本 7 槽位一致全部通过。

## [1.17.1] - 2026-12-09

### Fixed（代码审查发现的缺陷修复）
- **仓库设置页侧栏与正文短词条补齐**：用户反馈 Settings 页顶部 tab、左侧设置侧栏（General / Collaborators / Moderation / Rulesets / Branches / Tags / Webhooks / Planning / Environments / Pages / Advanced Security / Deploy keys / Secrets and variables / GitHub Apps）与正文短标题（Rename / Template repository / Releases / Enable release immutability / Social preview / Download template）未翻。词典探针核对：汉堡菜单 / 头像下拉 / 页脚词条均已收录，漏翻主因是上一轮链路崩溃（见下条）；本轮补齐设置页 20 条缺失短词条。jsdom 复刻菜单结构跑翻译链路，37/38 命中（`Pages` 作为 GitHub Pages 专有名词有意保留原文）；两句长说明文案按离线词典策略跳过，不逐条收录。
- **仓库页菜单与增量翻译触发链路崩溃（严重）**：自定义打包按行剥离 `import` 时不解析 `import { x as y }` 别名，3 个卸载状态 getter 引用未声明的 `isPageUnloadingNow`，首屏初始化在缓存预热阶段抛 `ReferenceError` 被静默吞掉，后续定时器 / getter 反复报错；改为直接导入原名 `isPageUnloading`。observer 快捷路径把数组当 WeakMap 传给 `isElementImportant`（数组无 `.has` 抛 `TypeError`），小批量变更永不触发翻译；改为复用单个 `WeakMap`。`isElementImportant` 未判节点类型，characterData 变更的 Text 节点访问 `classList` 抛错，补 `ELEMENT_NODE` 守卫。observer 配置补 `characterDataOldValue` 以读取文本旧值；属性触发权重列表与 observer filter 同源读取配置。新增 `tests/observer-trigger.test.mjs` 3 用例。
- **菜单结构回归测试加固**：新增 `tests/menu-structure.test.mjs`，复刻汉堡菜单 / 头像下拉 / 仓库 tab 的真实 DOM 结构（`<a><span><svg/></span><span>Issues</span></a>`），锁定图标 span 不进入候选、文本 span 命中词典且图标节点不被摘除或替换；覆盖下拉菜单 `Profile` / `Pull requests` 词条命中。
- **采集整批 0 文本（严重）**：`src/lib/page-navigation.js` 的 `autoScroll` 在 `page.evaluate` 回调里直接引用 Node 侧模块常量 `SCROLL_PAUSE_MS` / `SCROLL_STEPS`；回调被序列化进浏览器上下文后变量不存在、抛 `ReferenceError`，异常沿采集链路冒泡，使每个 URL 都被记为 `FETCH_FAILED`。改为新增 `pauseMs` 选项，两个依赖值全部经 `evaluate` 参数显式传入。新增 `tests/auto-scroll-evaluate.test.mjs`（3 用例：静态层断言回调源码不含闭包常量、行为层用 `node:vm` 隔离沙箱复现滚动、防护层反证旧写法必抛错）。
- 词典健壮性：`translation-core/dictionaryManager.js` 的 `updateDictionary` 补 `typeof value === 'string'` 守卫（与同文件 `init()` 对齐），避免非法值被外层 `catch` 静默吞掉后整批词条丢失；`lib/llm-suggest.js` 的 `GHZH_LLM_TIMEOUT_MS` 加 `Number.isFinite && >0` 校验，非法值回退 10s，修掉"配了密钥却始终无建议"的静默失效。
- 安全边界：`server/collect-service/index.js` 的 `/api/batch-collect` 入口补 `MAX_COLLECT_URLS=20` 前置拦截（与 Next 路由对齐），超量请求以 SSE `error`（code=3001）返回，避免先逐条 `guardUrl` 放大 CPU 与 SSE 输出；`lib/dictionary-io.js` 的 `parseImportedDictionary` / `buildDictionaryPatch` / `applyPatch` 改用 `Object.create(null)` 累加词条，防御 `__proto__` 键被原型 setter 吞掉导致词条静默丢失（返回时展开回普通对象，对外行为不变），并补 1 个回归用例。

### Changed（可访问性与设计改进）
- **对比度达标（WCAG AA）**：新增 `--brand-ink: #1a7f37` 令牌，把主按钮 / 复制按钮 / 激活导航 / 状态徽标 / 步骤徽章 / 词条徽标 / 冲突值等"绿字压浅底"前景色统一替换。白字对比度 3.21:1 → **5.08:1**，`#1a7f37` 压 `#dafbe1` 3.35:1 → **4.56:1**，均过 4.5:1；背景色、边框、图标填充保持不变。
- **移动端译文可见**：词库管理页 ≤640px 原直接 `display:none` 隐藏中文值列，改为 `grid-template-areas` 两行布局，桌面端零影响。
- **空状态可理解**：`PreviewTable.tsx` 词条为空时不再 `return null`，改为保留卡片骨架的空状态（0 词条徽标 + 指向「数据中心」的操作指引 + `aria-labelledby`），消除"标题在但内容空"的渲染失败误判。
- **语义地标与进度语义**：`error.tsx` / `loading.tsx` / `not-found.tsx` 三页根元素 `div` → 语义化 `<main>`（经核查 RootLayout 无 main、Shell 的 main 只由 5 个 page 渲染，特殊文件激活时替换 page 子树，无双 main 风险）；loading 进度条去掉与「加载中」矛盾的 `aria-valuenow={100}`，改不确定态 `aria-valuetext='加载中'`。
- **导航可用性**：`navItems.ts` 的 `FOOTER_NAV_ITEMS` 填入 3 个高频入口（项目概览 / 覆盖率 / 词库管理），激活页脚既有条件渲染；`topnav.css` 给横向滚动导航补 `padding-block` / `scroll-padding-inline`，避免焦点圈与激活下划线被 `overflow` 裁剪。

### Docs（文档准确性校准）
- 全量 17 份文档头版本行对齐 v1.17.1（原散落 v1.13.35 / 1.13.36 / 1.16.0）；`project.md` 量化指标按实算刷新（184 文件 / 14317 行 / 608 词条 / 216 用例 / 238 KB 产物），当前版本、路线图、项目信息表同步。
- 修正过时描述：`architecture.md` 浮动按钮「右下角固定」→「可拖动并记忆位置」并补 `dragController.js`；README 与 wiki 词典数 458 → 608、删除 README 重复段落；`project.md` 补 4.15 审查治理记录；`tasks-done.md` 补本轮归档。历史版本号与审计快照按规则保留不改。

### Verified（全量门禁）
- 221 单测全绿（0 失败，基线 216 → +5：observer-trigger 3 例、menu-structure 2 例）；词典 628 唯一键；对比度经 sRGB 亮度公式复算达标；lint / lint:length / lint:dict / lint:i18n / typecheck / build:web / 版本 7 槽位一致 / 产物重建全部通过。
- 审查另识别 25 项待办（严重 3 / 中等 6 / 建议 16），其中 api-guard 分布式限流、SSRF DNS rebinding 防护、原型 ARIA tabs 键盘导航、userscript 生命周期拆分等需架构决策或较大改动面，保留为后续建议。

## [1.17.0] - 2026-12-08

### Added（右下角入口按钮可自由拖动）
- 入口按钮此前固定在 `right/bottom`，挡住内容也没法挪。新增 `ui/configUI/dragController.js`：`pointerdown/move/up` 三段式拖拽，位移超过 4px 才进入拖动，避免手抖把点击判成拖动；拖动中加 `github-i18n-dragging` 类，光标变 `grabbing` 并关掉 hover 缩放与过渡，位置跟手不卡顿。
- 位置持久化到 `localStorage`（键 `github-i18n-floating-button-position`，存视口坐标 `left/top`），刷新、切页都回到原位；隐私模式或存储不可用时静默降级，仅本次会话生效。
- 边界约束：`clampToViewport()` 按按钮实测尺寸夹取，四周留 8px 余量，拖到屏幕外会被贴边；窗口 resize 时再次夹取，不会把按钮留在视口之外。触边后会重算抓取偏移，往回拖不会「黏住不动」。
- 拖动结束时抑制一次 click，松手不会被判成点击而弹出配置面板；单击仍正常打开。

### Verified（真实拖拽 + jsdom 回归）
- 登录态 GitHub 页面注入 1.17.0 产物，真实鼠标拖拽实测：按钮从右下角 (1177, 845) 拖到 (275, 174)，`style.left/top` 与 `localStorage` 同步写入；拖到视口外被夹到 (1177, 845)（= 1237−52−8 / 905−52−8）；刷新后按记录恢复；拖动后单击能正常打开配置面板，拖动松手不误触。
- 新增 `tests/floating-button-drag.test.mjs` 4 用例（坐标夹取、拖动写入并抑制一次点击、刷新恢复与越界回弹、无记录保持默认定位）；212 单测全绿，行数门禁、词典、翻译抽样、Prettier、ESLint 通过。

## [1.16.2] - 2026-12-08

### Fixed（仓库页顶部菜单与许可证串漏翻）
- `Actions` 词条被写成自映射 `Actions: 'Actions'`，等于没翻，仓库页标签一直显示英文；改为「操作」。
- `Agents`（GitHub 新增的 Copilot 智能体入口）无词条，补「智能体」。
- `Security and quality` 无整串词条，被 Trie 部分匹配拆成「安全 and quality」；补整串「安全与质量」，整串精确命中优先于逐词拆分。
- 许可证串含连字符会被标识符保护挡住部分匹配，`GPL-2.0 license` 等一直英文；逐条补整串：`Apache-2.0 license`、`GPL-2.0 license`、`GPL-3.0 license`、`AGPL-3.0 license`、`BSD-3-Clause license`、`MPL-2.0 license`。`MIT license` 由既有的 `MIT License` 词条经大小写不敏感查询覆盖，不再重复登记。

### Verified（登录态仓库页实测）
- 注入 1.16.2 产物后顶部菜单实测：代码 / 问题 / 拉取请求 / 智能体 / 操作 / 项目 / 维基 / 安全与质量 / 洞察 / 设置，次级标签行为准则 / 贡献指南 / GPL-2.0 许可证 / 安全 全部中文；`README` 按惯例保留原文。
- 208 单测、词典 608 唯一键、行数门禁、翻译抽样、Prettier、ESLint 通过；产物 232.41 KB。

## [1.16.1] - 2026-12-08

### Fixed（全功能审查发现的回归与漏翻）
- 仓库名被拆词：`JD-Auction-Search` → 「JD-Auction-搜索」、`SmartHomeQuote` → 「Smart首页Quote」、`DNS_Shield` 与 `douyin-ui-customizer` 同类风险。新增 `translation-core/identifierGuard.js`，把 `owner/repo`、连字符/下划线多段标识符、驼峰标识符统一判为「只认整串精确匹配」，不再走 Trie 部分匹配；同时在元素层面对 `itemprop="name codeRepository"` 直接跳过，修掉仓库名 `Name`（普通英文词）被翻成「名称」的问题。
- 部分匹配在纯字母词内部退化：`\bType\b` 匹配不到 `TypeScript` 时会退化成无边界匹配，反把 `TypeScript` 拆成「型Script」。现在仅含符号的键（`C++`、`.NET`、`Node.js`）允许退化匹配。
- 仓库卡片更新行 `Updated <relative-time>Dec 8, 2026</relative-time>` 一直英文，或被 `Update` 词条拆成「更新d」。三处处置：`selectors.primary` 增补 `div.f6` 与 `relative-time`（该行既不是 span 也不是 p）；模板新增 `updated-date`（`Updated Nov 30, 2026` → 更新于 2026 年 11 月 30 日）与 `full-date`（裸 `Dec 8, 2026` → 2026 年 12 月 8 日）；含子元素时先试整串模板，避免逐点匹配抢先把 `Updated` 拆坏。
- 元素缓存死锁：`elementTranslator` 此前无条件把元素写入 `elementCache`，React 页面里元素首次出现时文本还是占位或空，之后写回真实文案也不再处理（`Previous`、`Achievements` 长期英文即此因）。改为缓存带文本快照，文本变化后重新评估。
- 弹层被误判为隐藏：`isHiddenElement` 调 `checkVisibility({ checkOpacity: true })`，GitHub 下拉弹层用 opacity 淡入，动画期间即被判隐藏并且不再回头翻译。去掉 `checkOpacity`，只按 display / visibility 判定。
- 「按需展开」内容永不翻译：`mutationAnalyzer` 的 default 分支恒 `false`，编辑资料表单、筛选下拉展开后不触发。改为 `containsTranslatableText` 探针（新增 `domObserver/elementTextProbe.js`），能否命中文本即放行。
- 词条补齐：语言名自映射 16 条（TypeScript/JavaScript/PHP/HTML/CSS/SCSS/Go/Dart/C++/Java/Kotlin/Swift/Ruby/Python/Shell/Lua）、许可证整串 3 条、编辑资料表单 8 条（Bio/Pronouns/Social accounts/Hometown/Display current local time/Don't specify/Custom/@mention 提示）、仓库筛选下拉 10 条（Select type/Select language/Select order/All/Sources/Forks/Archived/Mirrors/Templates/Can be sponsored）、分页与状态 6 条（Previous/Next page/Last updated/Shenzhen, China/Create list/Sorry, something went wrong.）等。词典 548 → 600。
- 发版连锁修正：版本槽位脚本按「1.16.0 → 1.16.1」全文替换，误把 `package-lock.json` 中依赖 `@exodus/bytes` 的 `version` / `resolved` / `^1.16.x` 声明一并提升，该 tarball 不存在导致 CI `npm ci` 404。现仅保留项目自身两处 1.16.1，依赖还原为 1.16.0，`npm ci --dry-run` 与线上 CI 均通过。

### Verified（真实登录态页面 + 同构引擎）
- 内置浏览器注入 1.16.1 产物后实测：30 个仓库名全部原样（`Name`、`JD-Auction-Search`、`SmartHomeQuote`、`DNS_Shield`、`Xiaomi-Phone-and-AndroidBox-MIUI-App-Liter` 均未动）；语言名 `TypeScript` / `JavaScript` / `Rust` 原样；元信息行 `TypeScript 1 MIT 许可证 更新于 2026 年 12 月 8 日`；`Achievements` → 成就、`Previous` → 上一页；整页中英混排从 6 处降到 0 处（WordPress / PDF 属中文描述内的合法英文品牌名）。
- 同构 DOM 走真实引擎：`div.f6` 的 `Updated <relative-time>` 行、编辑资料表单 7 个 label、Save / Cancel、Social accounts 占位提示、`Don't specify` / `Custom` 选项、`Previous` / `Next page` 全部中文。
- 208 单测全绿（新增「仓库名与标识符不被拆词翻译」1 例、绝对日期模板 3 条断言）；lint / prettier / lint:length / lint:dict / lint:i18n 通过；产物 231.96 KB / 90 模块。

## [1.16.0] - 2026-12-08

### Added（仓库列表页补译：占位提示、相对时间、许可证名）
- 占位提示翻译：`Find a repository…` 这类提示语写在 `placeholder` 属性里，不是文本节点，元素翻译整条链路都碰不到。新增 `translation-core/placeholderTranslator.js`，在每次翻译收尾时扫一遍 `input[placeholder]` / `textarea[placeholder]`，只改属性值、不动任何节点结构，并用 `data-github-zh-placeholder` 标记避免重复改写；词典与模板双通道命中，未命中或超过 120 字符的一律不碰。
- 相对时间模板：`Updated 7 minutes ago` / `Updated 38 minutes ago` / `Updated 1 hour ago` 由数字与时间单位拼成，词典收不全。新增三条规则（`updated-ago`、`updated-just-now`、`relative-time`）：`Updated 7 minutes ago` → 更新于 7 分钟前、`Updated just now` → 刚刚更新、裸的 `3 days ago` → 3 天前，单位覆盖秒/分钟/小时/天/周/个月/年。规则表按优先级排列，`updated-ago` 必须排在裸相对时间之前，否则前半截被吞掉。
- 规则表拆分为 `translation-core/patternRules.js`（识别与回填），`patternTranslations.js` 保留节点收集与整串匹配，二者都控制在 200 行内。
- 词条 +12：`Starred`（星标）、`Edit profile`（编辑个人资料）、`Change your avatar`（更换头像）、`Other`（其他）、`Type`（类型）、`Language`（语言）、`Sort`（排序）、`Find a repository…` / `Find a repository...`（查找仓库…）、`GNU General Public License v2.0`（GNU 通用公共许可证 v2.0）、`GNU General Public License`（GNU 通用公共许可证）、`MIT License`（MIT 许可证）。词典 536 → 548。

### Fixed（半翻与解析错误）
- `Starred` 曾被 Trie 部分匹配拆成 `Star` + `red`，页面上出现「星标red」。补整串词条后走精确命中，直接得到「星标」。
- `Edit profile` 与 `GNU General Public License v2.0` 此前只翻一半（「编辑 profile」「GNU General Public 许可证 v2.0」），同样以整串词条收口。

### Verified（同构 DOM 走真实引擎 + 单测）
- 仓库列表页结构实测：搜索框占位提示 `Find a repository…` → 查找仓库…；筛选按钮 `Type` / `Language` / `Sort` → 类型 / 语言 / 排序；`Updated 7 minutes ago` → 更新于 7 分钟前、`Updated 38 minutes ago` → 更新于 38 分钟前；`Starred` → 星标；`GNU General Public License v2.0` → GNU 通用公共许可证 v2.0；`MIT License` → MIT 许可证；`Other` → 其他；`Edit profile` → 编辑个人资料；tooltip 类名（`prc-TooltipV2-Tooltip-*`）的 `Change your avatar` → 更换头像。正文描述句与仓库名、语言名保持原样。
- 202 单测全绿（新增相对时间 1 例、占位提示 1 例、`Starred` 精确命中 1 例）；lint / lint:length / lint:dict 通过；产物 223.98 KB / 87 模块。

## [1.15.0] - 2026-12-08

### Added（带变量的统计文案改走模板翻译）
- 词典只能整串命中，而 GitHub 的统计句带变量：`12,894 contributions in the last year`、`Created 338 commits in 21 repositories`、`Created 2 repositories`、`December 2026`、`This contribution was made on Dec 3`。这类句子逐词走部分匹配只会产出半句或语序错乱。新增 `translation-core/patternTranslations.js`：7 条「正则识别 + 变量回填」规则，在 Trie 部分匹配之前拦下，命中后直接产出整句中文，数字原样保留、英文日期转成「12 月 3 日」。
- 跨子元素匹配：GitHub 把数字单独放进 span（`<span>12,894</span> contributions in the last year`），逐文本节点永远成不了句。`elementTranslator` 新增 `translatePatternWithChildren`：把子树文本拼成整串交给模板，命中后译文写入首个文本节点、其余文本节点置空，元素节点一个不动（React 后续写回不受影响）。`sr-only` / `VisuallyHidden` 文本（如按钮里的「Expand」）自动排除，仍完整保留给读屏；链接与按钮内部不再二次覆盖，避免可点击区域丢字。
- 词条 +4：`Learn how we count contributions`（了解我们如何统计贡献）、`Seeing something unexpected? Take a look at the`（看到异常内容？请查看）、`GitHub profile guide`（GitHub 个人资料指南）、`Community`（社区）。词典 532 → 536。

### Verified（真实登录态页面 + 单测）
- 模板链路实测：`12,894 contributions in the last year` → 过去一年 12,894 次贡献；`Created 338 commits in 21 repositories` → 创建了 338 次提交，涉及 21 个仓库；`Created 2 repositories` → 创建了 2 个仓库；`December 2026` → 2026 年 12 月；`This contribution was made on Dec 3` → 此贡献产生于 12 月 3 日。跨 span 结构（数字在 strong/span 里）同样整句命中，`sr-only` 的 Expand 保持原样。
- 回归：非模板文本（`Hello World`）不跨元素合并；`Settings` / `Repositories` / `Community` 等词条照常命中；页脚「条款 / 隐私 / 安全 / 状态 / 社区 / 文档 / 联系」全中文；主区仅剩用户名、仓库名、语言名与隐藏容器里的文案。
- 199 单测全绿（新增 `tests/pattern-translations.test.mjs` 6 例、元素翻译 2 例调整）；lint / lint:length / lint:dict / lint:i18n 通过；产物 219.93 KB / 85 模块。

## [1.14.3] - 2026-12-08

### Fixed（下拉菜单里带编号的项永不翻译）
- id 跳过规则过宽：`SKIP_ID_ENTITY_PATTERNS` 原含 `/\d+/`、`/-\d+/`、`/_\d+/` 三条，把 React useId 生成的 id（`_r_10_--label`、`_r_16_--label`）一律判为技术标识，于是 Primer 菜单里所有编号两位数以上的项——设置、Copilot 设置、外观、无障碍、试用企业版、登出——即使词典已有词条也永远不会被翻译（同菜单里 id 为 `_r_q_--label` 的仓库、星标却能翻，正是这一条规则造成的不一致）。现收紧为只跳过「以编号结尾」的实体 id（`/-\d+$/`），构建哈希类 id 改由 `/[0-9a-f]{12,}/i` 兜住。

### Added（头像下拉菜单与贡献图图例）
- 头像下拉菜单 13 条：`Profile`（个人资料）、`Gists`（代码片段）、`Organizations`（组织）、`Enterprises`（企业）、`Copilot settings`（Copilot 设置）、`Appearance`（外观）、`Accessibility`（无障碍）、`Try Enterprise`（试用企业版）、`Free`（免费）、`Edit status`（编辑状态）、`Account switcher`（切换账号）、`Create new...`（新建...）、`Create new repository`（新建仓库）。其中 `Organizations` 原先因缺整词词条，被 `Organization` 部分匹配成「组织s」，补齐整词后恢复正常。
- 贡献图图例与活动区 13 条：`Less`（较少）、`More`（较多）、`No contributions.`（无贡献。）、`Low contributions.`（较少贡献。）、`Medium-low contributions.`（中低贡献。）、`Medium-high contributions.`（中高贡献。）、`High contributions.`（较多贡献。）、`Private contributions`（私有贡献）、`Activity overview`（活动概览）、`Retry.`（重试。）、`Save pins`（保存固定项）、`Show more activity`（显示更多活动）、`Load more`（加载更多）。词典 506 → 532 条。

### Verified（真实登录态页面）
- 头像下拉菜单 16 项实测全中文：个人资料 / 仓库 / 星标 / 代码片段 / 组织 / 企业 / 赞助者 / 设置 / Copilot 设置 / 功能预览 / 新建 / 外观 / 无障碍 / 试用企业版 / 免费 / 登出；用户名 `Sut`、仓库名保持原文，不可见的悬浮提示（`Account switcher`、`Close`）按可见性判定跳过。
- 个人主页贡献图图例 7 条实测全中文；`Loading` 等折叠在隐藏容器里的文案按可见性判定不处理。

## [1.14.2] - 2026-12-08

### Fixed（全局导航面板与弹窗文案不翻译）
- 观察范围漏了 Portal：DOM 观察器只盯 `main` 等常规根节点，而 GitHub 的全局菜单、下拉菜单、命令面板都经 Primer Portal 挂到 `#__primerPortalRoot__`；同时 profile / dashboard 页面模式下 childList 变化会被内容判定一律拒掉。现把 Portal 根纳入观察——启动时绑定、mutation 回调幂等补绑、启动阶段以 1s×6 重试（React 可能晚于脚本创建该容器），并在 Portal 内新增带文本节点时直接触发翻译。
- 触发后范围仍漏：`translationTrigger` 走「关键区域」批处理，Portal 不在关键区域列表里，即便触发也只翻 `main`。现将 Portal 根（有内容时）追加为关键区域。
- 修掉 owner/repo 标识符被部分匹配拆词：`Tanox/OpenPNR` 因 `Open` 命中被翻成 `Tanox/打开PNR`，现形如 `owner/repo` 的纯标识符只认整串精确匹配。

### Added（全局导航面板词条）
- 新增 7 条：`Home`（首页）、`Feed`（动态）、`All issues`（全部问题）、`All pull requests`（全部拉取请求）、`All repositories`（全部仓库）、`Top repositories`（常用仓库）、`Show more`（显示更多）；`MCP registry` 复用 explore 分册既有的 `MCP Registry`。词典 499 → 506 条。

### Verified（真实登录态页面）
- 全局菜单实测：首页 / 动态 / 全部问题 / 全部拉取请求 / 全部仓库 / 项目 / 讨论 / 代码空间 / Copilot / 探索 / 应用市场 / MCP 注册表 / 常用仓库 / 显示更多，全部中文；仓库名 `Tanox/OpenPNR` 等保持原文。

## [1.14.1] - 2026-12-08

### Fixed（个人主页界面字符串补漏）
- 放开 `/label/` 一刀切跳过：GitHub 新版界面把按钮文案放在 `Button-label` / `p-label` 里，旧的 class 规则把这些整片挡掉，导致「Customize your pins」「Contribution settings」从不翻译。现在只挡真正的用户标签（class 命中 `Label` 且带 `--label-*` 内联色的 Issue / PR 标签），仓库可见性徽章 `Public` 恢复翻译为「公开」。
- 修复 React 把一句话拆成多个文本节点导致的「半翻」：`Contribution<!-- --> settings` 两个节点各自查词典都落空，其中 `settings` 被部分匹配翻成「设置」，产出「Contribution 设置」。现在子节点全为文本/注释且多于一个文本节点时，先整串合并匹配（上限 120 字符），命中则整段写入首个文本节点、其余节点置空但保留结构；未命中才退回逐节点翻译。
- 不再因 `aria-hidden` 一律跳过：GitHub 贡献日历把完整月份放在 `sr-only`、把缩写（`Dec` / `Sun`）挂在 `aria-hidden` 上，跳过后者会让视觉文本永远停在英文（此前 `December` 已翻成「12 月」但可见的 `Dec` 不动）。现在按可见性判定，复制类与代码类内容仍由 class / 标签规则兜住。

### Added（个人主页词条）
- 词典新增 40 条界面词条：`Customize your pins`（自定义固定项）、`Pinned Loading`（置顶内容加载中）、`Day of Week`（星期）、12 个月全称与 12 个缩写、7 个星期全称与 7 个缩写、`Loading`（加载中）。词典 458 → 499 条，8 分册结构不变。
- `tests/element-translator.test.mjs` 新增 3 用例：拆分文本节点合并命中且不删节点、含子元素时不做跨元素合并、用户标签保留原文且可见性徽章翻译。

## [1.14.0] - 2026-12-08

### Added（页面内容翻译：README 与文件正文）
- 新增正文补译能力：在原有「只翻界面文案」之外，把 `article.markdown-body` / `div.markdown-body`（仓库 README、文件页渲染内容、Wiki 页）内的文本节点纳入本地词典替换，长段落中命中的术语与会话标题、表格单元格、列表项一并补译。
- 实现约束与既有承诺一致：**只改文本节点、不搬移不摘除任何元素**，因此不会打断 React 渲染、不影响页面布局；`pre` / `code` / 代码高亮（`token`、`highlight`、`language-*`、`blob-code`）一律跳过，链接可见文字若是 URL 本身（href 或裸 `http(s)://`）也跳过，避免把地址读成中文却无法点击。
- 离线与规模边界：沿用本地词典（458 条、8 分册），不引入任何在线翻译接口，全程不联网；沿用「120 字符以上只做精确匹配」的上限，因此正文里的长英文句子不会被半翻，呈现的是术语级补译而非机器翻译。
- 性能：单次遍历最多处理 800 个文本节点，已处理的节点用 `WeakSet` 记录，DOM 更新后只补译新节点，不重复扫描旧内容。
- 配置面板「基本设置」新增开关「翻译页面内容（README / 文件正文）」，默认开启，可随时关闭；关闭后正文完全保持原文。
- 顺带修掉一个长期存在的配置持久化缺陷：面板保存的开关此前写成扁平键，重启后 merge 到 `CONFIG` 顶层，而真实读取路径是 `CONFIG.performance.*` / `CONFIG.updateCheck.enabled`，等于「保存了但从不生效」。现在落盘结构直接对齐读取路径，且启动时会真正把已存配置 merge 进 `CONFIG`（`configUI` 构造函数此前从未把 `settings` 交给 `mergeUserConfig`）。
- 新增 `tests/content-translator.test.mjs`（3 用例）：词典命中即替换、代码块与链接地址保持原文、开关关闭时不动正文、同一文本节点不重复改写。

### Changed（仓库归属统一 sutchan 与站点 canonical 修正）
- 仓库 owner 已由 `Tanox` 变更为 `sutchan`（repo id `1066105048` 不变，旧名仅靠 301 重定向）。全仓 `Tanox/GitHub_Chinese` 共 73 处统一为 `sutchan/GitHub_Chinese`：`README.md`（4 个 badge 与安装 / 克隆 / 链接表）、`llms.txt`、`CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、`package.json`（`repository`/`bugs`/`homepage`）、`scripts/build/build.cjs`（`@namespace`/`@updateURL`/`@downloadURL`/`@homepage`）、`src/userscript/config/index.js`（`scriptUrl`）、`tests/integration/api.integration.mjs`、`docs/{project,development,seo-geo,tasks}.md`、`docs/releases/*`、`docs/wiki/*`。`CHANGELOG` 中两处历史条目按「历史不可篡改」保留原貌，是仓库内唯一残留。
- 站点 canonical 修正：`src/app/layout.tsx`、`src/app/robots.ts`、`src/app/sitemap.ts` 的 `NEXT_PUBLIC_SITE_URL` 兜底值由已返回 404 的 `https://tanox.github.io/GitHub_Chinese` 改为 Pages 实际绑定的自定义域名 `https://github.ewuse.com`，`metadataBase`、`sitemap.xml`、`robots.txt` 不再指向死链；`docs/development.md` 环境变量示例同步。
- 用户脚本产物按新脚本头重建，`@namespace` / `@updateURL` / `@downloadURL` / `@homepage` 与 `config.scriptUrl` 均指向 `sutchan`；旧安装仍可通过 301 继续检查更新。

### Changed（7 条历史 Release 说明补全）
- 更正一处误判：GitHub 虽不支持「创建 Release」以外的批量操作，但 `PATCH /repos/{owner}/{repo}/releases/{id}` 可更新已有 Release 的正文，不必依赖网页。
- 据此把 7 条历史 Release 全部改写为「一句话摘要 + 亮点 / 变更明细 + 安装与反馈入口 + 项目定位句」：v1.9.5、v1.9.1、v1.8.37、v1.8.8、v1.7.7、v1.7.5、First（标注不建议安装）。原有 3 条空说明与 4 条只有 `Full Changelog` 且指向旧仓库 `sutchan/GitHub_i18n` 的失效链接全部消除，回读校验 7 条 body 246–851 字符、中文完好、0 条旧链接。
- 文案源保留在 `docs/releases/history.md`，执行检查表已全部勾选。

### Fixed（仓库 description 中文丢失）
- 复核远端元数据时发现仓库 description 的中文部分**全部变成 `?`**（英文尾部完好，长度仍 223 字符，因此此前的长度校验未能发现）。根因是上一轮用 PowerShell 拼接 JSON 调 `PATCH /repos` 时没有显式 UTF-8 编码。
- 改用 Node 内 `fetch` + `Content-Type: application/json; charset=utf-8` 重写，现为 217 字符的中英双语描述，中文与英文关键词逐字核对通过（`GET /repos` 回读一致）。同时把「API 写入中文必须走 UTF-8 显式编码」记入 `docs/seo-geo.md` §8，避免再次踩坑。

### Changed（结构性重构 REF-1~REF-8）
- 用户脚本产物体积 200.86 KB → 190.74 KB（−5.0%），纳入模块 92 → 83；来源：删除零引用的 `utils/tools/autoUpdater.js` 与 `utils/tools/index.js`、移除 `build.cjs` 的 `EXTRA_ENTRIES`、拆解 `utils/utils.js` 桶导出（8 处调用改为直接 import，剔除 12 个零使用导出，删除 `stringUtils.js` / `domUtils.js` / `urlUtils.js` / `string/object.js`）。
- 重复实现收敛：`describeError` 统一到 `lib/collect-errors.js`；`delay` 统一到 `utils/functionUtils.js`；页面卸载事件注册抽为 `core/pageLifecycle.js`；Node 侧文本提取规则抽为 `lib/extract-shared.js`（浏览器侧 `extract-page-text.js` 仍内联，受 `page.evaluate` 序列化约束）。
- userscript 门面统一为「目录 + `index.js`」：`elementTranslator/index.js`、`domObserver/index.js` + `config.js`、`ui/styles/configUI/index.js`；删除纯转发的 `domObserver.utils.js`。
- `lib/request-body.js` + `request-body-limit.ts` 合并为 `lib/request-body/{index.js,limit.ts}`，导出契约不变。
- 构建边界由黑名单改为白名单：`moduleGraph.cjs` 仅放行 `userscript`/`dictionaries`/`utils`，未登记根级目录构建告警且不打包。
- 规范同步：`coding-style` §1.2 新增门面约定、§8 新增同域后缀约定、§13 更新拆分实践；`architecture` 与 `project` 目录树、构建边界描述与量化指标回写。

### Fixed（T40 页面加载不完整）
- 用户脚本在 GitHub 上会导致页面加载不完整：翻译器原先对每个候选元素把**全部子元素** `removeChild` 到 `DocumentFragment`、递归翻译后再逐个回插，等于对整棵子树做搬迁。GitHub 是 React + 大量 MutationObserver 的页面，结构被反复摘除重插会打断组件渲染（页面停在骨架屏），并产生海量 `childList` 记录反过来触发翻译，形成卡顿循环。现改为**只改写元素自身的直接文本节点 `nodeValue`**，不搬移、不摘除、不重排任何元素节点，子元素由选择器独立命中。
- 候选元素判定不再为每个元素遍历整棵子树：`shouldTranslateElement` 改用「直接文本子节点」判定，替代原 `element.textContent.trim()`；隐藏判定由逐元素 `getComputedStyle` 改为 `Element.checkVisibility()`（不支持时回退样式判定），消除数千次强制样式计算。
- 虚拟 DOM 内容指纹不再对容器计算 `textContent`：`childElementCount ≥ 8` 的元素跳过哈希（容器内容变化由其子元素承担），避免在 `main`/`div`/`li` 上做 O(子树) 的字符串拼接与哈希。
- Trie 部分匹配加 120 字符上限，长段落不再做 O(长度 × 最长键) 的扫描；`Trie.findAllMatches` 去掉逐字符字符串拼接，改为命中时切片。
- 增量翻译恢复：`translationTrigger` 传入的关键区域容器现在会在范围内展开为可翻译元素集合（`elementSelector.getElementsToTranslate(root)`），兜底路径同步展开关键区域内的文本元素。
- 新增 `tests/element-translator.test.mjs`（8 用例）锁定上述约束：翻译只改文本节点、子元素实例与数量不变、空白保留、父元素不递归改写子元素、hidden 跳过、容器不计算指纹、长文本不做部分匹配。

### Changed（用户脚本专项重构）
- 用户脚本源码 5866 → 4983 行（−15.1%，66 文件不变：删 `config/elements.js`、增 `ui/components/dom.js`），产物体积 191.36 → 190.41 KB。
- **死配置清理**：`config/performance.js` 删除 9 个零读取键（`enableDeepObserver` / `cacheExpiration` / `contentChangeWeight` / `importantChangeWeight` / `translationTriggerRatio` / `virtualDomCleanupInterval` / `virtualDomNodeTimeout` / `minContentChangesToTrigger` / `enableFullTranslation`），补上两个被读取却未定义的键（`cacheCleanupInterval` / `maxNodeCacheSize`）；`config/index.js` 删除整块零引用的 `externalTranslation` 与 `getVersionFromComment`；删除无消费者的 `config/elements.js`（126 行）。
- **假开关落地**：`enableFullTranslation` 此前只被写入、无人读取，现改为真实生效的批处理延迟下限（`BATCH_DELAY_TRANSLATION_MS = 200`）；`enableVirtualDom` 此前只在面板存取，现由 `batchProcessor` 真正读取，关闭时跳过虚拟 DOM 路径。
- **死参数收敛**：`elementChecker` 的 `ignoreElements` / `importantElements` 恒由调用方传空数组，参数与空 `some()` 遍历一并删除；`domObserver` 删除 4 个零外部调用的纯转发方法。
- **命名归一**：`core/virtualNode.js` → `core/virtualDom/node.js`；`page-monitor/cacheManager.js` → `page-monitor/state.js`（导出 `pageMonitorState`，补齐 `isPageUnloading` 字段，修掉读取未定义字段）；19 处与实际路径不符的 `@file` 头注释统一为 `src/userscript/<路径>`。
- **UI 去重**：新增 `ui/components/dom.js`（`createSection` / `createItemRow` / `createCheckboxItem` / `createTextItem`），`configUI/renderer.js` 的分区构建与 `perfPanel.js` 的高级统计行改为复用原语。

### Changed（词典治理与门禁补齐 T41）
- 词典分册清单收敛为单一来源 `src/dictionaries/registry.js`：`common.js`、`index.js`、覆盖率看板、门禁脚本全部按同一份清单工作，新增分册只登记一处，不再出现「文件存在但没接线」或「看板只统计部分分册」。
- 消除 77 处跨分册重复键：76 处同名重复 + 1 处大小写变体（`Code Review` / `Code review`），全部译文相同（0 处值冲突）。按语义归属重排（导航词归 `nav`、仓库词归 `repo`、Explore 页文案归 `explore`、Codespaces 页的通用词下沉 `miscActions`），去重前后 `mergeAllDictionaries()` 逐键比对一致（仅大小写归一一条）。
- 删除 `src/dictionaries/codespaces.js`：16 键中 15 键与其它分册重复，剩余 1 条整串错误提示迁入 `miscActions`；删除已无消费者的 `common/misc.js` 门面（registry 直接登记三个子册）。
- 新增门禁 `npm run lint:dict`：拦未登记分册、跨分册重复键（大小写不敏感）、空值/非字符串词条、词条总数低于基线（`tests/dictionary-baseline.json`）。
- 新增门禁 `npm run lint:i18n`：用真实 `dictionaryManager` 跑 18 条抽样，锁定精确命中、大小写不敏感、未命中返回 `null`、长文本（>120 字符）不做部分匹配。
- 版本一致性校验由 3 槽位扩到 7 槽位：新增 `package-lock.json`（含 `packages[""]`）、`README.md` 当前版本行、产物头部 `// @version`。
- 修复词典管理台完成率恒为 100%：`DictionaryStats` 原先依赖浏览器端字符串扫描（服务端恒 0）且 import 已指向不存在的 `utils.js`，现改为按「待翻译: 」占位口径统计，与覆盖率看板一致。
- 产物体积 190.41 → 188.47 KB，纳入模块 83 → 82。

### Changed（用户脚本结构重构 T42）
- **层级倒置修复**：`core/errorHandler` 不再 `import translation-core/dictionaryManager`（底座反向依赖业务层）。改为 `ErrorHandler.registerDictionaryRecovery(fn)` 钩子，由 `translationCore.init()` 装配时注入；未注册时只记一条 debug 警告。
- **页面卸载状态收敛为单一事实源**：`isPageUnloading` 原先在 6 个对象上各存一份（`virtualDom.manager` / `domObserver` / `pageMonitorState` / `pageMonitor` / `translationCore` / `configUI`），其中 `domObserver`、`pageMonitor`、`configUI` 三处只写不读；`ui/components/perfPanel` 读的 `window.isPageUnloading` 更是从未被赋值的全局。现统一为 `core/pageLifecycle.js` 的 `markPageUnloading()` / `isPageUnloading()`，各域改用只读 getter 或直接查询，调用点签名不变。
- **页面模式探测下沉 core**：`pageModeDetector.js` 由 `translation-core/` 迁至 `core/`（translation-core 与 page-monitor 共用），`domObserver/{config,setup,trigger}.js` 三处改为直接依赖 core，不再穿透 `translationCore` 门面。
- **装配根注入替代隐式全局**：`main/lifecycle.js` 成为唯一装配点——`pageMonitor.setTranslateActions()` 注入翻译动作、`configUI.setTranslateAction()` 注入菜单「立即翻译」、`setPerformanceSource()` 注入性能快照。页面监控、配置界面、性能面板不再直接 import 翻译核心门面，也不再读 `window.GitHub_i18n`。
- **错误处理拆分**：阈值表与降级 `switch` 抽到 `core/errorHandler/overflow.js`（`resolveErrorThreshold` / `applyEmergencyMeasure`），`index.js` 只保留计数、日志与调度，文件 190 → 155 行。
- **门面瘦身**：删除 `translationCore` 上 5 个零外部引用的转发（`updateDictionary` / `resetPerformanceData` / `logPerformanceData` / `recordPerformanceEvent` / `exportPerformanceData`）；`translator.js` 去掉经门面回环的 `translationCore` 参数，直接依赖 `pageModeDetector` 与本地 `translateCriticalElementsOnly`。
- 指标：用户脚本 66 → 67 文件（新增 `overflow.js`）、4983 → 5113 行（增量均为文档注释与注入方法）、产物 188.47 → 192.88 KB、纳入模块 82 → 83；构建保留源码注释，产物体积随注释同步增长。

### Removed
- 用户脚本：`src/userscript/config/elements.js`（死配置）。
- 词典：`src/dictionaries/codespaces.js`、`src/dictionaries/common/misc.js`（门面，registry 取代）。
- 工作台：`src/utils/tools/stringExtractor.js`（import 断裂且调用的方法从未实现）、`src/utils/tools/autoUpdater.js`、`src/utils/tools/index.js`、`src/utils/utils.js`、`src/utils/stringUtils.js`、`src/utils/domUtils.js`、`src/utils/urlUtils.js`、`src/utils/string/object.js`。

### Chore（分支收敛）
- 重构分支 `refactor/structural-cleanup` 以 merge commit 合入 `main`（`e288b63`）后删除；仓库长期分支收敛为 `main` / `dev`，本地与远端一致。
- `.github/workflows/ci-cd.yml` 的 push 触发分支由 `develop` 改为 `dev`；`docs/development.md` 分支清单与工作流图同步。

### Docs（仓库页 SEO / GEO 与社区文件）
- README 重构为检索友好结构：事实卡、目录、核心功能表、安装三步、使用示例、工作原理、8 条 FAQ、相关链接表与配图；保留版本行与产物安装直链。
- 新增 `docs/seo-geo.md`：检索意图与关键词矩阵、优化前基线（含 5 组站内搜索实测位次）、A/B/C 三层实施清单、GEO 策略与可复核的评估方法。
- 新增 `CODE_OF_CONDUCT.md`（Contributor Covenant 2.1 中文版），`CONTRIBUTING.md` 的行为准则改为引用该文件。
- 新增 `llms.txt`：供生成式引擎一次读全的项目摘要（定位 / 事实 / 安装 / 不做什么 / 链接）。
- 新增 `docs/releases/`（写作规范 + 7 条历史补全文案 + v1.13.35 发布草稿）与 `docs/wiki/`（4 个 Wiki 页源文件）；`docs/README.md` 文档地图同步登记。
- 仓库设置：description 改为中英双语关键词版（223 字符），Topics 13 → 20（补 `github-chinese` / `chinese-translation` / `github-ui` / `offline-translation` / `ui-translation` / `browser-userscript` / `userscripts`），启用 Wiki。
- 新增社交预览图 `docs/assets/social-preview.jpg`（1280×640 / 74.9 KB）。

> 本次重构与修复未变更版本号、未发布；待 Next 构建与集成测试在 CI 全绿后按 SemVer 评估发版。

---
## [1.13.35] - 2026-11-22

### Docs
- `docs/README.md` 新增「规范体系总览」（§1）：适用范围表、**强制 / 推荐 / 可选**三级约束、冲突优先级裁决（配置与硬门禁 → SSOT 正文 → 派生清单 → 示例与记忆）、文档编写规范（标题层级 / 版本行 / 引用 / 术语 / 代码块 / 表格 / 数据）；重编号 §1–§7 并修正 `SETUP_GUIDE.md` 的章节引用（§5 → §2）。
- `docs/coding-style.md` 新增 19 章「适用范围与约束等级速查表」，目录补全 §19 临时文件管理；`docs/development.md` 新增适用范围、约束等级与优先级声明。
- 版本行脱节修正：`code-review/` 四份文档（1.13.32）、`tasks-done.md`（1.13.33）同步至当前版本。
- **项目记忆重构**（IDE `.codebuddy/memory/`，非仓库文件）：按「环境与工具链 / 版本与发布 / 文档 SSOT / 会话协作 / 审查高发区」5 大主题归类，去除重复编号条目（11/12/14/15/18 原各出现两次），每条标注**时效性**（长期 / 版本相关 / 事件性）与**可信度**（实测 / 规则 / 观察），修正过时章节号（原型 id §5.9 → §14、页脚 §5.12 → §15）；`MEMORY.md` 索引与 `footer_version_build_spec.md` 同步更新。

### Chore
- 版本展示位同步至 1.13.35，含原型页大写 `V` 前缀变体（记忆条目 2.2 记载的易漏点）；重建用户脚本产物。

---

## [1.13.34] - 2026-11-22

### Fixed（用户脚本引擎）
- `elementTranslator`：子元素摘出到 fragment 后，若无可翻译内容或处理异常提前返回，整棵子树会永久从 DOM 消失；现记录原锚点并在所有提前返回/异常路径恢复。
- `mutationAnalyzer` + `elementChecker`：`isElementIgnored` 与 `isElementImportant` 共用同一 WeakMap 缓存，前者写入的 `false` 让重要元素判定永远失效；现使用独立缓存。
- `virtualNode.hasContentChanged`：`updateContentHash` 先写回再比较导致恒为 `false`，PJAX 页面内容更新后旧译文残留；现先保存旧哈希再比较。
- `lifecycle`：初始 `translate()` 未捕获 Promise rejection；`visibilitychange` 处理器挂 `window` 且重复 init 叠加监听；现显式捕获并改为模块级引用。
- `configUI.handleSave`：4 个开关写入 CONFIG 顶层键而消费方读 `performance.*` / `updateCheck.enabled`，设置无效；现映射到正确路径。
- `perfPanel`：仅依赖 debug 模式才挂载的 `window.translationCore`，默认安装后统计恒为 `-`；现直接导入核心。刷新/导出按钮曾被注册两次导致重复执行；去重。
- `errorHandler`：词典错误恢复调用不存在的 `initDictionary()`，紧急措施自身崩溃；改为调用 `dictionaryManager.init()`。网络间隔 `Math.max(x, 5000)` 恒为上限；改为 `Math.min`。
- `batchProcessor`：后台标签页中 `requestAnimationFrame` 被暂停会让批处理 Promise 永久挂起；改用 `setTimeout`。
- `dictionaryManager` / `partialTranslator` / `cacheController`：非字符串词典值触发 `.startsWith` 异常、导致整本词典被清空；统一加类型守卫。
- `pathListener`：`history.pushState/replaceState` 重复包装且 cleanup 不还原；现保存原函数、init 前先还原、stop() 释放 patch，并跳过无路径变化的回调。

### Fixed（API / 安全）
- `/api/collect`、`/api/batch-collect`：请求体无上限（`req.text()` 一次性读入），可被超大 JSON 打满内存与磁盘；新增流式限额读取（1 MiB，超限 413），`data` 字段同步限长。
- `/api/dictionary/suggest`：`term` 无长度上限，配置 LLM key 时超大原文进入付费请求；限制 200 字符。
- `api-guard`：鉴权失败不计入限流，可无限枚举 Bearer 令牌；限流前移到鉴权之前。令牌比较改为 SHA-256 定长摘要，消除长度侧信道。
- `collect-service-client`：上游 401/网络错误一律静默回退，绕过采集服务的资源隔离；新增 `COLLECT_SERVICE_STRICT=1` 严格模式（默认关闭，保持兼容），开启时透传上游错误。
- `browser-semaphore`：等待浏览器槽位时不支持取消，断连客户端仍占槽并可能无谓启动 Chromium；支持 AbortSignal 并从队列移除。
- SSE：`error` 事件下发原始异常消息（含绝对路径/内部错误码）；改为通用文案，详细错误只写服务端日志。
- `processRawData`：文本采集不产出 `progress` 事件、错误后进度不复位，UI 状态与实际不符；补进度事件并在 error 分支复位。
- 词库管理搜索结果无上限渲染（单字符命中上千条会卡死）；限制 200 条并提示，导出仍用完整匹配集。

### Fixed（服务端 / CI / 工具链）
- CI 发布：幂等护栏在 tag push 时必然命中「tag 已存在」，导致 tag 驱动发布 100% 静默跳过；分支 push 才执行护栏。workflow 级并发取消会连带取消 release（连推 main 丢发布）；移除该配置，release 保留独立并发组。release 改为下载 build 作业已验证产物，不再二次构建。顶层补 `contents: read` 最小权限。
- `check-version-consistency.cjs`：只比对 package.json 与 CHANGELOG，漏掉 `version.js`；现三源一致性校验（发布标签与脚本头部版本不再可能脱节）。
- 独立采集服务：无 SIGTERM/SIGINT 钩子导致 Chromium 子进程残留；现优雅关闭（停监听 → 关浏览器池 → 强制超时兜底）。`app.listen` 补 error 监听，端口占用时明确退出。
- `build.cjs`：主入口缺失时静默 `continue` 并 exit 0；现构建失败。`transform.cjs`：多行/单行 re-export `} from './x'` 结束正则不识别，后续顶层代码被静默吞掉；已修正。
- `collect-history.cjs`：直接覆盖写，进程被杀会留下半截 JSON 且解析失败静默清空；改原子写入 + 损坏文件 `.corrupt.bak` 备份。
- `dict-report.cjs`：写入词条带引号、读回不剥离，增量统计每轮误报「全新增/全移除」；读写对称并修复注入路径未生效问题。
- `Trie`：insert 按 Unicode code point、findAllMatches 按 UTF-16 code unit，emoji 键部分匹配永远失效；统一遍历口径。
- `collect-dict.cjs`：缺参数时 `exit 0` 误导 CI；改 `exit 1`。
- `collector-core.js` 超过 200 行，按职责拆出 `src/lib/collect-errors.js`（错误脱敏工具），公开 API 不变。

### Tests
- 新增回归用例：Trie emoji 键匹配、浏览器槽位 AbortSignal 取消、待翻译报告增量统计引号对称性（178 用例全通过）。

---

## [1.13.33] - 2026-11-22

### Added
- **统一临时文件管理规范**（`docs/coding-style.md` §19）：所有瞬时产物（日志 / 缓存 / 中间产物 / 测试输出 / 下载文件）一律写入项目根 `.tmp/`，禁止散落根目录或其它位置；新增 `src/lib/temp-paths.js`（ESM）与 `scripts/temp-paths.cjs`（CJS）双 helper，提供 `TEMP_ROOT` / `ensureTempDir` / `tempPath` / `makeTempPath` / `cleanTempDir`，根目录由模块位置反推（不依赖 cwd），并发用 UUID 唯一命名。
- 新增 `npm run clean:tmp` 一键清空 `.tmp/`；`npm run clean` 同步纳入 `.tmp/`。
- 新增 `tests/temp-paths.test.mjs`：守住 ESM/CJS 根目录一致、路径落在 `.tmp/`、唯一命名、幂等创建，并回归根目录不再产生旧式临时文件。

### Changed
- 迁移全部根目录临时写入点至 `.tmp/`：`scripts/extract-release-notes.cjs` → `.tmp/release-notes.md`；集成测试采集历史 → `.tmp/integration-history.json`；词典清洗原始文本由 `os.tmpdir()` 改为 `.tmp/` 唯一路径；`tests/collect-dict.test.cjs` 改用统一 helper。
- CI 发布链路对齐：发布包在 `.tmp/release/` 组装、zip 落在 `.tmp/`，`softprops/action-gh-release` 的 `body_path` / `files` 同步改指 `.tmp/`。
- `tsconfig.json` 设 `tsBuildInfoFile: ./.tmp/tsconfig.tsbuildinfo`，TS 增量缓存不再落在根目录。
- `.gitignore` 新增 `.tmp/` 规则并标注历史规则仅为兼容保留；`docs/README.md`（SSOT 表）、`docs/development.md`（命令表）、`docs/architecture.md`（采集数据流）同步指向新规范。
- 根目录现存 9 个历史临时输出文件与 `tsconfig.tsbuildinfo` 已迁入 `.tmp/`，根目录恢复整洁。

### Chore
- 版本展示位同步至 1.13.33，重建用户脚本产物。

---

## [1.13.32] - 2026-11-08

### Docs
- 全量文档一致性复审（第二遍，消除 SSOT 违规、前后矛盾与冗余表述）：
  - `code-review/PROCESS.md`：移除内嵌 PR 描述模板（改引用 `.github/pull_request_template.md`）；合并策略统一为 merge commit（对齐 development.md §3.2/§5，删除 squash / rebase 建议）；SLA 对齐（首次回应 1 个工作日、完成 2 个工作日、紧急 4 小时、作者回应 24 小时）；紧急修复流程去重；`git pull upstream` 修正为 `origin`；横幅格式对齐标准并去除装饰性 emoji。
  - `code-review/STANDARDS.md`：移除与 PROCESS.md 重复的效率指标表（改引用）；SLA 改引用并对齐数值；修正与代码现状不符的「可选链不兼容」示例（仓库已广泛使用 `?.`）；脚本元数据检查项改为「@version 与单一版本源一致」。
  - `code-review/SETUP_GUIDE.md`：由「一次性启用叙事」改写为现状配置手册；分支保护状态检查统一为 `lint` / `build` / `integration` / `security` 四个 CI 作业名（修正自相矛盾的 `test`）；`npm install` → `npm ci`；SLA / 指标数字改引用 PROCESS.md。
  - `.github/pull_request_template.md`：去除装饰性 emoji；作者自检清单对齐实际门禁（`npm test` / `typecheck` / `format:check`）并引用 CHECKLIST.md，不再复制审查清单（SSOT）；`ISSUE_TEMPLATE` 两个文件同步去除 emoji。
  - `code-review/CHECKLIST.md`：补充标准横幅与「由 STANDARDS.md 派生」说明。
- 修正与代码实现不符的陈旧事实：
  - 批量采集 URL 上限 `MAX_URLS = 50` → 实际 `MAX_COLLECT_URLS = 20`（`prototype.md`、`coding-style.md` §2 / §12）。
  - SSE 事件枚举补 `term`（`prototype.md` ×2、`collect-service.md`；后者误写的 `result` 修正为 `done` / `term`）。
  - `project.md` 删除 `/design` 幽灵路由引用；补全 `common/` 分片说明；`architecture.md` 同步补全分片清单。
  - `architecture.md` 修正 `proxy.ts` 安全头描述（`X-Frame-Options` 已由 CSP `frame-ancestors` 取代，不再下发）。
  - `prototype.md` 标题去除禁用术语「字符串采集工作台」；`README.md` 重写首段（设计系统时代残留文案 → 用户脚本定位）并替换「插件」「Next 工作台」等禁用术语；`dictionary/suggest` 修正为 JSON 接口（非流式）；`npm install` → `npm ci`。
  - `development.md` §1.1 环境变量表补 `COLLECT_API_TOKEN` 与 `GHZH_LLM_KEY`（代码已使用但文档缺失）。
  - `tasks.md` / `tasks-done.md` / `collect-service.md` 横幅格式对齐标准。

### Fixed
- `src/app/robots.ts` 与 `src/app/sitemap.ts` 的 `NEXT_PUBLIC_SITE_URL` 兜底默认值由过期域名 `tanox.github.io/GitHub_i18n` 改为 `tanox.github.io/GitHub_Chinese`（与 `layout.tsx` 一致）：未配置环境变量时 sitemap / robots 不再指向旧仓库地址。

### Chore
- 版本展示位同步至 1.13.32：单一版本源 `src/userscript/version.js`、`package.json` / `package-lock.json`、`README.md`、`docs/*.md` 横幅、`prototype/*.html` 展示位，并重建用户脚本产物。

---

## [1.13.31] - 2026-11-07

### Docs
- 全量文档一致性复审（21 个 md、0 断链）：`docs/project.md` 量化表按命令实算全面更新——`src/` 源码文件数 157→180、总行数 12695→15009、产物 195.93→197.90 KB、单元测试 162→170 用例，实算标注由 v1.13.22 刷新为 v1.13.30，当前版本日期修正为 2026-11-07。
- 复核确认（无需改动）：`development.md` §2 命令表与 19 个 npm scripts 完全一致；§6.2 CI 描述与 ci-cd.yml（自动发布模式）一致；§7 测试规范与 `tests/` 实况一致；`collect-service.md` 的 engines / 依赖版本 / 测试与 lib 文件引用全部属实；`coding-style.md` 数值（函数 150 / 参数 5 / 复杂度 30 / `curly: multi-line`）与 `eslint/rules/core.js` 一致；CHANGELOG 与 code-review 模块无失真残留。

### Chore
- 版本展示位（单一版本源、package.json / lock、README、docs 头部、原型标题与页脚）同步至 1.13.31，并重建用户脚本产物。

---

## [1.13.30] - 2026-11-07

### CI/CD
- **Release 全自动发布**：`release` 作业由「仅 tag push 触发」改为 **`push main` 且 build / integration / security 三个检查作业全绿后自动发布**（`push v*` tag 仍可触发，且校验 tag 版本与 `package.json` 一致）。版本号取自单一版本源并经 `check-version-consistency.cjs` 校验；发布时自动创建 `v<版本号>` tag，上传用户脚本产物与 `GitHub_zh-cn_v<版本号>.zip` 发布包（旧命名 `GitHub_i18n_*` 修正对齐现名）。
- **幂等护栏**：以「`v<版本号>` tag 是否已存在」判断发布状态，已发布版本自动跳过，重复触发不会重复发布；要发布新内容必须 bump 版本号。
- **发布并发安全**：`release` 作业改用独立并发组（`release-<ref>`、排队不取消），连续推送 `main` 时不会因流水线取消而丢失发布。

### Docs
- `docs/development.md` §3.2 / §6.2 / §8.4 同步自动发布模式：发布步骤简化为「bump 版本 + CHANGELOG + 重建产物 → 推送 main → CI 全绿自动 Release」；明确禁止手工在 GitHub 创建 Release。

---

## [1.13.29] - 2026-11-07

### Docs
- 任务清单收口核对（2026-11-07）：`docs/tasks.md` Open 清单确认为空、无已完成任务待迁移，登记核对记录并更新时间戳；无剩余任务待推进。
- 修正审查模板失真：`docs/code-review/CHECKLIST.md` 与 `STANDARDS.md` 的函数行数阈值由「≤ 100 行」更正为「≤ 150 有效行」（对齐 `eslint/rules/core.js` 的 `max-lines-per-function`），失效章节号 §5.6/§5.8 更正为实况（文件 ≤200 行由 `npm run lint:length` 强制）。

### Chore
- 版本展示位同步至 1.13.29（`package.json` / `package-lock.json` / `src/userscript/version.js` / README / docs / 原型），重建用户脚本产物。

---

## [1.13.28] - 2026-11-06

### Added
- **页脚版本与 build 编号规范（用户 2026-11-06 更新）**：应用页脚统一展示 `V<语义版本>· build <10 位编号>`（如 `V1.2.3· build 2611051259`）；build 编号格式由 12 位 `yyyymmddhhmm` 改为 **10 位 `yymmddhhmm`**（两位年+月+日+时+分）。
- 新增 `src/lib/build-id.js` 作为 build 编号生成的唯一实现，`next.config.mjs` 注入 `NEXT_PUBLIC_BUILD_ID`，`Shell.tsx` 在注入缺失时按同一规则即时生成兜底，保证 dev/build 均生效、格式恒定。
- 三个静态原型页脚按同一格式展示版本与 build 编号，由内联脚本依文件最后修改时刻生成；移除旧的「更新日期」展示位。
- 新增 `tests/build-id.test.mjs`（10 位编号、应用/原型页脚格式、语义化 id 与规范正文一致性）与 Cookie 域名边界回归用例。

### Fixed
- **安全**：`url-guard.js` 拒绝 IPv4-mapped / IPv4-compatible IPv6（`[::ffff:127.0.0.1]`）、尾点域名（`localhost.`）等 SSRF 绕过向量；`page-navigation-utils.js` 的 cookie 域名改为点边界匹配，防止登录态外泄到 `evilgithub.com`；`har-import.cjs` 域名白名单同步收紧；`global-error.tsx` 生产环境仅展示错误参考码。
- **安全**：移除 `fetcher.js` 中无法通过真实产物校验的硬编码占位哈希（本就只 warn 不阻断），改为仅在登记可信哈希时校验且失败即中止；同时修复超时定时器泄漏。
- **正确性**：`dictionary-processor.js` 修复 stdout/stderr 跨 chunk 断行、spawn `error` 未监听、取消/超时后误发 `done`；`useCollector.ts` 的 done 事件不再把失败收尾误报为 100% 成功；`sse-stream.ts` 实现 `cancel()` 并清理心跳/监听；独立采集服务改用 `res.on('close')` 感知断连。
- **正确性**：`recovery.js` 支持异步恢复函数（await 后判断重试），`translator.js` 的恢复结果可正确结算外层 Promise；`lifecycle.js` 用稳定引用注销卸载监听；三处导出改为共用 `download-json.ts`，延后 `revokeObjectURL` 避免下载被取消；`HistoryCompare` / `MergePatchPanel` 修复状态残留与索引越界。
- **性能**：批量采集下传取消信号，断连即关闭在飞页面并停止后续批次；`extract-html-text.js` 每次解析后关闭 jsdom window；`api-guard.ts` 非法限流参数回退默认值（避免 `count > NaN` 使限流静默失效）；移除与 CSP `frame-ancestors` 冲突的 `X-Frame-Options`；`collect-dict.cjs` 捕获 CLI 主函数的 Promise rejection。

### Docs
- `docs/coding-style.md` §15 重写为 10 位 build 编号规范；`docs/development.md` 环境变量表与 `docs/prototype.md` 同步；README 补充说明；项目记忆新增页脚规范条目。
- 语义化 id：根布局 `app-root`/`app-body`、页脚 `site-footer-meta`/`site-footer-version`/`site-footer-build`、页面内容区 `page-<导航项>`、预览表 `preview-body`；原型页脚 `*-footer-version`/`*-footer-build`；概览能力清单 id 由数字索引改为语义标识。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README / docs 版本行与原型展示位同步至 1.13.28，重建用户脚本产物，并恢复被误删但 `npm ci` 必需的 `package-lock.json`。

---

## [1.13.27] - 2026-11-05

### Docs
- `docs/tasks.md` 精简为**纯未完成任务清单**：移除残留的已完成任务状态描述与引用，仅保留「未完成任务（Open）」空清单 + 登记格式说明；已交付任务统一归档于 `docs/tasks-done.md`。

### Chore
- 版本展示位同步至 1.13.27 并重建用户脚本产物。

---

## [1.13.26] - 2026-11-05

### Added
- **W5 决议与交付（无浏览器采集架构）**：维护者在「自托管服务 / 无头浏览器池化 / 纯客户端增强」三路径中决议采纳**自托管服务**——复用既有 `server/collect-service`（Express + SSE，零额外核心开发），作为 serverless（EdgeOne / Vercel）无浏览器环境下的采集替代路径。
- 新增唯一权威文档 `docs/collect-service.md`：背景与定位、架构与数据流图、服务端部署（前置要求 / 启动 / 环境变量表 / 接口契约 / 进程保活与反代）、Next 侧接入（启用代理 / 鉴权成对配置契约 / 两层鉴权说明）、验证与排查（健康检查 / 联调 / 常见故障表）、安全建议。

### Docs
- `docs/README.md`：SSOT 分工表、文档地图与「按任务找文档」补入 `collect-service.md` 与 `tasks-done.md` 条目；修正此前发版遗漏的版本行（1.13.24 → 1.13.26）。
- `docs/architecture.md`：数据流要点新增「无浏览器采集（W5 决议）」条目并指向权威文档；`docs/project.md` 任务注记更新为「T1–T39 与 W5 均已交付」。
- `docs/tasks.md`：W5 从「阻塞·待定」迁移至已交付，当前无开放任务；`docs/tasks-done.md` 补 W5 交付留痕（v1.13.26）。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README / docs 版本行与原型展示位同步至 1.13.26（含修正 `docs/project.md` 指标表漏改的「当前版本 1.13.24」），并重建用户脚本产物。

---

## [1.13.25] - 2026-11-05

### Docs
- 任务清单治理：新建 `docs/tasks-done.md` 归档 T1–T39 与 v1.13.24 文档治理等已交付任务（里程碑索引 + 重点验收留痕）；`docs/tasks.md` 收敛为仅保留唯一开放任务 W5，并补充其架构决策路径（自托管服务 / 无头浏览器池化 / 纯客户端增强）。
- `docs/tasks.md`、`docs/tasks-done.md` 版本行与更新日期同步至 2026-11-05 / v1.13.25。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README / docs 版本行与原型展示位同步至 1.13.25，并重建用户脚本产物。

---

## [1.13.24] - 2026-11-04

### Docs
- 文档治理：建立「单一权威来源（SSOT）」体系——`docs/README.md` 重写为索引 + SSOT 分工表 + **统一术语表**（用户脚本 / 词典采集工作台 / 词典 / 脚本注入器等收口，消除「插件 / 油猴脚本 / 词库 / 探针注入」等混用），并新增文档维护义务。
- `docs/coding-style.md` 全量重写并以代码实况为准：修正函数行数（150 有效行）/ 参数（5）/ 圈复杂度（30）/ `curly: multi-line` 等与 ESLint 配置不符的数值；补齐缺失章节——目录组织与新文件归属、命名约定总表、import 顺序与循环依赖、错误处理与日志（脱敏）、异步与竞态、TypeScript/React 规范、API 路由规范（校验 / SSE / 鉴权限流）、CSS 组织（17 模块）、可访问性（axe）、性能预算、依赖引入、安全红线。
- `docs/development.md` 全量重写：环境与前置要求、环境变量表、完整命令速查（对齐 `package.json` 19 个脚本）、分支管理（main / 可选 develop / 功能分支命名与工作流）、提交信息格式（11 类 type、scope kebab-case）、代码审查流程（角色 / 1 approval / SLA / merge commit）、CI 7 作业实况（lint→build/integration/security→release/deploy-pages/notify，tag 触发发布）、测试规范（`node --test` + `tests/` 目录约定）、版本发布清单、文档同步义务。
- `docs/project.md`、`docs/architecture.md`、`docs/prototype.md` 修正全部失效路径与失真描述：`src/userscript/main.js`→`main/index.js`、`configUI.js`→`ui/configUI/`、删除不存在的 `/design` 路由（六页→五页）、`/dict-manage`→`/dictionary/manage`、`data/collect-history.json`→`docs/collect-history.json`、移除虚构的 `scripts/validate-bundle.cjs` 与 `public/css/*` 引用（补迁移注记）。
- 消除规范正文六处重复定义：分支策略 / 提交格式收敛到 `development.md`，编码规范收敛到 `coding-style.md`，审查标准收敛到 `code-review/STANDARDS.md`，命令表镜像 `package.json`，PR 模板 / CI YAML / CODEOWNERS 不再复制，`project.md` 版本同步清单与文档索引改为指向权威来源。
- `docs/code-review/`：修正失效链接（`PR-TEMPLATE.md`、`ci.yml`）、移除虚构 CODEOWNERS 与 CI YAML 副本（改为引用真实配置）、分支 / 提交规范改为引用 development.md、hotfix 流程对齐真实分支策略、版本行与更新日志刷新。
- `README.md` 修正失真项目结构树（src 根级误列用户脚本模块）、文档表补全 code-review 与 docs 索引；`CONTRIBUTING.md` 重写为入口 + SSOT 引用，保留词典贡献等独有内容，修正审查 SLA 与安全报告指引。

### Fixed
- `package.json` 的 `main` 指向不存在的 `src/userscript/main.js` → 修正为 `src/userscript/main/index.js`。
- CI `build` 作业引用的 `npm run validate` 脚本不存在（必然失败）→ 新增 `validate` 脚本（复用 `tests/smoke.test.cjs` 产物校验），并在 build 作业中先执行 `build:userscript` 再校验上传，产物不再依赖仓库已提交版本。
- `.husky/pre-commit` 钩子缺失导致 lint-staged 从未生效 → 补齐钩子。
- `.github/CODEOWNERS` 大量失效路径（`/src/core/*`、`/src/main.js`、`/babel.config.json` 等旧结构）→ 按 `src/userscript/` 实际结构重写。
- PR 模板过时的测试措辞与 Issue 模板过时的版本示例修正。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README / docs 版本行与原型展示位同步至 1.13.24，并重建用户脚本产物。

---

## [1.13.23] - 2026-11-04

### Style
- 原型 id 全面规范为 kebab-case（`docs/coding-style.md` §5.9）：`prototype.html` 15 个、`wireframes.html` 6 个、`app.html` 28 个 camelCase id 改为 kebab-case，并同步更新 `id` 属性、`getElementById` / `$('#…')` 引用、CSS 选择器与 ARIA 关联；JS 动态创建的 Toast 元素 id `protoToast` → `proto-toast`。重命名后校验：0 残留 camelCase id、无重复 id、无断裂 ARIA 引用、三个文件内联 JS 语法检查全部通过。

### Docs
- 全量文档「适用版本」行统一同步至 1.13.23（`docs/README.md`、`docs/architecture.md`、`docs/coding-style.md`、`docs/development.md`、`docs/project.md`、`docs/prototype.md`、`docs/tasks.md`），消除文档与发布版本脱节。

### Chore
- 单一版本源 `src/userscript/version.js`、`package.json`、`package-lock.json`、README 版本行与原型展示位（标题 / 品牌 / 页脚 / 文件头）同步至 1.13.23，并重建用户脚本产物。

---

## [1.13.22] - 2026-11-04

### Fix
- `useCollector`：组件卸载时中断在飞 SSE 请求（修复卸载后继续写入状态）；被新请求中断的旧请求不再把 `isProcessing` 提前置回 false（修复连发请求时按钮提前解锁的竞态）。
- `sse-stream`：错误兜底分支的 `controller.enqueue` 自带 try/catch，流已因客户端断开而出错时不再二次抛异常。
- `api-guard`：限流桶淘汰改为「先清过期桶，再按 resetAt 淘汰最旧桶」，不再整表 `clear()`——消除攻击者借大量伪造 IP 制造「限流重置」窗口绕过限流的可能。
- `DictionaryHelper`：建议请求增加 15s 超时兜底（超时提示「请求超时」），服务端挂起时 UI 不再永久 loading。
- `page-navigation-utils.applyCookies`：注入前校验 cookie 结构，非对象 / 缺 name 的畸形条目直接跳过，不再注入 `name="undefined"`。
- `collect-service`：`/api/collect` 对 `body.data` 做字符串类型守卫，非字符串输入降级为空串，不再依赖外层 catch 兜底。

### Security
- `prototype/app.html`：新增 `esc()` HTML 转义助手，词典浏览与管理台表格渲染动态值（含「新增词条」模态输入）前统一转义，消除原型内自注入 XSS。

### Style
- 全工作台补齐语义化 `id`（§5.9）：Shell 顶栏 `collector-topbar`、Dashboard `dashboard-card`/`dashboard-progress`/`engine-terminal`、词典管理台 `dict-manage-root`/`dict-stats`/`dict-actions`/`dict-table`/`dict-export-bar`/`dict-patch-preview`/`dict-history-result`/`dict-helper-root`、概览页 `overview-stats`/`overview-trend`/`overview-spec-*`、`loading-root`/`not-found-root`/`global-error-root`；camelCase id 规范为 kebab-case（`toastContainer`→`toast-container`、`previewContainer`→`preview-container`、`termCount`→`term-count`）。
- 原型补齐骨架容器语义化 `id`：`wireframes.html`（`wf-topbar`/`wf-main`/`wf-footer`）、`app.html` 各功能区 section（`overview-cap-section`、`coverage-files-section`、`coverage-detect-section`、`coverage-gaps`、`coverage-duplicates`、`design-tokens-section`、`design-buttons-section`、`design-badges-section`）。

### Refactor
- 拆分超 200 行样式文件（门禁此前未覆盖 CSS）：`cards.css`（335 行）→ `cards-data-center.css` + `cards-probe.css`；`dictionary.css`（270 行）→ `dictionary-manage.css`；`layout.css`（215 行）→ `footer.css`；`layout.tsx` 注册新模块，外部行为不变。
- 行数门禁 `check-file-length.cjs` 纳入 `.css` 扩展名，防止样式文件超限漏检。
- 补齐文件头注释版本字段：`Shell.tsx`、`TopNav.tsx`、`Dashboard.tsx`、`main/index.js`（修正 `@file` 路径）、`main/lifecycle.js`；`layout.tsx` 补 `@date/@author`。
- `prototype/prototype.html` 内联脚本块头 `@version 1.9.24`（10 处）同步为当前版本。

### Docs
- 修正 `docs/project.md` 过期指标：lint 0 error、`tsc --noEmit` 通过、单元测试 162 用例全绿、Next 构建通过、原型资源数 3 个自包含 HTML、工作台路由 5 个（`/design` 已裁撤，设计系统展示保留于原型）。
- `docs/coding-style.md` §5.12 更新为「页脚展示版本号 + build 编号（构建时自动注入）」，与 v1.13.21 落地的全局规范对齐。

### Chore
- `layout.tsx` `metadataBase` 旧仓库名 `GitHub_i18n` 修正为 `GitHub_Chinese`。
- 单一版本源 `src/userscript/version.js`、`package.json`、README 与 `docs/project.md`、`docs/coding-style.md` 适用版本行同步至 1.13.22，原型展示位同步至 1.13.22，并重建用户脚本产物。

---

## [1.13.21] - 2026-11-04

### Fix
- 修复集成测试在 Windows 下 `spawn('npx')` 触发 ENOENT 并空等 120 秒的问题：改用 `process.execPath` 执行本地 `node_modules/next/dist/bin/next`，监听 `error` / `exit` 快速失败，超时缩短至 60 秒。
- 修正 a11y 覆盖失真：`tests/a11y.test.mjs` 不再硬编码已删除的 `/design` 路由，改为自动发现 `.next/server/app` 下真实静态产物；动态渲染页由集成测试对真实服务 HTML 断言，覆盖 `/`、`/overview`、`/coverage`、`/dictionary`、`/dictionary/manage` 共 5 个路由，消除 3 个永久跳过用例。
- 抽离 `tests/helpers/axe-html.mjs` 作为单元测试与集成测试共用的 axe 断言模块。
- 隔离集成测试写入：`scripts/dict-report.cjs` 支持 `COLLECT_HISTORY_FILE` 环境变量，集成测试把采集历史重定向到 `.tmp-integration-history.json`（已被 `.tmp-*` 忽略）并在结束时清理，避免真实 `/api/collect` 请求污染 `docs/collect-history.json`。

### Feat
- 页脚按全局规范改展示 `v{VERSION}` + `build {yyyymmddhhmm}`：`next.config.mjs` 在 dev / build 启动时自动生成并注入 `NEXT_PUBLIC_BUILD_ID`，注入缺失时回退为版本号，移除「更新时间」展示。

### Chore
- `.gitignore` 以通配规则忽略本地验证输出（`*-out.txt` / `.*.log` / `.*.txt`）。
- 单一版本源 `src/userscript/version.js`、`package.json`、README 与 docs 适用版本行同步至 1.13.21，并重建用户脚本产物。
- 同步原型展示位（`prototype/app.html`、`prototype/wireframes.html`、`prototype/prototype.html` 的页面版本徽标）至 1.13.21，消除原型与发布版本脱节。

---

## [1.13.20] - 2026-11-04

### Docs
- 统一仓库地址引用：README、`package.json`（`repository`/`bugs`/`homepage`）与 `CONTRIBUTING.md`、`docs/project.md` 由旧名 `Tanox/GitHub_i18n` 改为实际仓库名 `Tanox/GitHub_Chinese`（旧名已 301 重定向，链接仍可用，本次规范化以消除歧义）。保留代码中的 `window.GitHub_i18n` 全局变量名不变。
- 修正 README「命名与兼容性说明」中「仓库地址仍为 GitHub_i18n」的过时陈述，反映仓库已更名为 `GitHub_Chinese`。
- 通过 GitHub API 更新仓库 About 信息：描述重写为更丰富的中文简介；标签（topics）由 5 个扩充至 13 个（覆盖 github / chinese / localization / i18n / translation / userscript / tampermonkey / greasemonkey / browser-extension / github-translation / zh-cn / web / javascript）。

### Chore
- 单一版本源 `src/userscript/version.js` 的 `VERSION` 与 `package.json` 同步 bump 至 1.13.20。

---

## [1.13.19] - 2026-11-04

### Fix
- 修复 TypeScript 严格类型检查 4 处错误：`src/userscript/version.d.ts` 补声明 `BUILD_DATE`（此前 `Shell.tsx` 页脚导入报错）；`src/app/sitemap.ts` 移除对已删除 `/design` 路由的死链引用（避免 404）；补齐缺失的 `recharts` 依赖（`/overview` 趋势图依赖）；清理 `.next` 陈旧校验器缓存。
- 移除 `sitemap.ts` 中指向已废弃 `/design` 路由的条目，与 `navItems.ts`（仅 5 个项目板块）保持一致。

### Refactor
- 拆分超 200 行的 `src/components/DataCenter.tsx`（244 行）：抽离预设常量至 `src/components/data-center/presets.ts`、词条导出工具至 `src/components/data-center/download-terms.ts`，主文件降至约 170 行，保持导出契约不变。

### Docs
- 同步 `docs/*.md` 与 README 的版本行至 1.13.19，修正「当前版本」陈述与发版日期。
- 修正 README / `docs/README.md` / `docs/project.md` / `docs/development.md` / `docs/architecture.md` 中指向不存在的 `prototype/prototypes/index.html` 的引用，改为真实文件 `prototype/prototype.html`（CHANGELOG 历史记录保持原样）。

### Chore
- 单一版本源 `src/userscript/version.js` 的 `VERSION` / `BUILD_DATE` 与 `package.json` 同步 bump 至 1.13.19。

---

## [1.13.18] - 2026-10-03

### Feat
- 新增高保真原型 `prototype/app.html`：把工作台其余 5 个模块合并为单文件汇总原型（内联同源设计系统、单文件评审），覆盖 `/overview` 概览、`/coverage` 覆盖率与缺口看板、`/design` 设计系统展示、`/dictionary` 词条字典浏览、`/dictionary/manage` 词典管理（CRUD）。
- `app.html` 含 SPA 顶部导航切换、KPI 数字滚动、采集趋势图、覆盖率环形与逐项进度、词条实时检索、模态新增/编辑/删除与 toast 反馈。

### Fix
- `wireframes.html` 补充缺失的 `@keyframes wf-ping`（业务组件 b-engine 的 Processing 脉冲此前无动画），并补齐 `:focus-visible` 统一焦点描边（使用规则已声明，此前 CSS 未实现）。
- **T39 页脚更新日期单一来源化**：`src/userscript/version.js` 新增 `BUILD_DATE` 单一来源（与 `VERSION` 同步），`src/components/Shell.tsx` 页脚「更新时间」改用 `BUILD_DATE`，消除此前硬编码 `2026-10-03` 的漂移（版本号早已取自 `VERSION`，符合 `docs/coding-style.md` §5.12）。

---

## [1.13.17] - 2026-10-03

### Refactor
- 原型单文件化：将 `prototype/assets/` 下 10 个 CSS（聚合 `prototype.css` + 9 个模块）全部内联进 `prototype/prototypes/index.html` 的 `<style>`，删除 `prototype/assets/` 与 `prototype/server.js` 预览服务器；原型成为单个自包含 HTML 文件（无外部依赖 / 无脚本 / 无服务器），与应用代码（`src/` / `server/` / `scripts/`）完全分离，直接用浏览器打开即可预览。
- 移除 `npm run dev:prototype`；`eslint` 扫描范围、`scripts/check-file-length.cjs` 的 `ROOTS` 与 `eslint.config.js` 忽略项同步回退（`prototype/` 已无 JS 文件）。`server/` 目录仅保留独立采集服务 `collect-service`。

---

## [1.13.16] - 2026-10-03

### Docs
- 任务单源收口：将 `docs/project.md`「活动任务」内联清单（T18/T21，已交付，属漂移）迁移至 `docs/tasks.md` 并删除冗余条目；确立 `docs/tasks.md` 为所有任务记录的唯一来源。
- `docs/tasks.md` §1 开放任务现仅列 **W5**（serverless 无浏览器架构阻塞·待定）为唯一未完成项；其余 T1–T38 保持已交付。
- `docs/project.md` 头注释同步至 1.13.16（移除冗余任务条目，改为指向 tasks.md 的指针）。

---

## [1.13.15] - 2026-10-02

### Docs
- 在 `docs/coding-style.md` 新增 §5.12「页脚版本信息展示」规范：应用页脚区须展示版本号（取自 `src/userscript/version.js` 的 `VERSION`）与更新日期，并带语义化 `id`。
- 同步 README 版本徽章至 1.13.15（修正 v1.13.14 遗漏同步的漂移）。

---

## [1.13.14] - 2026-10-02

### Refactor
- 原型系统去耦：将原型预览服务器由 `server/prototype.js` 迁移至 `prototype/server.js`，并移除其对采集引擎 `collector-core.js` 的引用与 `/api/collect`、`/api/batch-collect` 接口，使原型回归纯静态高保真预览，不再触及采集工具核心。
- `server/` 目录现仅保留独立采集服务 `collect-service`，职责单一；`npm run dev:prototype` 指向 `prototype/server.js`，ESLint 与 200 行门禁同步覆盖 `prototype/server.js`。

---

## [1.13.13] - 2026-10-01

### Docs & Chore
- 清理预存 ESLint 错误：`tests/batch-collector.test.mjs` 两处 `for await` 排空循环的 `_` 未使用（`no-unused-vars`），补充禁用后 `npm run lint` 回归 0 error（TS `tsc --noEmit` 亦 0 error）。
- 同步全部文档头版本行至 1.13.13（以 `src/userscript/version.js` 为单一版本源）：`project` / `architecture` / `coding-style` / `development` / `prototype` / `docs/README` / `README`。
- 登记 T37（文档与记忆整理，已于 v1.13.12 会话交付）与 T38（清理预存 lint 错误，本版交付）至 `docs/tasks.md`。

---

## [1.13.12] - 2026-10-01

### Docs
- 规范文档与记忆文档整理（统一术语与排版、删除矛盾/过时内容、补齐缺失规范）：
  - 测试框架统一为 Node 内置 `node --test`（去除 `architecture.md` 过时的 Jest 描述，与 `development.md` 一致）。
  - 导航布局统一为顶部 `TopNav`（去除 `project.md`/`architecture.md`/`prototype.md` 中已删除的 `Rail`/`MobileNav` 描述，与 `src/components/navItems.ts` 的 6 项 `NAV_ITEMS` 一致）。
  - 页面数统一为 6（`console`/`overview`/`coverage`/`design`/`dictionary`/`dict-manage`），修正 `architecture.md` 路由表与 `prototype.md` 的「四页」描述。
  - 函数长度阈值统一为 ≤100 行、单文件 ≤200 行（修正 `docs/README.md`、`code-review/STANDARDS.md`、`code-review/CHECKLIST.md` 中「函数<50/文件<300」与 `coding-style.md` 的冲突）。
  - `docs/README.md` 索引补入 `code-review/` 审查模块；lint 门禁表述对齐当前 2 个已知预存错误。
  - 版本展示位统一对齐至 v1.13.12（以 `src/userscript/version.js` 为单一版本源；`package.json` 已一致）。
- 记忆文档：以 `.codebuddy/memory/MEMORY.md` 为耐久事实源，新增「关键决策时间线 / 可信度」与「易失效数据警示」章节；每日日志保留为原始时序档案。

---

## [1.13.11] - 2026-10-01

### Docs
- 审查并更新项目文档：统一各规范文档版本展示位至 v1.13.11
- 刷新 `docs/project.md` §量化指标为实算值（src 文件数 157 / 行数 12695 / 孤立模块 1 / 代码检查 2 error / 单元测试 170 用例 / 页面路由 6 等）
- 修正 §量化指标中「类型检查通过 / Next 构建告警 0」为如实陈述（`next build` 类型检查当前存在 4 个 TS 错误，构建未通过；属已知预存问题）
- 修复 `docs/project.md`、`docs/prototype.md` 两处死链
- 在 `docs/README.md`、`docs/project.md`、根 `README.md` 索引补入 `tasks.md`

---

## [1.13.10] - 2026-10-01

### Feat（T18 采集源扩展 · 登录态 / HAR 导入 / 覆盖扩展）
- **T18-a 登录态 cookie 注入**：`collectFromUrls` 新增 `cookies` 选项，经 `batch-collector → page-navigation.applyCookies` 在导航前注入，仅注入与目标主机匹配的 cookie（`page-navigation-utils.js` 抽离纯函数）。API `batch-collect` 请求体可选 `cookies` 字段；独立采集服务支持 `GITHUB_ZH_COOKIES` 环境变量；`collector-logic.ts` 补充 `CookieInput` 类型。
- **T18-b HAR / 会话导入**：新增 `scripts/har-import.cjs`，从 HAR 解析 GitHub HTML 响应体（含 base64 解码），复用 `extract-html-text.js`（Node 端 jsdom 提取器，与浏览器端一致降噪）与 `collect-dict.cjs` 清洗管线产出待翻译词条，离线补采无需浏览器。
- **T18-c 覆盖更多 UI 区域**：`extractPageText` / `extractVisibleText` 作用域根改为「主根 + 主根之外全局头部（header / .AppHeader / .js-header-wrapper）」并集，确保旧版 / 部分页面顶部导航文案被纳入；导出 `UI_REGION_SELECTORS` 声明覆盖区域。
- **拆分合规**：`page-navigation.js` 超出 200 行，抽离纯逻辑至 `page-navigation-utils.js`（再导出保持 import 稳定）；`extract-html-text.js`、`har-import.cjs` 为新增模块。
- 单测新增 10 例（`page-navigation` 2、`batch-collector` 2、`extract-html-text` 3、`har-import` 2、`extract-page-text` 1），总计 165 用例（164 通过 / 1 a11y 跳过）。

---

## [1.13.9] - 2026-10-01

### Feat（T20 合并入库 · T23 历史对比 工作台 UI 接入）
- **T20 合并入库 UI**：「词库管理」页导入区新增「生成入库补丁」——基于 `buildDictionaryPatch` 计算 added / updated 分离补丁（`dictionary-io.js`），预览 PR 式 diff 并下载 `dictionary-patch.json` 供手动入库到 `src/dictionaries/`，不写服务器词典文件。复用 T24 的解析与合并能力。
- **T23 历史对比 UI**：服务端 `page.tsx` 只读读取 `docs/collect-history.json` 并传入客户端；新增 `HistoryCompare` 组件选择任意两轮进行词条级对比（added / removed / changed，基于 `diffDictionaries`），无 snapshot 时优雅降级提示。
- **管理器拆分（<200 行规则）**：原 `Manager.tsx`（317 行）拆分为 `Manager`（编排）+ `DictTable`（展示）+ `MergePatchPanel`（导入/合并/补丁）+ `HistoryCompare`（历史对比），各组件单一职责。
- 纯函数 `src/lib/dictionary-io.js` 新增 `buildDictionaryPatch` / `applyPatch` / `renderDiffPreview` / `diffDictionaries`；`tests/dictionary-io.test.mjs` 补充 4 例（共 11 例全过）。

---

## [1.13.8] - 2026-10-01

### Feat（T19 / T24 / T25 工作台 UI 接入 · 词库管理台）
- 新增「词库管理」页（`/dictionary/manage`，服务端 `Shell` + 客户端岛 `Manager`）：浏览合并词典，支持关键字搜索 / 排序 / 批量选择。
- **T25 搜索与批量操作**：英文键或中文值关键字搜索（大小写不敏感）、排序、批量选择与「导出选中」。
- **T24 导入导出增强**：导出全量 / 已审阅 / 选中词条为 JSON；导入扁平对象或 `[{key,value}]` 数组，解析后仅产出合并结果（`dictionary-merged.json`）供手动入库到 `src/dictionaries/`，不直接写服务器词典文件。
- **T19 审阅状态机**：词条级审阅勾选，状态持久化至 `localStorage`（键 `ghzh:dict-review`），离线可用。
- 纯函数模块 `src/lib/dictionary-io.js`（toEntries / filterEntries / sortEntries / mergeDictionaries / parseImportedDictionary）并补 `tests/dictionary-io.test.mjs`（7 用例）。
- 导航新增「词库管理」项；`dictionary.css` 补充管理台样式类。

## [1.13.7] - 2026-10-01

### Refactor（修复 file+dir→index.js 迁移的引用深度与误改写）
- 修复 9 处 `X.js`+`X/` 收敛为 `X/index.js` 后被迁文件内部相对引用深度错误：指向被迁目录【内部】兄弟文件的引用（如 `config/performance.js`、`config/selectors.js`、`main/lifecycle.js`、`updateNotification/store.js`、`versionChecker/fetcher.js`、`configUI/styles|components|store|renderer|bootstrap`、`errorHandler/constants|recovery`、`virtualDom/manager`、`selectorUtils/patterns|matchers`、`tools/*`）被错误加深为 `.././X`，导致 `resolveSpec` 解析不到目标、依赖图断裂（92→50 模块）。改为基于文件存在性的确定性重算，统一修正为规范相对路径。
- 审计并回退 refactor 全局 `.js`→`/index.js` 改写造成的误改：非迁移文件 `page-monitor/domObserver.config.js` 被误改为 `domObserver.config/index.js`（实际是文件），已回退为 `domObserver.config.js`，使其重新纳入打包。
- 修正 `@/version` 悬空别名：`src/lib/project-metrics.ts`、`src/components/Rail.tsx` 在 v1.13.6 引擎迁出后 `@/version` 已失效，统一改为 `@/userscript/version`（`src/version.js` 已迁至 `src/userscript/version.js`）。
- 构建恢复：依赖图重新纳入 92 个模块，产物 `build/GitHub_zh-cn.user.js` 体积与结构回归基线；`node --test`（144 用例：143 通过 / 1 跳过 / 0 失败）与 `tsc --noEmit` 全绿。

---

## [1.13.6] - 2026-10-01

### Refactor（用户脚本引擎整体迁入 src/userscript/，与 Next 工作台分离）
- 将用户脚本引擎（核心翻译运行时）从 `src/` 顶层整体迁移至 `src/userscript/`：`core/`、`page-monitor/`、`translation-core/`、`ui/`、`versionChecker`（`.js`+dir）、`updateNotification`（`.js`+dir）、`config`（`.js`+dir）、`main`（`.js`+dir）、`version.js`、`versionUtils.js`、`version.d.ts`。
- 共享模块 `src/dictionaries/`、`src/utils/` 留在 `src/` 根：`dictionaries` 同时被引擎与 Next 工作台（`app/`、`lib/`）复用，`utils` 被引擎与 Next 服务端（`lib/collect-service-client.js` 的 logger）复用；引擎内对这两者的相对引用深度统一 +1。
- 删除空死目录 `src/server/`（真实采集服务位于 `server/collect-service/`）。
- `build.cjs` 入口 `ENTRY_FILE` 由 `src/main.js` 改为 `src/userscript/main.js`，版本读取由 `src/version.js` 改为 `src/userscript/version.js`；`src/userscript/main.js` 依赖图仍纳入 92 个模块，产物 `build/GitHub_zh-cn.user.js` 体积与结构不变。
- 测试 `tests/` 对引擎的引用由 `../src/<module>` 改为 `../src/userscript/<module>`；`tests/smoke.test.cjs` 版本读取路径同步。
- Next 工作台（`app/`、`components/`、`hooks/`、`lib/`、`proxy.ts`）与 `src/dictionaries`（`@/dictionaries` 别名）、`src/utils` 引用均不受影响，`tsconfig` 的 `@/*` 别名无需变动。
- 新增相对引用解析校验：确认 `src/` 下全部相对 import/require 均可在磁盘解析；`npm run build:userscript` 与 `node --test`（144 用例）全绿。

### Docs
- README 与 `docs/` 下规范文档中对 `src/version.js`、`src/main.js`、`src/core`、`src/translation-core`、`src/ui`、`src/config` 等已迁移模块的引用统一改为 `src/userscript/...`；版本单一源说明同步至 `src/userscript/version.js`。
- 版本号 bump 至 1.13.6（结构调整，refactor=patch）。

---

## [1.13.5] - 2026-09-30

### Docs（合并 PROGRESS.md 至 project.md 后删除）
- 将 `docs/PROGRESS.md` 的非任务内容并入 `docs/project.md`：量化指标表（§1.1）、迭代记录（§4）、版本与文档同步清单（§7）、路线图（§9）。架构现状（§2）与命令速查（§6）已分别收口于 `docs/architecture.md` / `docs/development.md`，不再重复迁移，避免信息丢失且消除文档冗余。
- 删除 `docs/PROGRESS.md`；同步清理活跃交叉引用（`docs/README.md`、`docs/project.md`、`README.md`、`docs/tasks.md` 中对 PROGRESS.md 的链接与说明）。
- 此后项目进度类内容收口为：`docs/project.md`（概览 / 指标 / 迭代 / 路线图）、`docs/tasks.md`（任务唯一清单）、`CHANGELOG.md`（变更唯一归处）。

## [1.13.4] - 2026-09-30

### Fix（浏览器启动失败错误码语义拆分）
- `collector-core.js` 接入浏览器池后，三种获取失败原因（puppeteer-core 未安装 / 无 Chrome/Edge 可执行文件 / Chromium 进程启动异常）统一上报 `MISSING_DEPENDENCY`（1001），导致依赖齐全但因权限、沙箱等原因启动失败时，前端错误徽标与运维归因误指向「安装依赖」。
- 新增错误码 `BROWSER_LAUNCH_FAILED`（2003，运行时失败系列，与 FETCH_FAILED 2001 / SUBPROCESS_FAILED 2002 同档）；提取纯函数 `resolveBrowserAcquireError` 统一映射：缺 puppeteer-core 与缺浏览器二进制 → 1001（均为可选依赖缺失，消息分别提示）；`LAUNCH_FAILED` 及未知原因 → 2003。不与 2002（词典清洗子进程失败）混用。
- 前端只透传展示 `E<code>`，无数值分流，新增枚举向后兼容；`docs/prototype.md` 错误码契约清单同步。
- 测试：`collect-codes.test.mjs` 契约新增 2003；`collector-core.test.mjs` 新增 4 例映射回归（含 LAUNCH_FAILED 不等于 1001/2002、空与未知原因兜底 2003）。

### Docs（文档版本快照对齐 v1.13.4）
- v1.13.3 的文档收口提交早于本版本，`docs/` 下 7 个规范文档头部版本与 `project.md` / `PROGRESS.md` 的版本展示位仍写 v1.13.3，统一对齐至权威源 v1.13.4。
- `PROGRESS.md` 实测指标刷新：单元测试 140 → **144 用例（143 通过 / 1 跳过 / 0 失败）**；用户脚本产物 198,845 → **199,094 字节**（均经 `npm run test:unit` 与文件实长核对）。

### Docs（任务清单收口至 docs/tasks.md）
- 新增 `docs/tasks.md` 作为项目**任务唯一来源**，迁移 `docs/PROGRESS.md` §5 活动任务与各文档任务引用；`PROGRESS.md` §5 改为指向 tasks.md 的指针，`docs/project.md` 任务来源引用同步更新。
- 此后所有任务记录以 `docs/tasks.md` 为单一权威，其余文档仅引用、不再维护任务条目。

## [1.13.3] - 2026-09-30

### Fix（限流客户端 IP 头伪造可绕过每 IP 限流）
- `src/lib/api-guard.ts` 的 `clientIp` 此前无条件信任 `cf-connecting-ip` → `x-real-ip` → `x-forwarded-for`。这三个头在未经过可信边缘（Cloudflare/EdgeOne/Nginx）清洗的链路上可被客户端任意伪造：攻击者每次请求换一个头值即可落入新的限流桶，使每 IP 固定窗口限流（默认 60s/30）完全失效。
- 改为**显式 opt-in 信任模型**：新增环境变量 `COLLECT_TRUSTED_IP_HEADER`，仅读取运维声明的、由边缘保证覆写的那一个头（值如 `cf-connecting-ip`、`x-real-ip`、`x-forwarded-for`，配置大小写不敏感；XFF 仍取首段并注释要求边缘清洗）。未配置时所有匿名请求归入 `unknown` 共享桶——「宁可误限、不可漏限」，限流无法再被头值轮换绕过。
- 影响面：不配置该变量的部署，匿名流量共享一个限流桶（边缘部署应配置以恢复按真实 IP 分桶）；令牌鉴权与 429/Retry-After 行为不变。
- 文档：README 新增「API 限流与 IP 头信任」配置说明。
- 测试：`api-guard.test.mjs` 扩至 10 例，新增默认模型下轮换三类伪造头仍命中共享桶 429 的核心回归，及受信 cf/x-real-ip/XFF、受信头缺失、配置大小写不敏感等场景。

### Docs（规范文档与记忆一致性收口）
- 规范文档头版本与全局展示位统一对齐至 v1.13.3；移除已删除的 `public/`（样式已于 v1.12.9 迁入 `src/app/styles/`）与根级 `collect-dict.cjs`（已于 v1.12.8 迁入 `scripts/`）等过时路径；`development.md` 校正分支策略（无 `develop` 分支）、测试框架（Node 内置 `node --test`，非 Jest）、CI Node 版本（≥22）。
- 单元测试数经 `node --test` 实算更新为 **140 用例 / 1 跳过 / 0 失败**（PROGRESS §1.1 / §3.3）。
- `architecture.md` / `prototype.md` 的「版本历史」表改为指向 `CHANGELOG.md` 单一归处，消除与变更日志重复。

## [1.13.2] - 2026-09-30

### Fix（代码审查收尾：M1 / M2 / M5 + 安全加固）
- `src/proxy.ts`：CSP nonce 标准化——改用 `crypto.randomUUID().replace(/-/g,'')` 作为 base64 安全 nonce，仅向请求头写入 `x-nonce`（供 Next 为自身脚本注入 nonce 属性），移除冗余的请求头 `Content-Security-Policy`；`script-src` 维持 `nonce + strict-dynamic`。
- `src/lib/api-guard.ts`：限流客户端 IP 提取增强——信任链 `cf-connecting-ip` → `x-real-ip` → `x-forwarded-for` 首段；注释标注内存态固定窗口限流在 serverless 多实例下失效，需边缘层或分布式存储统一计数。
- `src/lib/browser-pool.js`（新增）+ `src/lib/collector-core.js`：浏览器实例池复用单例（M5），不再每请求 `puppeteer.launch`，降低启动开销；并发仍由 `browser-semaphore` 控制；实例意外断开自动重建。Chromium 启动参数改为仅在以 root 运行时加 `--no-sandbox`（非 root 容器提升隔离），并加 `--disable-dev-shm-usage`。
- `src/app/error.tsx`：生产环境不再向用户暴露原始异常 `error.message`（避免泄露内部路径/栈），改为展示 `error.digest` 参考码；补语义化 id（`error-boundary` / `error-detail`）。
- `src/ui/components/performanceMonitor.js`：`sectionTitle` 由 `innerHTML` 改为 DOM 构建（保留视觉），消除潜在注入隐患。
- 受影响文件头注释同步 1.13.2；全局版本源 `src/version.js` / `package.json` / `README` 同步。

## [1.13.1] - 2026-09-30

### Fix（代码审查 H1：SSRF 守卫归一化非常规 IP 字面量）
- `src/lib/url-guard.js` 新增 IPv4 字面量归一化：将十进制 / 十六进制 / 八进制 / 省略写法
  （如 `2852039166`、`0xA9FEA9FE`、`017700000001`、`127.1`）解析为标准点分十进制后再做私网判定，
  修复此前非常规形式绕过私网正则、可打云元数据（169.254.169.254）的 SSRF 漏洞。
- 保持 `guardUrl` 纯函数与同步签名，采集路由（`collector-core.js`）与浏览器请求拦截（`page-navigation.js`）调用点零改动。
- 补 `tests/url-guard.test.mjs` 边界用例：覆盖上述非常规字面量拒绝与公网 IP/域名放行。

## [1.13.0] - 2026-09-30

### Feat（独立采集服务支持 Bearer 令牌鉴权）
- 自托管采集服务暴露公网时此前无任何访问控制（默认监听 0.0.0.0，任何人可调用其浏览器采集能力）。新增 `server/collect-service/auth.js`：配置 `COLLECT_SERVICE_TOKEN` 后，Express 中间件对 `/api/*` 强制校验 `Authorization: Bearer <token>`——缺失/格式错/令牌错一律 401 并带 `WWW-Authenticate: Bearer` 质询头；令牌比较使用 `crypto.timingSafeEqual`（长度不同先短路），防止耗时枚举。`/health` 探活始终放行。
- 鉴权链路两端成对闭合：Next 侧 `src/lib/collect-service-client.js` 读取同名环境变量 `COLLECT_SERVICE_TOKEN`，配置后向采集服务携带 Bearer 头；未配置则不发该头（兼容未启用鉴权的内网服务）。只配服务端 → 401 回退本地；只配客户端 → 鉴权形同虚设，README 已写明两端必须同值成对配置。
- 默认行为不变：两端都不配时采集服务依旧开放（本机/内网场景）；启动日志在启用时提示「令牌校验已启用」，未启用时输出公网部署配置告警。
- 文档：README W5 段落新增令牌鉴权配置契约（端侧、变量名、失败模式）。
- 新增单测：`collect-service-auth.test.mjs`（7 例：Bearer 解析、恒定时间比对语义、未配置不启用、401 各分支、正确放行）；`collect-service-client.test.mjs` 扩展为 9 例（令牌携带/缺失、401 回退）。

## [1.12.13] - 2026-09-30

### Fix（代码审查非阻断建议项加固：词典助手健壮性、LLM 超时、lint 清零）
- 词典助手本地数据防崩溃：新增 `dictionary/pending.ts`，localStorage 内容收窄为 `PendingItem[]`——损坏 JSON、非数组、字段类型错误均安全降级为空列表并过滤坏元素（旧代码直接 `JSON.parse` 后渲染，脏数据可致整个客户端岛白屏）。
- 接口响应类型收窄：新增 `dictionary/suggest-response.ts`，`resp.json()` 的 unknown 结果经结构校验后才入状态（含错误消息提取），字段漂移返回「接口返回数据格式异常」而非污染视图。
- 请求竞态修复：`DictionaryHelper` 每次查询前 abort 上一个在飞请求（AbortController 存入 ref），慢响应晚到不再覆盖新查询结果；组件卸载时中断；陈旧请求的 AbortError 不再误报「网络错误」。
- 采纳去重：同 key 重复采纳改为就地替换为最新建议，不再产生重复待入库条目。
- 空态文案与实际状态一致：`SuggestPanel` 按 `llmEnabled` 区分「LLM 也无匹配」与「未配置 LLM」，删除原先自相矛盾的硬编码文案。
- LLM 请求超时：`llm-suggest.js` 经 `AbortSignal.timeout` 增加默认 10s 超时（可用 `GHZH_LLM_TIMEOUT_MS` 或 `opts.timeoutMs` 覆盖），端点挂起时按既有约定降级 null 而非永久占用请求。
- 消除魔法数：`translation-suggest.js` 置信度提取为 `CONFIDENCE` 常量（取值不变）；`llm-suggest.js` 温度/max_tokens/模型/端点提取命名常量，ESLint 0 warning。
- `logger.js` 在门面出口处定点豁免 `no-console`（门面是全项目唯一允许直连 console 的位置），全量 lint 从此 0 error 0 warning。
- 新增单测：`pending.test.mjs`（6 例）、`suggest-response.test.mjs`（5 例）、`llm-suggest.test.mjs`（6 例，含挂起端点超时回归）。

## [1.12.12] - 2026-09-30

### Fix（修复采集服务回退本地时请求体已消费导致必返 400）
- 旧实现中 `proxyCollectRequest(req, kind)` 内部 `req.text()` 消费请求体；当独立采集服务返回非 2xx、无响应体或网络错误而返回 null 时，路由随后再次 `req.json()` 必然抛错 → 400，「服务异常回退本地」实际从未执行（collect/batch-collect 同病）。
- 重构为单点读取：两个路由鉴权后先读取一次原始 body 字符串并完成 JSON/业务校验（非法仍返 400），再将 `{ body, signal }` 交给 `proxyCollectRequest` 转发；返回 null 时直接用已解析数据执行本地采集，不再触碰 Request 流。
- `collect-service-client.js` 不再接收 Request；新增 signal 已中断/AbortError 的静默分支（客户端断开不打「回退本地」告警）。
- 新增 `tests/collect-service-client.test.mjs`（7 用例）：未启用直返、成功透传 SSE 且原样转发 body、非 2xx 回退后调用方仍持有请求体（回归）、无 body/网络错误回退、中断静默。

## [1.12.11] - 2026-09-30

### Chore（server/ 纳入 lint 与行数门禁）
- 消除门禁扫描盲区：`package.json` 的 `lint`/`lint:fix` 扫描目标新增 `server/`；`scripts/check-file-length.cjs` 的 `ROOTS` 新增 `server`，独立采集服务此后受 ESLint 与 200 行上限约束。
- 清理 `check-file-length.cjs` 的 `ROOT_FILES` 中已随 v1.12.8 迁入 `scripts/` 的死配置 `collect-dict.cjs`（现仅留 `build.cjs`、`server.js` 两个根目录入口）。
- `server/collect-service/index.js` 补全头注释（@date/@author）并消除唯一 lint warning：默认端口与请求体上限提取为 `DEFAULT_PORT`/`BODY_LIMIT` 命名常量。

## [1.12.10] - 2026-09-30

### Fix（翻译建议接口补鉴权/限流）
- `/api/dictionary/suggest` 此前未接入统一门禁：配置 `GHZH_LLM_KEY` 后匿名请求可持续消耗付费 LLM 额度。现与 `/api/collect`、`/api/batch-collect` 一致，在解析参数前调用 `checkApiAccess`——默认按 IP 限流（60s/30 次，超出 429），配置 `COLLECT_API_TOKEN` 后要求 Bearer 令牌（401）；默认开放策略不变，前端词典助手无需改动。
- `api-guard.ts` 头注释适用范围补登第三路由。
- 新增 `tests/api-guard.test.mjs`（5 用例：默认放行、缺/错令牌 401、正确令牌放行、同 IP 429+Retry-After、跨 IP 桶隔离）。
- 工具链对齐成文规范：`eslint/rules/bestPractices.js` 关闭与 coding-style §3.2「null 例外」及 `eqeqeq { null: 'ignore' }` 相矛盾的 `no-eq-null`（v1.12.8 null 安全修复因此规则误报 5 处 error）；`eslint.config.js` 测试文件匹配补登 `**/*.test.mjs` 并注入 Node 全局。

## [1.12.9] - 2026-09-30

### Fix（修复 v1.12.8 路径缺陷，解除采集主链路与单测红灯）
- `scripts/collect-dict.cjs` 迁入 `scripts/` 后残留旧路径 `require('./scripts/dict-report.cjs')`，修正为同目录 `require('./dict-report.cjs')`；此前模块加载即 `MODULE_NOT_FOUND`，导致 `npm run dict:collect`、生产采集子进程及 collect-dict/coverage 两组单测全部失败。
- `src/lib/collect-service-client.js` 误写 `from './logger.js'`（应为 `../utils/logger.js`），修正后两个采集路由的静态导入不再在模块加载期崩溃。
- 重新构建 `build/GitHub_zh-cn.user.js`（产物版本对齐 v1.12.9）。

### Refactor（样式工程化：public/css → Next 打包）
- 将 `public/css/` 下 14 个自包含样式模块迁移至 `src/app/styles/`，改由 `src/app/layout.tsx` 经 `import` 引入（不再经 `public` 静态目录以 `<link>` 加载），纳入 Next 构建打包与内容指纹，离线/部署路径更可控。
- 各样式文件 `@file` 路径与头注释版本同步至 v1.12.9；`layout.tsx` 导入顺序保持原 `<link>` 顺序（base→layout→sidebar→cards→buttons→code→terms→progress→terminal→toast→showcase→coverage→prototype→dictionary）以维持级联优先级。
- 清理已空的 `public/css/` 目录。

## [1.12.8] - 2026-09-30

### Refactor（目录与采集架构改进）
- **脚本归位（A）**：将根目录游离的 8 个维护/采集脚本（`collect-dict` / `coverage` / `history-diff` / `io-dictionary` / `merge-dictionaries` / `merge-into-dictionary` / `review-store` / `term-operations`）迁入 `scripts/`，`dict:collect` 等脚本与 `src/lib/dictionary-processor.js`、`scripts/collect-history.cjs` 及 7 个测试的路径同步；根目录仅保留 `build.cjs` 与 `server.js` 两个构建/预览入口。
- **同名消歧（B）**：`src/utils/tools/dictionaryProcessor.js`（词典统计）重命名为 `dictionaryStats.js` 并改类名 `DictionaryStats`，消除与 `src/lib/dictionary-processor.js`（采集清洗桥接）的同名歧义。
- **统一日志门面（D）**：新增 `src/utils/logger.js`，统一日志前缀与级别过滤（Node 侧 `GITHUB_ZH_LOG` 可调），供新服务端代码使用，引擎调试日志沿用 `CONFIG.debugMode` 守卫。
- **W5 采集解耦（H）**：新增可自托管部署的独立采集服务 `server/collect-service/index.js`（复用 `src/lib/collector-core`，HTTP+SSE 暴露采集接口），并提供 `src/lib/collect-service-client.js`；采集路由 `collect` / `batch-collect` 在配置 `COLLECT_SERVICE_URL` 时代理其 SSE 流，未配置时回退本地采集，默认行为不变。新增 `npm run collect-service`。
- **原型分工（E）**：README 明确 `prototype/` 为轻量高保真预览（不接入真实后端、不含持久化），`src/app` Next 工作台为正式采集/审阅/词典沉淀环境，二者功能不重叠。
- **引擎单测（G）**：新增 5 个引擎单测文件（Trie / LRU 缓存 / 部分匹配 / 词典管理 / 错误处理），22 用例全过；过程中发现并修复 `dictionaryManager.getTranslatedText` 未命中时返回 `undefined`（应为 `null`）的真实 bug，避免误缓存 `undefined` 及 `sanitizeText(undefined)` 崩溃。
- `@babel/core` 因生产采集子进程依赖仍保留于 `dependencies`（C 项随 H 完成后其归属由服务依赖接管）。

## [1.12.7] - 2026-09-27

### Refactor（拆分超 200 行组件 DictionaryHelper）
- 将 `src/components/DictionaryHelper.tsx`（254 行，超出 200 行上限）按职责拆分为 `dictionary/types.ts`（类型与 `STORAGE_KEY` 常量）、`dictionary/sourceLabel.ts`（来源中文标签）、`dictionary/SuggestPanel.tsx`（翻译建议面板）、`dictionary/PendingList.tsx`（待入库列表）；主文件仅保留状态与编排逻辑（约 130 行）。
- 公开 API 不变：默认导出 `DictionaryHelper` 与 props（`samples` / `totalEntries`）保持一致，引用方 `src/app/dictionary/page.tsx` 无需改动。
- 被改/新增文件头注释同步 1.12.7。

## [1.12.6] - 2026-09-27

### Feat（T21 翻译建议 + 词典助手页）
- 新增翻译建议引擎 `src/lib/translation-suggest.js`：纯函数、无网络，基于现有词典（翻译记忆）给出建议译文——精确命中 / 大小写命中 / 多词组合，并跳过「待翻译」占位。
- 新增可选 LLM 增强 `src/lib/llm-suggest.js`：配置 `GHZH_LLM_KEY` 时调用 OpenAI 兼容接口，无密钥或任意失败均降级跳过。
- 新增 `GET /api/dictionary/suggest` 接口与「词典助手」页（`/dictionary`，客户端岛 `DictionaryHelper` 含 `localStorage` 持久化待入库建议、导出 JSON）；导航新增「词典助手」项；新页面纳入 a11y 走查。
- 单元测试 `tests/translation-suggest.test.mjs` 覆盖引擎（10 用例）；全量单测 73 用例（72 通过 / 1 跳过 / 0 失败）。

## [1.12.5] - 2026-09-27

### Docs（变更历史收口至 CHANGELOG）
- 移除 `docs/PROGRESS.md` §8「变更记录」整节：该表为 `CHANGELOG.md` 的精简子集（1.12.4→1.9.20 全部版本 CHANGELOG 均已含更详尽条目），且 §9 已声明「变更记录以 CHANGELOG.md 为唯一归处」；变更历史统一收口至 `CHANGELOG.md`，消除同一变更在两处文档重复出现。
- 同步 `docs/PROGRESS.md` 引言（发版同步指引改指向 CHANGELOG）与版本头注释至 v1.12.5。

## [1.12.4] - 2026-09-27

### Chore（清理冗余依赖与重复代码）
- 移除未使用的 devDependencies：`serve`、`@babel/preset-env`（含其传递依赖，共 147 个包）；`dev:prototype` 实际由 `server.js`（express）驱动，无任何 babel 配置引用 preset-env。
- 去重：`DictionaryProcessor.mergeDictionaries()` 改为复用 `dictionaries/index.js` 的 `mergeAllDictionaries()`，删除重复遍历逻辑；被改文件头注释同步 1.12.4。

## [1.12.3] - 2026-09-27

### Refactor（采集页恢复真实应用框架）
- 撤销「整页复刻原型」模式：采集页 `page.tsx` 改回标准 `Shell`（侧栏 + 真实顶栏 + 真实页脚），不再隐藏外壳或把原型当应用前端，恢复应用身份并保留全部交互功能（探针复制 / 文本·批量 URL 采集 / 实时日志 / JSON 导出）。
- `Shell` 移除 `prototype`/`brand` 模式分支，新增 `contentClass` 仅用于采集页承接 `prototype.css` 的组件级视觉对齐（`.proto-page` 作用域），不影响 /overview /coverage /design。
- `prototype.css` 删除失效的 proto 顶栏 / 齿轮样式，保留 hero 与 `.proto-page` 组件覆盖；hero eyebrow 由「PROTOTYPE · COLLECTOR」改为「采集工具 · COLLECTOR」。
- 被改文件头注释同步 1.12.3。

## [1.12.2] - 2026-09-27

### Refactor（采集页整页复刻原型）
- 采集工具首页（`/`）脱离标准 `Shell`，改用原型外壳：`proto-topbar`（品牌「GitHub 中文 · 采集工具」+ 设置齿轮）、hero（eyebrow / 标题 / 导语）、页脚「高保真原型 · 仅供设计走查」；隐藏深侧栏，导航经页脚链接与移动端导航保留。
- 新增 `public/css/prototype.css`：在 `.proto-page` 作用域内对齐原型 `ct-*` 组件值——步骤徽标绿底 26px、卡片内边距 16px / 标题 16px·600、栅格间距 16px、tab 改为下划线式、输入框 / 代码块 / 词条表 / 进度卡 / 终端尺寸与圆角对齐；覆盖仅作用于采集页，不影响 `/overview` `/coverage` `/design`。
- `Shell` 新增 `prototype` / `brand` 受控属性；`page.tsx` 渲染 hero 并启用 prototype 模式。被改文件头注释同步 1.12.2。

## [1.12.1] - 2026-09-26

### Docs（合并 OpenSpec 索引入 docs）
- 合并 `openspec/` 规范索引与配置入 `docs/`：原 `openspec/*.md` 的导航索引与速览摘要并入 `docs/README.md`（成为唯一文档入口），删除 `openspec/` 目录，消除第二份文档副本与维护脱节。
- 修正活跃交叉引用：`docs/project.md`、`docs/architecture.md`、根 `README.md` 目录树移除 `openspec/`；`docs/development.md` 版本同步清单移除 `openspec/config.yaml`、相关文档链接改指 `./project.md`；`docs/coding-style.md` 相关文档链接改指 `./project.md`；`docs/README.md` 权威性说明改为「docs 为唯一权威正文」。
- 版本同步：`src/version.js`、`package.json`、`README.md`、`docs/{README,project,architecture,development,coding-style}.md` 头部版本统一升级至 v1.12.1（patch，docs 收口）。

### Refactor（应用 UI 对齐原型，首页重构）
- `CollectorConsole` 以原型四区块（h2+meta）包裹各模块；`DataCenter` 补原型描述「两种采集入口，智能清洗后一键导出 JSON。」；`Shell` 新增页脚（原型 `proto-footer`）；`grid-2` 列宽对齐原型 `1fr 1fr`；新增 `.section`/`.footer` 样式。被改文件头注释同步 1.12.1。

## [1.12.0] - 2026-09-26

### Docs（任务清单单一文档收口）
- **合并 `docs/TASKS.md` 入 `docs/PROGRESS.md` §5**：
  - PROGRESS §5 从"指针行"升级为活动任务清单，合入 TASKS.md 剩余两条未完成项（T18 采集源扩展、T21 翻译建议），已完成任务的验收要点保留在本文件各版本小节。
  - PROGRESS §9 Roadmap 改写为指向本文档 §5（不再引用 TASKS.md 路径）。
  - PROGRESS §4.9 版本同步清单移除 `docs/TASKS.md`（该文件删除）。
  - 删除 `docs/TASKS.md` 文件；全局搜索确认 CHANGELOG.md 与 PROGRESS.md §4/§8 中仅保留历史版本事实陈述（"v1.9.34 新增 TASKS.md"、"v1.9.41 清理 TASKS.md"等），无可断链的活跃交叉引用。
- **版本同步**：`src/version.js`、`package.json`、`README.md`、`docs/PROGRESS.md` 头部版本号统一升级至 v1.12.0（MINOR，docs 类型）。
- **同步 `docs/prototype.md` 至 v1.12.0**：版本横幅 1.9.48 → 1.12.0；导航由三页扩为四页（新增 `/coverage` 覆盖率看板，T22）；`原型 ↔ 实现映射` 表补覆盖率看板行。
- **同步 `docs/project.md` 至 v1.12.0（写满开发现状）**：版本横幅与项目信息 1.9.43 → 1.12.0；目录结构补 `/coverage` 并展开 `src/lib`/`components`/`hooks` 真实模块；§5 采集工作台补全 SSRF/CSP/限流/覆盖率等模块与根级数据层脚本；新增「开发现状」专节（双链路、量化指标、已完成能力、活动任务 T18/T21、迭代里程碑）。

## [1.11.16] - 2026-09-26

### Feat（覆盖率 / 缺口看板，T22）
- **T22 覆盖率/缺口看板**：新增 `src/app/coverage` 页面 + 服务端取数模块 `src/lib/coverage-report.ts`（实时扫描磁盘词典，无需浏览器，规避 W5 架构约束）：
  - 整体词典覆盖率（已翻译占比）、按词典文件（common/codespaces/explore）细分覆盖率进度条；
  - Top-N 采集缺口（读取 `docs/untranslated-terms.txt` 最近一次采集未翻译词条）；
  - 重复/冲突检测：跨模块同键多值冲突、一致重复键计数，以及近似键（大小写/空白/标点差异）聚类。
  - 复用工作台 `Shell` 外壳与 `progress`/`showcase` 设计令牌，新增 `public/css/coverage.css`；导航新增「覆盖率」项（`src/components/navItems.ts`）。

## [1.11.15] - 2026-09-25

### Feat（采集工具重构，参考原型 §3.3，打通 T17/T23 数据层）
- **T36 采集工具重构**：`collect-dict.cjs` 抽出 `analyzeTexts`（`findUntranslated` + `computeCoverage`，运行时 require 避免与 `coverage.cjs` 循环依赖），`main` 变薄并 log 覆盖率；`scripts/dict-report.cjs` 的 `generateReport` 改用 `appendRound` 写**词条级 diff 历史**（含快照以支持 T23 回滚/轮次对比，闭环 T23 数据层接入），并输出覆盖率段落；`scripts/collect-history.cjs` 的 `readHistory`/`appendRound` 支持可选 `filePath` 注入以便单测。
- 保留 stdout `N. "term"` 输出契约（`src/lib/dictionary-processor.js` 解析兼容），不动 puppeteer/Next.js 抓取栈（受 W5 架构约束）。
- 为压到 200 行上限并提升可测试性，将 `mergeDictionaries`/`listDictionaryFiles` 抽出为独立 `merge-dictionaries.cjs`，`collect-dict.cjs` 改 require 并 re-export（同时移除 `path`/`@babel/core` 顶层依赖）。
- 增补 `tests/collect-dict.test.cjs`（3 用例）覆盖 `analyzeTexts`（覆盖率/噪声过滤）与 `generateReport` 写报告＋轮次 diff 历史（路径注入）。

## [1.11.14] - 2026-09-25

### Feat（历史明细与轮次对比，T23 数据层）
- **T23 历史轮次对比**：新增 `history-diff.cjs`：
  - `diffDictionaries` 计算两轮词典的词条级 diff（新增/删除/变更）、`buildRoundRecord` 生成含 diff（默认含完整 snapshot 以支持回滚）的轮次记录、`restoreFromRecord` 从快照回滚、`compareRounds` 对比历史中任意两轮。
  - 扩展 `scripts/collect-history.cjs` 新增 `appendRound`，写入词条级轮次记录（默认含快照）。
  - 增补 `tests/history-diff.test.cjs`（4 用例）覆盖 diff、轮次记录、回滚与对比。
  - 采集流程接入（`collect-dict.cjs` 调用 `appendRound`）与工作台 UI 对比/回滚面板留后续（受 W5 架构决策影响）。

## [1.11.13] - 2026-09-25

### Feat（搜索与批量操作，T25 数据层）
- **T25 搜索与批量操作**：新增 `term-operations.cjs`：
  - `searchDictionary` 关键词命中 `term`/`translation`（大小写可选，空查询返回全部）、`filterUntranslated` 筛出 `待翻译: ` 占位条目、`batchApplyStatus` 复用 `review-store.mergeReviewUpdates` 批量标记且不可变。
  - 批量导出复用 T24 的 `io-dictionary`。
  - 增补 `tests/term-operations.test.cjs`（4 用例）覆盖搜索命中、大小写、待翻译筛选与批量标记。
  - UI 搜索框/勾选/导出按钮留前端接入。

## [1.11.12] - 2026-09-25

### Feat（一键合并入库，T20 数据层）
- **T20 一键合并入库**：新增 `merge-into-dictionary.cjs` 衔接 `review-store.cjs` 的审阅结果：
  - `selectMergedEntries` 仅收录 `translated` 词条；译文约定取自 `entry.note`（审阅 UI 写入备注），无译文生成 `待翻译: 词条` 占位；`IGNORED`/`NEEDS_REVIEW`/`PENDING` 不入库。
  - `buildDictionaryPatch` 分离 `added`/`updated`（值相同跳过）、`applyPatch` 不可变合并、`renderDiffPreview` 输出 PR 式 `+`/`~` 文本供复制/下载。
  - 增补 `tests/merge-into-dictionary.test.cjs`（4 用例）覆盖筛选/占位、新增更新跳过、不可变应用与预览。
  - 前端复制/下载与写入词典文件留接入。

## [1.11.11] - 2026-09-25

### Feat（词条级审阅工作流，T19 数据层）
- **T19 词条级审阅工作流**：新增 `review-store.cjs` 不可变状态机，供工作台标记「已翻译/忽略/需复核」：
  - `STATUS`（pending/translated/ignored/needs_review）、`createReviewEntry`（默认 pending，内嵌 `history` 含 create 事件）、`applyStatus`（状态迁移、追加 history、不可变）、`mergeReviewUpdates`（批量合并、不可变）、`summarize`（各状态计数）。
  - `serialize`/`deserialize` 支持 JSON 文件持久化；反序列化跳过非法条目并计数，非对象抛错。
  - 增补 `tests/review-store.test.cjs`（7 用例）覆盖默认状态、非法拒绝、不可变迁移、批量合并、统计与序列化往返。
  - 持久化媒介（localStorage）与工作流 UI 留前端接入。

## [1.11.10] - 2026-09-25

### Feat（导入/导出增强，T24）
- **T24 导入/导出增强**：新增 `io-dictionary.cjs`，与现有扁平词典结构 `Object<string,string>`（含 `待翻译: ` 占位条目）对齐：
  - CSV 双向：`dictionaryToCsv` / `csvToDictionary`，RFC4180 引号/逗号/换行转义、支持 BOM、默认跳过表头、`dedupe`（`error`/`last`/`first`）重复键策略、缺列抛错。
  - JSON 双向：`dictionaryToJson` / `jsonToDictionary`，校验为对象且键/值均为字符串。
  - `normalizeDictionary`：trim 键/值、丢弃空键、重复键按策略合并，返回去重统计。
  - 增补 `tests/io-dictionary.test.cjs`（10 用例）覆盖转义往返、表头/无表头、去重策略、缺列与非对象/非字符串校验、归一。

## [1.11.9] - 2026-09-25

### Feat（覆盖率度量，T17 数据层）
- **T17 覆盖率度量与报告**：新增 `coverage.cjs`（`computeCoverage` + `isTranslatableCandidate`），复用 `collect-dict.cjs` 的 `findUntranslated` 计算 UI 串翻译覆盖率：
  - `rate` = 命中词典候选数 / 可翻译候选总数；自动排除纯数字、纯标点、过短（<2）、不含字母/中文的噪声，避免污染分母。
  - 按页面/路由分类（`byPage`：每页 `total/covered/rate/unmatched`）；`lowCoveragePages` 按覆盖率升序排列便于定位大面缺口；`topUnmatched` 按未命中频率降序输出 Top-N（默认 10）。
  - 同步复用 T16「去占位符索引」，含 `%s`/`{{var}}` 等的已翻译串仍计入命中。
  - 增补 `tests/coverage.test.cjs`（5 用例）覆盖命中、页面分类、Top-N、占位符复用与空输入。工作台可视化看板（覆盖率/缺口面板渲染）留作后续独立 UI 任务。

## [1.11.8] - 2026-09-25

### Refactor（采集匹配增强，T16）
- **T16 匹配策略增强（占位符归一）**：`collect-dict.cjs` 新增 `stripTemplateTokens`，在 `findUntranslated` 中构建「去占位符词典索引」——含 `printf`（`%s`/`%1$s`/`%%`）、Python 命名（`%(name)s`）、编号（`{0}`）、mustache（`{{var}}`）、Ruby 命名（`:name`）等占位符的**已翻译**候选串，可与**非模板**词典词条匹配，降低「已翻译却因含占位符被判待翻译」的误报。新增 `stripTemplateTokens` 直接单测与命中/回归用例（含「不误伤无关串」）。
- 验收边界：仅做占位符归一，**未**引入词级/子串模糊匹配与复数（singular/plural 词形）归一，避免引入新的误匹配；二者留作后续独立任务（如确需可另开任务跟踪）。

## [1.11.7] - 2026-09-25

### Refactor（S1：消除前后端输出格式耦合）
- **S1 / T35** 前端 `useCollector.ts` 原用 `TERM_LINE_RE` 正则反向解析 `dict-report.cjs` 的 `N. "term"` stdout，两端强耦合。改为后端 `dictionary-processor.js` 在解析子进程输出时直接识别词条行并下发结构化 `term` 事件 `{ type: 'term', data: { text } }`；前端 `applyEvent` 直接消费 `term` 事件填充词条面板，**不再依赖任何输出文本格式**。
- 类型同步：`collector-types.ts` 的 `StreamEvent`、服务端 `collector-logic.ts` 的 `CollectEventType`、`dictionary-processor.js` 的 `CollectEvent` 均新增 `'term'` 类型。`collector-constants.ts` 移除已无用的 `TERM_LINE_RE`。
- 词条行仍作为 `log` 事件保留在日志流中，原有 UI 展示不受影响。

## [1.11.6] - 2026-09-25

### Refactor（采集前端重构，行为不变）
- **T29 / T34** `useCollector.ts` 触及 200 行上限，按职责拆分为 `collector-types.ts`（共享类型）、`collector-constants.ts`（`IDLE_PROGRESS` / `TERM_LINE_RE` / `PERCENT_MAX`）、`collector-sse.ts`（纯函数 `readSseStream`，无 React 依赖、可单测）。主文件仅保留编排逻辑，并通过 `export type` 重新导出原有类型，**组件导入契约不变**。
- 顺手移除 `useCollector.ts` 中未使用的 `CollectErrorCode` 死导入（消除潜在 lint 警告）。

## [1.11.5] - 2026-09-25

### Fixed（采集工具安全加固）
- **C3 采集端点鉴权与限流**：新增 `src/lib/api-guard.ts` 的 `checkApiAccess`，为 `/api/collect` 与 `/api/batch-collect` 提供统一门禁——可选 `COLLECT_API_TOKEN` Bearer 令牌（仅配置后启用，默认开放、向后兼容、无需前端改动）+ 每 IP 固定窗口限流（默认 60s 内 30 次，超限返回 `429` + `Retry-After`）。令牌比对用 `crypto.timingSafeEqual` 恒定时间比较，避免可枚举。
- **T33** 核查 `browser-semaphore.js`：`acquireBrowserSlot` 的 Promise executor 为块级体、未返回 `waiters.push(...)` 结果，`no-promise-executor-return` 已合规，`npm run lint` 0 warning，标记关闭。

## [1.11.4] - 2026-09-25

### Fixed（采集工具安全与去重）
- **C2 阻断重定向 SSRF**：`page-navigation.gotoWithFallback` 启用请求拦截，对所有导航/文档类请求（含 HTTP 重定向目标）二次 `guardUrl` 校验，命中内网/链路本地/云元数据等非公网地址即 `req.abort()`，防止 `url-guard` 仅校验初始 URL 被 302 跳板绕过
- **S2 抽离公共 SSE 工厂**：新增 `src/lib/sse-stream.ts` 的 `createSseResponse`，将「客户端断连取消 + 15s 心跳 + 错误兜底 + 收尾关闭」样板收敛为单一实现，`/api/collect` 与 `/api/batch-collect` 两路由复用，消除重复与漂移风险

## [1.11.3] - 2026-09-25

### Fixed（采集工具健壮性与资源泄漏）
- **C1 客户端断连资源泄漏**：`collect`/`batch-collect` 路由现监听 `req.signal`，客户端断开即取消采集、关闭无头浏览器并释放 `browser-semaphore` 信号量槽；`dictionary-processor` 监听取消信号并 `SIGKILL` 终止清洗子进程
- **W1/T27 统一 URL 上限**：抽离单一 `MAX_COLLECT_URLS = 20` 常量（`request-body.js`），`collector-core.js` 执行期与 `request-body.js` 校验共用同一上限，消除「21–50 个 URL 校验通过却被运行期拒绝」的不一致
- **W2 SSE 心跳保活**：两路由每 15s 发送 `: ping` 注释帧，避免长任务（单页最长 30s 导航）经 EdgeOne/Vercel 代理被缓冲或超时断开
- **W3/W6 子进程超时保护**：`runDictionaryProcessor` 增加 120s 硬超时，挂起时终止子进程并下发错误事件，前端不再永久等待

## [1.11.2] - 2026-09-25

### Chore（清理：移除混入应用的旧采集向导）
- 删除 `public/js/collector-guide.js` 与 `public/js/wizard/`（constants/processor/renderer/store/stream/utils 共 7 文件）：旧版独立采集向导，功能已被 `src/app` + `src/lib` + `collect-dict.cjs` 取代，当前 Next.js 控制台未加载，属 `public/` 中废弃代码
- `docs/project.md` 目录树移除 `public/js` 行，将 `public/` 注释改为「Next 静态样式资源（css）」
- `tailwind.config.ts` 注释去掉对已删 `collector-guide` 的引用，改为「避免重置 public/css 自包含组件样式」
- 核查确认原型 `prototype/` 独立无混入；`public/css/*` 为应用自有设计系统（被 `layout.tsx` 实际使用），非原型泄漏

---

## [1.11.1] - 2026-09-25

### Fixed（EdgeOne 部署构建）
- 修复 EdgeOne Pages / OpenNext 部署失败：`npm run build` 原仅执行 `node build.cjs`（用户脚本构建），未生成 `.next` 目录，导致 OpenNext 插件报 `ENOENT: .next/required-server-files.json`
- `build` 脚本改为 `next build && node build.cjs`，确保部署时产出 Next.js 构建产物；新增 `build:userscript` 保留用户脚本独立构建入口
- 纠正工作树版本误降级（1.10.2 → 1.11.1，与 origin/main v1.11.0 对齐并 bump）

---

## [1.10.2] - 2026-09-25

### Fixed（T26 序列化回归）
- 修复 `extractPageText` 经 `page.evaluate` 序列化丢失模块闭包导致 v1.10.0 批量采集整批提取 0 文本的回归：将 `SKIP_TAGS` / `resolveScopeRoot` / `isContentNoise` 全部内联进 `extractPageText`，使其成为自包含纯函数
- 新增 `tests/extract-page-text.test.mjs`（jsdom 构造 DOM + `vm` 隔离上下文模拟 `page.evaluate` 序列化，断言实际提取到文本且跳过 script / 内容噪声 / 隐藏元素）
- 另补 `src/lib/browser-semaphore.js` / `src/lib/batch-collector.js` 单元测试（共 4 例）覆盖槽位上限交接与批量聚合/单页失败隔离

## [1.10.1] - 2026-09-25

### Docs
- 项目审查与任务文档更新：标记 **T15 采集并发上限与限流** 为完成（随 v1.10.0 由 `browser-semaphore.js` + `batch-collector.js` 落地，此前未入变更记录）
- 新增审查发现任务：**T26**（P1 回归缺陷）`extractPageText` 经 `page.evaluate` 序列化后丢失模块内 `SKIP_TAGS`/`resolveScopeRoot`/`isContentNoise`，导致 v1.10.0 批量采集整批提取 0 文本；**T27** 统一 URL 上限（`request-body.js` 校验 50 与 `collector-core.js` 执行 20 不一致）；**T28** 清理 `browser-semaphore.js` 的 `no-promise-executor-return` lint 警告；**T29** 重构 `useCollector.ts`（恰为 200 行触线边界）
- 同步版本展示位至 v1.10.1：`src/version.js`、`package.json`、`README.md`、`docs/PROGRESS.md`、`docs/TASKS.md`

---

## [1.10.0] - 2026-09-25

### Added（采集成功率 P1 首批：T12–T14）
- **T12 提取精准化**：`src/lib/extract-page-text.js` 作用域从整页 `body` 收窄为 GitHub SPA 根（`#react-app` / `.application-main` 回退 `body`），并跳过 `markdown-body`/`highlight`/`blob-code`/`CodeMirror`/评论等「内容型容器」降噪
- **T13 SPA/动态适配**：抽离 `src/lib/page-navigation.js`，导航优先 `networkidle2`、超时降级 `domcontentloaded` + 固定等待；等待 hydration（`#react-app`）后再提取；`autoScroll` 滚动触发懒加载
- **T14 单页鲁棒性**：`navigateWithRetry` 实现逐 URL 错误隔离（单页失败不中断整批、记日志续跑）+ 导航超时/反爬(429)/网络错误指数退避重试（最多 3 次，1s→2s→4s）
- 新增 `tests/page-navigation.test.mjs`（4 用例）覆盖退避延迟与可重试判定；采集核心 `collector-core.js` 仅保留编排，门禁 0 超限、lint 0 warning

## [1.9.49] - 2026-09-25

### Docs
- 文档单一来源收口：确立 `CHANGELOG.md` 为变更唯一归处，`docs/TASKS.md` 与 `docs/PROGRESS.md` §9 不再复述同一变更
- `docs/TASKS.md` 的 T12–T25 每条补「验收要点」（设计契约），使待完成功能在任务清单内完整可落地
- `docs/PROGRESS.md` §9 由逐条罗列改为规划指针（主题叙述 + 指向 TASKS/CHANGELOG），消除多文档重复
- 同步版本展示位至 v1.9.49：`src/version.js`、`package.json`、`docs/PROGRESS.md`、`docs/TASKS.md`

---

## [1.9.48] - 2026-09-25

### Docs
- 刷新 `docs/PROGRESS.md` §1.1 指标为实算值：`src/` 源码 120→121 文件 / 9342→9421 行、原型资产 16→1 HTML + 10 CSS；补 §4.7（v1.9.43–1.9.47 迭代摘要）、§8 变更记录、§9 Roadmap
- 新增规划：采集成功率/覆盖率提升（提取精准化、SPA 动态适配、错误隔离与退避、并发限流、匹配策略增强、覆盖率度量、采集源扩展）与采集后词典管理增强（词条级审阅、一键合并入库、翻译建议、缺口看板、历史明细、导入导出、搜索批量）
- 将上述规划拆为任务清单 `docs/TASKS.md` T12–T25（P1–P3，含 S/M/L 工作量标签与验收要点）
- 确立文档单一来源约定：变更以本文件为唯一归处，`docs/TASKS.md` 仅承载任务清单、`docs/PROGRESS.md` §9 仅作规划指针，避免同一变更在多文档重复出现
- 同步版本展示位至 v1.9.48：`src/version.js`、`package.json`、`README.md`、`docs/PROGRESS.md`、`docs/TASKS.md`

---

## [1.9.47] - 2026-09-25

### Changed
- 采集 GitHub 字符串工具流程改进：
  - 文本提取去噪（`extractPageText`）：跳过 `script`/`style`/`noscript`/`template`/`svg`/`code`/`pre`/表单控件与隐藏元素（`aria-hidden`/`hidden`/`display:none`/`visibility:hidden`），避免 JS/CSS 代码与用户正文污染候选词条
  - 匹配归一化：新增 `normalizeText`（解码 HTML 实体、压缩空白、去除首尾标点）并在大小写不敏感精确匹配之外增加归一化词典索引，降低「仅差标点 / 纯大小写」误判为待翻译
  - 修复并发竞态：每次采集使用独立随机临时文件（`createRawTermsPath`）替换全局共享的 `RAW_TERMS_FILE`，并用 `finally` 及时清理
  - 区分告警与错误：`dictionary-processor.js` 不再把子进程全部 stderr 标为 `SUBPROCESS_FAILED`，仅 `[WARN]` 前缀视为警告；子进程非零退出且无错误输出时补明确错误事件
  - `request-body.js` 增加 `MAX_URLS`（50）上限，防止海量 URL 造成服务端 DoS
  - `@babel/core` 由 `devDependencies` 移入 `dependencies`，避免生产仅装 dependencies 时采集子进程失败

---

## [1.9.46] - 2026-09-25

### Docs
- 仅保留桌面版高保真原型：删除 `prototype/prototypes/mobile.html`，将 `prototype/prototypes/desktop.html` 重命名为 `prototype/prototypes/index.html` 作为唯一原型入口
- 同步 `server.js` 预览默认页指向 `prototypes/index.html`；更新侧边导航移除移动端入口
- 更新引用原型页面的文档与版本展示位至 v1.9.46：`README.md`、`docs/README.md`、`docs/prototype.md`、`docs/project.md`、`openspec/README.md`、`openspec/prototype.md`、`server.js`
- 移除高保真原型左侧导航侧边栏：删除 `index.html` 的 `<aside class="proto-nav">`，清理 `prototype.base.css` / `prototype.responsive.css` 中 `.proto-nav*` 样式并将 `.proto-shell` 改为单列布局
- 高保真原型页面内容水平居中：`.proto-main` 增加 `margin: 0 auto`（配合 `max-width: 1200px` 在单列网格中居中）

---

## [1.9.45] - 2026-09-25

### Docs
- 高保真原型重定向为「GitHub 页面字符串采集工具」：重写 `prototype/prototypes/desktop.html` 与 `mobile.html`，呈现采集流程（植入探针 → 归集词条 → 解析入库）、探针脚本一键复制、数据中心（文本粘贴 / 批量 URL）、清洗结果预览表与引擎实时处理中心（进度 + SSE 终端日志）
- 更新 `README.md` 高保真原型表说明，由「仓库浏览 / 配置面板」改为采集工具相关描述
- 同步版本展示位至 v1.9.45：`src/version.js`、`package.json`、`README.md`、`docs/prototype.md`、`openspec/prototype.md`

---

## [1.9.44] - 2026-09-25

### Docs
- 简化项目原型：移除设计系统/组件库/交互标准文档站点与 landing 页（`prototype/index.html`、`prototype/design-system/`、`prototype/components/`、`prototype/interaction/`），仅保留高保真原型 HTML 文件（`prototype/prototypes/desktop.html`、`prototype/prototypes/mobile.html`）及其样式（`prototype/assets/`）
- 同步 `server.js` 预览默认页由已删除的 `index.html` 改为 `prototypes/desktop.html`；高保真原型侧边导航精简为仅桌面端/移动端切换
- 更新引用原型页面的文档：`README.md`、`docs/README.md`、`docs/prototype.md`、`docs/project.md`、`openspec/README.md`、`openspec/prototype.md`
- 同步版本展示位至 v1.9.44：`src/version.js`、`package.json`、`README.md`、`docs/prototype.md`、`openspec/prototype.md`、`server.js`

---

## [1.9.43] - 2026-09-24

### Docs
- 刷新 `docs/PROGRESS.md` §1.1 数据型指标为实算值：`src/` 源码总行数 9230 → 9342、用户脚本产物大小 198,899 → 198,838 字节（194.24 → 194.18 KB）；其余指标（文件数 120 / 纳入模块 92 / 词典 459 条 / 原型 16 HTML + 10 CSS / 测试 20 用例）经实算核对一致
- 同步版本展示位至 v1.9.43：`src/version.js`、`package.json`、`README.md`、`docs/PROGRESS.md`、`docs/TASKS.md`

### Changed
- 用户脚本文件名由 `GitHub_i18n.user.js` 更名为 `GitHub_zh-cn.user.js`（更贴合「简体中文」语义）；同步 `build.cjs` 产物名与 `@updateURL`/`@downloadURL`、`ci-cd.yml` 产物名、源码更新检查 URL（`src/config.js`、`src/versionChecker/fetcher.js`）、`src/lib/project-metrics.ts`、`src/app/overview/page.tsx` 及测试/校验脚本；重新生成 `build/GitHub_zh-cn.user.js` 并移除旧产物。注意：更名会使旧安装（指向旧 `@updateURL`）无法自动更新，需重新一键安装新脚本
- 补同步文档版本横幅至 v1.9.43：`docs/project.md`、`docs/development.md`、`docs/architecture.md`（`v1.9.43` 发布提交的版本同步遗漏了这几处）

---

## [1.9.42] - 2026-09-23

### Added
- `package.json` 新增 `typecheck` 脚本（`tsc --noEmit -p tsconfig.json`）

### Changed
- CI 质量门禁补齐（T11）：`lint` 作业新增**类型检查**，`build` 作业新增**单元测试**（`npm run test:unit`，20 用例）

### Fixed
- CI 节点版本升至 Node 22（`actions/setup-node` `node-version: '22'`）：`devDependency` 的 `jsdom@30` / `undici@8` 要求 Node ≥ 22.19，`tests/a11y.test.mjs` 在 Node 20 下因 `undici` 的 `markAsUncloneable` 缺失而导入即崩溃；同步 `package.json` `engines.node` 至 `>=22.22.2`

### Docs
- 清理 `docs/TASKS.md`：删除已完成任务的归档表格，改为紧凑编号索引（T1–T11、P0-1–P2-7），第 2 节由「已完成」更名为「历史归档（已完成）」
- 同步文档版本行至 v1.9.42：`docs/`（README / project / architecture / development / coding-style / prototype / PROGRESS / README 索引）与 `openspec/`（README / project / architecture / development / coding-style / prototype / config.yaml）
- 消除重复工作流：删除独立的 `.github/workflows/static.yml`，将其 GitHub Pages 部署逻辑合并至 `ci-cd.yml` 的 `deploy-pages` job（`push` 到 `main` 即部署整个仓库到 Pages）；同步 `docs/PROGRESS.md` §3.3 相关描述
- 再次精简 `docs/TASKS.md`：删除「历史归档（已完成）」一节（T1–T11、P0-1–P2-7 索引），仅保留活动任务清单（当前为空）与推进说明；已完成的任务统一以 `CHANGELOG.md` 为准

---

## [1.9.41] - 2026-09-23

### Docs
- 清理 `docs/TASKS.md`：第 1 节四个空优先级小节合并为单条说明；第 2 节已完成任务改为紧凑索引表（T1–T10、P0-1–P2-7），详细改动交由 `CHANGELOG.md` 承载
- 同步文档版本行至 v1.9.41：`docs/`（README / project / architecture / development / coding-style / prototype / PROGRESS）与 `openspec/`（README / project / architecture / development / coding-style / prototype / config.yaml）

---

## [1.9.40] - 2026-09-23

### Added
- 新增可访问性自动化检查（T8）：`tests/a11y.test.mjs` 用 axe-core + jsdom 检查 `index` / `overview` / `design` 三页静态产物，仅将 serious / critical 违规视为失败（无产物时自动跳过）
- 新增采集趋势可视化（T10）：`scripts/collect-history.cjs` 将每次采集统计写入 `docs/collect-history.json`，`/overview` 展示最近 8 次「采集趋势」

### Changed
- 拆分 `collect-dict.cjs`（211 行）：报告生成 / 增量对比逻辑移至 `scripts/dict-report.cjs`，主文件回归编排职责并满足「单文件 ≤200 行」
- `scripts/check-file-length.cjs` 门禁扩展到仓库根脚本（`collect-dict.cjs` / `build.cjs` / `server.js`）

### Fixed
- a11y 修复：`DataCenter` 输入框补关联 `<label>` 与 tab 的 `aria-controls`；`Dashboard` 进度条改 `role="progressbar"`、日志容器由 `<pre>` 改语义化 `role="log"`；`Shell` 的 toast 容器加 `role="status"`；装饰元素补 `aria-hidden`；`PreviewTable` 补 `<caption>`

---

## [1.9.39] - 2026-09-23

### Docs
- README 新增「命名与兼容性说明」（T9）：明确产品名为「GitHub Chinese 简体中文」，并说明仓库旧名 `GitHub_i18n` / 脚本名 `GitHub_i18n.user.js` 因 `@updateURL` 与一键安装链接依赖而刻意保留，消除命名歧义

---

## [1.9.38] - 2026-09-23

### Added
- 新增代码文件行数门禁 `scripts/check-file-length.cjs`（T6）：扫描 `src` / `scripts` / `tests`，任一代码文件 >200 行即失败，并输出最大行数 TOP 5
- `package.json` 新增 `lint:length` 脚本并纳入 `npm test`（`lint → lint:length → build → test:unit → validate`）；CI lint 作业新增该检查

### Changed
- CI 安全审计由 `npm audit --audit-level=moderate || true` 改为 `npm audit --audit-level=high`（T7）：高危依赖会阻塞构建，低危不再视为失败

---

## [1.9.37] - 2026-09-23

### Added
- 新增 `src/lib/request-body.js`（T5）：请求体归一化纯函数 `extractUrls`，`batch-collect` 路由据此对缺失 / 无效 `urls` 返回 400
- 新增集成测试：`tests/request-body.test.mjs`（3 用例）与 `tests/collector-core.test.mjs`（2 用例），覆盖空输入 `INPUT_INVALID`、非法 URL `INVALID_URL`（不启动浏览器）

### Changed
- `src/lib/collector-core.js` 将 SSRF 校验前移至浏览器启动之前：全部 URL 非法时不再启动浏览器，非法项逐个经 SSE 透传 `INVALID_URL`

---

## [1.9.36] - 2026-09-23

### Added
- 新增基于 nonce 的 Content-Security-Policy（T2）：`src/proxy.ts` 注入 CSP（`default-src 'self'`、`script-src 'self' 'nonce-…' 'strict-dynamic'`、`style-src 'self' 'unsafe-inline'`、`img-src 'self' data: blob:`、`object-src 'none'`、`base-uri 'self'`、`form-action 'self'`、`frame-ancestors 'none'`、`upgrade-insecure-requests`）
- 补充 Open Graph / Twitter 元信息（T4）：`src/app/layout.tsx` 增加 `metadataBase`、`openGraph`、`twitter` 配置

---

## [1.9.35] - 2026-09-23

### Added
- 新增 `src/lib/url-guard.js`（T1）：SSRF 防护纯函数，仅放行 `http(s)`，拦截 `localhost` / 私网 / 回环 / 链路本地 / 云元数据地址（`10/8`、`172.16/12`、`192.168/16`、`127/8`、`169.254/16`、`100.64/10`、`::1`、`fc00::/7`、`fe80::/10`）
- 新增错误码 `CollectErrorCode.INVALID_URL`（3002）：批量采集对非法目标跳过并经 SSE 透传该错误码

### Changed
- `src/lib/collector-core.js` 在 `page.goto` 前逐个校验目标 URL，非法项不再进入浏览器抓取

### Docs
- 清理 `docs/PROGRESS.md` 文档漂移（T3）：修正「双锁并存」错误陈述，补全版本行与变更记录

---

## [1.9.34] - 2026-09-23

### Docs
- 新增 `docs/TASKS.md`：项目**唯一任务清单**，合并 `docs/PROGRESS.md` 遗留任务与 `docs/IMPROVEMENT-TASKS.md`；已完成任务归档至第 2 节，活动任务为 T1–T10
- `docs/PROGRESS.md` 第 5 节由任务表改为指向 `docs/TASKS.md` 的指针；删除 `docs/IMPROVEMENT-TASKS.md`（内容已合并）

## [1.9.33] - 2026-09-23

### Docs
- 新增 `docs/IMPROVEMENT-TASKS.md`：完善改进建议任务文档（代码审查 + 实地核查，覆盖 SSRF 加固、CSP、文档漂移清理、OG 元信息、API 路由测试、超长文件门禁、依赖审计等 P0–P3 任务）——该文档于 v1.9.34 合并入 `docs/TASKS.md`

## [1.9.32] - 2026-09-23

### Fixed
- 修复 P0-2：批量 URL 采集此前因 `puppeteer` 未安装而不可用；现改用已安装的 `puppeteer-core` 配合系统 Chrome / Edge

### Changed
- `package.json` 依赖由 `puppeteer` 改为 `puppeteer-core`；移除 `next.config.mjs` 的 `serverExternalPackages` 声明（该包为 ESM，显式外部化会触发告警），改由 `browser-resolver.js` 动态 `import()` + `turbopackIgnore` 运行期解析，`next build` 告警由 1 条降为 0

### Added
- 新增 `src/lib/browser-resolver.js`：解析 `puppeteer-core` 与浏览器可执行路径（优先 `PUPPETEER_EXECUTABLE_PATH`，其次各平台常见安装路径）
- 新增 `src/types/puppeteer-core.d.ts`（替代原 `puppeteer.d.ts`，补充 `executablePath` 声明）

---

## [1.9.31] - 2026-09-23

### Changed
- 调整 `npm test` 顺序为 `lint → build → test:unit → validate`，确保冒烟测试针对最新构建产物

### Added
- 新增用户脚本产物冒烟测试 `tests/smoke.test.cjs`（P2-5）：校验产物存在性与体积、UserScript 元数据与当前版本号、`vm` 语法合法性

---

## [1.9.30] - 2026-09-23

### Changed
- 清理未启用的 Jest 配置（删除 `jest.config.js` / `jest.setup.js`），改用 Node 内置 test runner（P1-3）

### Added
- 新增 `tests/` 单元测试：`collect-codes.test.mjs`（错误码契约）、`collect-dict.test.cjs`（采集纯函数）
- `package.json` 新增 `test:unit` 脚本；`npm test` 流水线串联单测（lint → test:unit → build → validate）

---

## [1.9.29] - 2026-09-23

### Changed
- 消除双锁文件漂移（P1-4）：删除 `bun.lock`，保留 npm 单一锁（`package-lock.json`）；`.gitignore` 追加 `bun.lock` 防止再生

### Added
- 词典采集支持增量与去重统计（P2-3）：`collect-dict.cjs` 的 `generateReport` 对比历史 `docs/untranslated-terms.txt`，输出新增 / 移除 / 净增统计并展示新增词条样例，经 SSE 透传至采集工作台「处理中心」

---

## [1.9.28] - 2026-09-23

### Fixed
- 修复配置面板「性能监控」区两个按钮均为死按钮：`刷新性能数据` 与 `导出性能数据` 此前仅创建 DOM、`addEventListener` 从未绑定（P2-4）

### Added
- 新增采集流程错误码约定（P2-7）：`src/lib/collect-codes.js` 定义服务端与前端共用的 `CollectErrorCode`
  （`MISSING_DEPENDENCY` / `FETCH_FAILED` / `SUBPROCESS_FAILED` / `INPUT_INVALID` / `UNKNOWN`）。
  该模块**不含任何服务端运行时依赖**，可被客户端组件安全导入而不带入 `fs`/`child_process`
- 新增输入校验：空文本粘贴、空 URL 列表直接返回 `INPUT_INVALID` 错误，不再进入无意义的子进程

### Changed
- `src/lib/collector-core.js` 与 `dictionary-processor.js` 的 `error` 事件填充 `code`；
  `useCollector.ts` 的 `LogEntry` 新增 `code` 字段；`Dashboard.tsx` 错误行渲染 `E<code>` 徽标

---

## [1.9.27] - 2026-09-22

### Fixed
- 修复窄屏（≤1024px）下侧栏被 `display: none` 隐藏后，采集控制台 / 项目概览 / 设计系统三个页面**无法互相跳转**的问题

### Added
- 新增 `src/components/MobileNav.tsx`：窄屏横向导航条，替代侧栏承担页面跳转
- 新增 `src/components/navItems.ts`：侧栏与移动端导航共用的唯一导航数据源，避免两处各写一份而漂移

### Changed
- `src/components/Rail.tsx` 与 `Shell.tsx` 改为消费共享导航定义；`Shell.tsx` 在顶栏下方渲染移动端导航
- `public/css/layout.css` 新增 `.mobile-nav` 响应式样式；≤640px 时顶栏改为纵向堆叠、内容区收窄内边距

---

## [1.9.26] - 2026-09-22

### Added
- 工作台新增「项目概览」页（`/overview`）：服务端在模块加载时一次性统计版本、词典词条、源码规模、产物大小与原型页面数，不再手工维护数字
- 工作台新增「设计系统」页（`/design`）：展示 `public/css/base.css` 的颜色/尺寸令牌与按钮、徽标、步骤条、词条表等组件样式
- 新增 `src/components/Rail.tsx` 与 `src/components/Shell.tsx`：服务端组件承载侧栏与外壳，导航改用 `next/link` 预取，移除 `aria-disabled` 占位
- 新增 `src/components/CollectorConsole.tsx`：采集交互收敛为最小客户端岛
- 新增 `src/lib/collector-core.js` 与 `src/lib/dictionary-processor.js`：采集流水线的唯一实现，Next 路由与原型服务器共用
- 新增 `src/lib/project-metrics.ts`：服务端静态指标采集
- 新增 `public/css/showcase.css`：概览/设计页专用样式模块

### Fixed
- 修复工作台外壳布局错误：外层容器误用 `.workspace`（`flex-direction: column`）导致侧栏与主区上下堆叠，新增 `.app-shell` 横向外壳
- 修复词条状态徽标无样式：`.badge` / `.badge.untranslated` / `.badge.translated` 此前从未定义，状态一直以裸文本展示；同时本地化为「待翻译 / 已翻译」
- 修复构建期循环引用 `dictionaryManager → partialTranslator → dictionaryManager`：改为由调用方注入查询上下文，构建输出恢复无循环告警
- 修复 `next.config.mjs` 失效键：移除 Next 16 已不支持的 `eslint` 配置项
- 修复 `src/middleware.ts` 使用已弃用约定：迁移为 `src/proxy.ts`（具名导出 `proxy`）
- 修复原型服务器把采集临时文件写入仓库根目录的问题（统一改用系统临时目录）
- 修复 `src/lib/collector-core.js` 超出「单文件 ≤ 200 行」约定（206 行）的问题

### Changed
- `src/app/page.tsx` 由整页客户端组件改为服务端页面 + 客户端岛，静态外壳不再进入客户端包
- 开启 TypeScript 严格模式（`tsconfig.json` 的 `strict: true`），零类型错误
- 删除 `src/server/collector.js`（Express 侧重复实现），关闭 P1-5
- 采集子进程路径与输出流解析逻辑收敛到 `dictionary-processor.js`
- `npm run build:web` 构建告警由 4 条降至 1 条，仅剩未安装可选依赖 `puppeteer`（见 P0-2）

### Removed
- 移除未被任何模块引用的 `i18n` 框架（`src/i18n.js` + `src/i18n/` 共 9 个文件、641 行），关闭 P1-2。
  移除依据：① 精确检索确认零外部引用；② 产品为单语言（中文）工具，其自身 UI 无需语言切换；
  ③ `translations.js` 中的 `github.*` 键与词典职责重叠，双翻译源易产生分叉；
  ④ `loader.js` 的远程加载能力与「离线可用」定位相悖。内容仍保留在 git 历史中可随时恢复。
  移除后构建输出不再报告孤立模块（`src/` 由 123 文件 / 9393 行降至 114 文件 / 8752 行）

### Known Issues
- `puppeteer` 仍未安装（P0-2），批量 URL 采集降级为明确错误提示；`next build` 会输出一条无法解析该可选依赖的告警

---

## [1.9.25] - 2026-09-22

### Fixed
- 修复词典清洗子进程输入路径不匹配：`collector-logic.ts` 仅传 `basename` 给 `collect-dict.cjs`，而临时文件写在 `os.tmpdir()`，子进程按 `process.cwd()` 相对路径读取报「文件不存在」导致清洗步骤失败；改为传递完整路径 `RAW_TERMS_FILE`
- 修复 `/api/collect` 与 `/api/batch-collect` 未捕获 `req.json()` 异常，非法 JSON 直接 500，改为返回 400

## [1.9.24] - 2026-09-19

### Fixed
- 修复构建脚本模块清单脱节：`build.cjs` 缺失 `main/lifecycle.js`、`core/errorHandler/*`、`core/virtualDom/*`、`page-monitor/domObserver/*`、`translation-core/*` 等 40+ 模块，导致产物存在大量未定义引用、脚本运行即报错
- 修复跨模块顶层重名：`translateCriticalElementsOnly`（`elementTranslator/critical.js` 与 `translator.js`）重命名为 `translateCriticalElements`；清理 `versionUtils.js` 中未使用的导出常量
- 修复 `configUI` 未导出实例且缺少 `init()` 的问题（浮动入口按钮与脚本菜单命令此前从未生效）
- 修复「启用部分匹配」开关空转：`dictionaryManager` 现构建 Trie 树与正则缓存，并接入查询回退链路
- 修复 `collect-dict.cjs` 引用已不存在的词典文件导致词典加载近乎为空的问题，改为递归扫描 `src/dictionaries/**/*.js`（词条数由残缺恢复为完整 459 条）
- 修复版本号不一致：`package.json` 1.9.23 / `src/version.js` 1.9.22 / 工作台硬编码 1.9.22，统一为 1.9.24
- 修复 `npm run build` 被 `next build` 覆盖导致 CI 的 build → validate → artifact 链路必然失败的问题
- 修复 `server.js` 静态目录指向不存在的 `web/`（改为 `public/`）
- 修复 `DataCenter` 中「智能清洗」「导出 JSON」按钮无点击处理、`ScriptInjector` 缺少复制反馈
- 修复 `src/app/page.tsx` 侧栏 `href="#"` 死链
- 用 `TextEncoder`/`TextDecoder` 替换已废弃的 `escape`/`unescape`（保持存储格式向后兼容）

### Added
- 新增 `scripts/build/moduleGraph.cjs`：从入口递归解析 ESM 依赖并拓扑排序，含循环引用检测
- 新增 `scripts/build/transform.cjs`：ESM → 单作用域拼接，含跨模块顶层重名冲突检测
- 新增 `scripts/validate-bundle.cjs`：产物校验（存在性 / 体积 / 语法 / 未定义引用扫描）
- 新增 `src/ui/configUI/bootstrap.js`：浮动入口按钮与用户脚本菜单命令
- 新增 `docs/PROGRESS.md`：开发进度报告与遗留任务清单
- 新增 `src/types/puppeteer.d.ts`：可选依赖的最小类型声明
- 新增 `npm run build:web` 与 `npm run dev:prototype` 脚本

### Changed
- 按「单代码文件 ≤ 200 行」约定拆分 6 处超长文件（导出契约不变）：
  `eslint.config.js` → `eslint/rules/{core,bestPractices,quality}.js`；
  `src/i18n/manager.js` → `constants`/`storage`/`observers`/`formatters`/`lookup`/`loader`；
  `src/core/virtualDom/manager.js` → `cleanup`/`nodes`/`lifecycle`；
  `src/dictionaries/common/misc.js` → `miscOrganization`/`miscMarketing`/`miscActions`；
  `src/translation-core/selectorUtils/patterns.js` → `skipTags`/`skipIdsEntity`/`skipIdsTechnical`；
  `prototype/assets/prototype.css` → 9 个模块 + `@import` 聚合入口
- 修正 `misc.js` 中英文混排的译文（"数百万开发者 and 业务" → "数百万开发者与业务"）
- 构建产物体积改为按字节统计（原按字符统计会低估约 9%）
- `npm run build` 恢复为用户脚本构建；`validate` 指向真实校验脚本
- `partialTranslator` 的部分匹配默认开启（对齐原型设计）
- `eslint.config.js` 的 CommonJS 规则块扩展至全部 `**/*.cjs`，忽略项补 `.next`/`prototype`/`public`
- `src/lib/collector-logic.ts` 移除 `eval('require(...)')` 与死代码，改用 `spawn`，采集临时文件改写入系统临时目录
- `src/hooks/useCollector.ts` 消除 `any`，新增非 2xx 响应与事件流解析失败的显式错误提示
- `public/` 下 16 个源码文件的头注释路径由 `web/...` 修正为 `public/...`
- 文档同步：`README.md`、`docs/*`、`openspec/*`（改为指向 `docs/` 的索引）、`docs/config.yaml` 修正 `../spec` 无效路径
- 质量门禁现状：`npm run lint` 0 error / 0 warning，`tsc --noEmit` 通过，`npm run validate` 通过

### Known Issues
- `puppeteer` 已在 `package.json` 声明但未安装，批量 URL 采集暂不可用（未安装时返回明确提示）
- `jest.config.js` / `jest.setup.js` 为未启用状态（`jest` 未安装且无测试用例）
- `src/i18n/*`（9 个模块）已实现但无调用方，暂不参与打包，去留待决策（`docs/PROGRESS.md` P1-2）

---

## [1.9.23] - 2026-09-19

### Added
- 升级采集演示页为 Next.js（App Router, `src/` 模式）：`src/app`、`src/components`、`src/lib`、`src/hooks`、`src/config`
- 新增 `next.config.mjs`（根级，与源码解耦）
- 新增 `src/middleware.ts`（Edge 中间件，附加基础安全响应头）
- 新增 Tailwind CSS + PostCSS 根级配置（`tailwind.config.ts`、`postcss.config.mjs`），`preflight:false` 保留自包含组件样式
- 整合 ESLint（`eslint-config-next` + FlatCompat），与现有用户脚本规则并存
- 新增 Husky（`prepare` 脚本 + `.husky/pre-commit` 触发 lint-staged）

### Changed
- `layout.tsx` 引入 `src/app/globals.css`（Tailwind 入口），保留 `public/css` 组件样式
- 用户脚本核心（`src/core`、`src/translation-core` 等）保留独立构建，不纳入 Next 处理

---

## [1.9.22] - 2026-09-18

### Changed
- 重构 web/collector-guide.html 词典采集向导：移除无效的 Tailwind 依赖，改用自包含 CSS（离线可用）
- 统一品牌绿主题（GitHub 绿 #2ea44f），对齐中文插件视觉，去除 SaaS 蓝与彩虹渐变
- 同步更新向导 JS 注入的样式类（renderer/utils/stream）

---

## [1.9.20] - 2026-06-10

### Added
- 新增模块化工具函数：functionUtils、stringUtils、domUtils、urlUtils、securityUtils
- 新增 virtualNode.js 模块，拆分虚拟DOM节点逻辑
- 新增 versionUtils.js 模块，抽出版本比较和提取功能
- 新增 updateNotification.js 模块，独立更新通知UI

### Fixed
- 修复 utils.js 中 obfuscateData 函数缩进问题
- 修复 i18n.js 中 formatRelativeTime 时间计算逻辑
- 修复 configUI.js 中静态方法调用错误
- 修复 domUtils.js 语法错误（大括号不匹配）

### Changed
- 更新版本号至 1.9.20
- 重构 utils.js，从单一文件拆分为多个专用模块
- 重构 virtualDom.js，拆分为 VirtualNode 和 VirtualDomManager 两个模块
- 重构 versionChecker.js，拆分为版本工具、通知UI和主逻辑
- 优化构建脚本，纳入新拆分的模块文件
- 代码格式化，统一代码风格

---

## [1.9.21] - 2026-07-18

### Changed
- 更新项目名称为 GitHub Chinese 简体中文
- 更新 package.json 项目名称为 github-chinese
- 更新用户脚本名称为 GitHub Chinese 简体中文
- 更新所有文档和原型中的项目名称引用

---

## [1.9.19] - 2026-06-08

### Changed
- 优化翻译逻辑：在没有匹配的翻译时完全不处理 DOM 元素，避免不必要的操作
- 更新版本号至 1.9.19
- 提升翻译性能，减少对无匹配内容的处理开销

---

## [1.9.18] - 2026-06-07

### Added
- 添加 GitHub 首页和个人资料页面的新翻译词条
- 完善 openspec 项目规范文档

### Fixed
- 修复 core/errorHandler.js 的模块导入路径问题
- 优化 package.json 的 lint 脚本配置

### Changed
- 更新版本号至 1.9.18
- 精简翻译词典，删除冗余和无效词条
- 优化 README.md，面向普通用户简化描述
- 更新文档结构，更加用户友好

---

## [1.9.17] - 2026-06-07

### Added
- 更新翻译词库，添加 GitHub 首页和个人资料页面翻译
- 同步 openspec 规范文档

### Changed
- 更新版本号至 1.9.17
- 格式化所有代码文件
- 构建优化后的用户脚本

---

## [1.9.16] - 2026-06-06

### Added
- 添加 Tampermonkey 菜单命令支持（打开配置、立即翻译页面）
- 添加性能监控面板，实时显示翻译性能

### Fixed
- 修复脚本在 Chrome 油猴插件中不生效的问题
- 修复字典文件加载顺序问题
- 修复测试文件导入路径问题

### Changed
- 更新项目名称为 GitHub Chinese 简体中文
- 更新版本号至 1.9.16
- 统一使用 Date.now() 进行计时
- 优化浮动按钮创建逻辑和样式
- 删除冗余的 utils/ 和 dist/ 目录
- 更新构建脚本，移除 dist 目录相关代码

---

## [1.9.5] - 2026-05-01

### Added
- 添加 Trie 树和 LRU 缓存管理模块
- 添加 i18n 自动化工具界面

### Fixed
- 修复构建脚本对 ES6 模块导出语句的处理
- 移除构建文件中的 source map 注释

### Changed
- 更新版本号至 1.9.5
- 简化构建脚本并更新文件版本号
- 删除过时文档文件
- 更新 README 中的用户脚本安装链接

---

## [1.9.4] - 2026-05-01

### Changed
- 更新版本号至 1.9.4
- 精简 README.md 文档内容

---

## [1.9.3] - 2026-05-01

### Changed
- 删除 openspec/docs 冗余文档
- 简化项目文档结构

---

## [1.9.2] - 2026-05-01

### Changed
- 添加 LRU 缓存模块和 Trie 树功能

---

## [1.9.1] - 2026-05-01

### Fixed
- 修复 Trie 树 findAllMatches 方法参数问题
- 修复 i18n.js 模块导出问题

### Changed
- 统一所有文件版本号为 1.9.1
- 移除 UMD 模块导出，仅保留 ES6 模块导出
- 更新项目规范文档

---

## [1.9.0] - 2026-01-09

### Changed
- 重构项目文档结构并更新配置
- 更新版本至 1.9.0 并重构文档结构
- 优化构建脚本，实现版本历史的自动保留
- 清理 openspec/docs 下的冗余备份文件夹
- 修复代码规范问题，统一项目版本号管理

---

## [1.8.182] - 2026-01-09

### Changed
- 同步版本号
- 优化构建脚本
- 更新翻译词典文件的版本号和日期

---

## [1.8.181] - 2026-01-08

### Changed
- 清理冗余代码
- 修复代码规范问题
- 统一项目版本号管理

---

## [1.8.88] - 2025-11-10

### Changed
- 修复代码规范问题
- 统一项目版本号管理
- 优化 .gitignore 配置

---

## [1.8.87] - 2025-11-10

### Improved
- 增强页面监控性能
- 优化翻译缓存机制

### Fixed
- 修复已知兼容性问题

---

## [1.8.86] - 2025-11-10

### Added
- 添加新页面模式支持

### Changed
- 更新翻译词典
- 改进错误处理机制

---

## [1.8.85] - 2025-11-10

### Improved
- 优化 DOM 操作性能
- 添加更详细的错误日志
- 更新构建脚本功能

---

## [1.8.84] - 2025-11-10

### Added
- 支持更多 GitHub 页面

### Improved
- 优化翻译效率

### Fixed
- 修复界面布局问题

---

## [1.8.172] - 2024-06-18

### Added
- 新增 GitHub Codespaces 界面翻译支持
- 添加 GitHub Copilot 完整界面翻译
- 支持 GitHub Explore 页面翻译
- 新增完整的贡献指南文档

### Improved
- 实现多级缓存机制，显著提升翻译性能
- 优化了 DOM 监听策略，减少页面卡顿
- 更新了安装指南和用户操作指南

### Fixed
- 修复了在 Edge 和 Safari 浏览器中的特定兼容性问题

---

## [1.8.172] - 2024-06-02

### Fixed
- 修复了在 GitHub Actions 页面上的翻译错误问题
- 解决了与某些浏览器扩展的冲突问题

### Improved
- 优化了内存管理，减少了长时间运行时的内存泄漏
- 更新了 API 文档，添加了更详细的使用示例

### Security
- 增强了 XSS 防护措施

---

## [1.0.0] - 2023-05-15

### Added
- 发布核心翻译功能，支持 GitHub 主要页面的中文翻译
- 实现翻译词典管理系统
- 添加页面监控和自动翻译功能
- 支持自定义翻译和白名单配置
- 实现版本检查和更新提醒
- 提供完整的用户文档和使用指南

### Improved
- 优化了翻译性能，减少了页面加载延迟
