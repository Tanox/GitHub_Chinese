# 已交付任务归档（Task Archive）

> 版本：**v1.15.0** ｜ 更新日期：2026-12-08
> 本文件归档 `docs/tasks.md` 中**已交付**的任务，便于追溯。
> 活跃任务清单见 [`docs/tasks.md`](./tasks.md)（唯一权威来源）。

---

## 1. 里程碑索引（按交付版本）

| 任务 | 能力 | 交付版本 |
|------|------|---------|
| T1–T11 | 安全加固 / CSP / a11y / 命名澄清 / 文档整理等 | v1.9.x（详见 CHANGELOG v1.9.33–v1.9.42） |
| T12–T17 | 采集成功率 / 覆盖率度量（提取精准 · SPA 适配 · 单页鲁棒 · 并发限流 · 匹配增强 · 覆盖率度量） | v1.10.0 等 |
| T26 | `page.evaluate` 序列化回归修复 | v1.10.2 |
| T22 | 覆盖率看板 UI | v1.11.16 |
| T21 | 翻译建议 + 词典助手页（localStorage 持久化） | v1.12.6 |
| T19 / T20 / T23 / T24 / T25 | 词库管理台（搜索 / 批量 / 审阅 / 导入导出 / 合并入库 / 历史对比） | v1.13.9 |
| T18 | 采集源扩展（登录态 cookie 注入 / HAR 会话导入 / UI 区域覆盖） | v1.13.10 |
| T27–T36 | 采集重构 / 解耦 / URL 上限 / SSRF 重定向 / 鉴权限流 / SSE 复用 / 前端重构 / 词条事件解耦等 | 见 CHANGELOG |
| T37 | 文档与记忆整理（术语 / 版本 / 布局统一、code-review 治理、MEMORY 耐久化） | v1.13.12 |
| T38 | 清理预存 ESLint 错误（`tests/batch-collector.test.mjs` 两处 `_` 未使用） | v1.13.13 |
| T39 | 应用页脚更新时间单一来源化（`BUILD_DATE`） | v1.13.18 |
| 未编号 | 文档治理：建立 SSOT 体系、重写 `coding-style`/`development`/`README`、修正失真路径与术语、修复 CI/钩子缺口 | v1.13.24 |
| W5 | 采集工作台 serverless / 无浏览器架构——决议采纳「自托管服务」路径，交付权威文档 `docs/collect-service.md` | v1.13.26 |
| 未编号 | 全量代码审查：页脚版本 / build 编号规范（10 位 `yymmddhhmm`）落地、SSRF 与 Cookie 域名边界加固、子进程 / SSE / 异步恢复等缺陷修复、语义化 id 补齐、回归测试与文档记忆同步 | v1.13.28 |
| REF-1~REF-8 | 结构性重构：死代码清理、桶导出拆解、重复实现归并、门面归位、lib 边界固化、构建白名单化、文档回写 | 未发版（重构分支） |
| T40 | 用户脚本导致 GitHub 页面加载不完整：翻译器改为原地改写文本节点（不再搬移 DOM），隐藏判定与内容指纹去重化，Trie 部分匹配加长度上限 | 未发版（重构分支） |
| T41 | 词典治理与门禁补齐（参照 Vercel-cn）：分册清单单一来源、77 处重复键去重、词典/翻译/版本三类校验脚本 | 未发版（重构分支） |
| T42 | 用户脚本结构重构：解除 core 反向依赖、页面卸载状态单一事实源、页面模式下沉 core、装配根依赖注入、门面瘦身 | 未发版 |
| SEO-3 | 7 条历史 Release 说明补全：REST `PATCH /releases/{id}` 写入结构化正文（亮点 + 变更明细 + 安装/反馈/定位句），消除 3 条空说明与 4 条指向旧仓库 `sutchan/GitHub_i18n` 的失效链接 | 未发版 |
| T43 | 页面内容翻译：README / 文件页 / Wiki 的 `.markdown-body` 文本节点纳入本地词典替换（跳过代码块与链接地址），面板新增开关，并修掉配置持久化从未生效的老问题 | v1.14.0 |
| T44 | 个人主页界面字符串补漏：放开 `/label/` 一刀切跳过、React 拆分文本节点整串合并匹配、`aria-hidden` 改按可见性判定；词典 +40 条（月份 / 星期全称与缩写、`Customize your pins`、`Loading`） | v1.14.1 |
| T45 | 全局导航面板补漏：Primer Portal 根纳入 DOM 观察（启动绑定 + 回调补绑 + 定时重试）并并入关键区域；`owner/repo` 标识符取消部分匹配；词典 +7 条 | v1.14.2 |
| T46 | 头像下拉菜单与贡献图例补漏：id 跳过规则收紧为以编号结尾（`/-\d+$/`），修掉 React useId（`_r_10_--label`）被判为技术 id 导致带编号菜单项永不翻译；词典 +26 条 | v1.14.3 |
| T47 | 统计类动态文案翻译：7 条模板规则（贡献数 / 提交数 / 仓库数 / 日期 / 月份年份）、跨子元素整串替换并排除 sr-only 文本、链接与按钮不覆盖；词典 +4 条 | v1.15.0 |

---

## 2. 重点验收要点（留痕）

- **T39（v1.13.18）**：`src/userscript/version.js` 新增 `BUILD_DATE` 单一来源（与 `VERSION` 同步），`src/components/Shell.tsx` 页脚「更新时间」改用 `BUILD_DATE`，消除此前硬编码 `2026-10-03` 的漂移（版本号早已取自 `VERSION`，符合 `docs/coding-style.md` §5.12）。
- **T18（v1.13.10）**：
  - T18-a 登录态 cookie 注入（`collector-core` 支持 `cookies`，`page-navigation.applyCookies` 注入）
  - T18-b HAR/会话导入工具（`scripts/har-import.cjs` + `extract-html-text.js`）
  - T18-c 扩展选择器/作用域覆盖更多 GitHub UI 区域
- **T19 / T20 / T23 / T24 / T25（v1.13.9）**：词库管理台能力统一经「词库管理」页接入；T20 合并入库以「入库补丁」（added/updated 分离）形式产出，供手动入库到 `src/dictionaries/`；T23 历史对比读取 `docs/collect-history.json`，采集流程写入后自动生效。
- **v1.13.24 文档治理**：详见 `CHANGELOG.md` 1.13.24 节。核心为——单一权威来源（SSOT）分工表 + 统一术语表；编码/开发规范以代码实况为准（修正函数 150 行/参数 5/复杂度 30 等失真数值）；修正失效路径（`main/index.js`、五页路由、`docs/collect-history.json`）；消除 6 处重复定义；修复 `package.json` 的 `main` 路径、`validate` 脚本、缺失的 `.husky/pre-commit`、失效 CODEOWNERS。
- **W5（v1.13.26）**：维护者决议采纳「自托管服务」路径（三选一：自托管服务 / 无头浏览器池化 / 纯客户端增强）。现状代码已完备——`server/collect-service/`（Express + SSE，复用 `collector-core`）+ `src/lib/collect-service-client.js`（代理与回退）+ 双端令牌契约均有实现与单测覆盖，故零额外核心开发；本轮交付唯一权威文档 `docs/collect-service.md`（部署 / 接口契约 / 鉴权成对配置 / 排查 / 安全建议），并在 `docs/README.md` 索引、`docs/architecture.md` 数据流要点、`docs/project.md` 任务注记中挂接引用。
- **REF-1~REF-8（2026-12-04，未发版）**：结构性重构，方案与实施偏差见 `docs/refactor-plan.md` §9。核心结果——产物 200.86 KB → 190.74 KB（−5.0%），模块 92 → 83，源码 183 文件 / 15279 行 → 177 文件 / 14902 行；删除桶导出 `utils/utils.js` 与 12 个零使用导出；`describeError` / `delay` / 卸载事件注册 / 采集作用域判定各收敛为单一来源；`elementTranslator` / `domObserver` / 配置面板样式统一为目录门面 `index.js`；`request-body` 成对文件合为目录；构建边界改白名单并对未登记目录告警。门禁：lint / lint:length / typecheck / build:userscript / 178 单测全绿。
- **T40（2026-12-04，未发版）**：用户反馈「脚本导致 GitHub 页面加载不完全」。根因是 `elementTranslator.translateElement` 对每个候选元素把全部子元素 `removeChild` 到 `DocumentFragment`、递归翻译后逐个回插——在 GitHub 这类 React + 多 MutationObserver 的页面上，反复摘除重插会打断组件渲染（页面停在骨架屏），并产生海量 `childList` 记录反向触发翻译。修复：① 只改写元素自身直接文本节点的 `nodeValue`，不搬移任何元素节点；② `shouldTranslateElement` 改用直接文本子节点判定，隐藏判定换 `Element.checkVisibility()`（回退样式判定）；③ `VirtualNode` 对 `childElementCount ≥ 8` 的容器跳过内容指纹；④ Trie 部分匹配加 120 字符上限并去掉逐字符拼接；⑤ 增量与兜底路径在容器范围内展开可翻译元素。验证：jsdom 压测 6004 节点 / 4500 候选元素 1.29 s 完成，节点数与容器子元素数前后完全一致；`tests/element-translator.test.mjs` 8 用例 + 全量 186 用例全绿；产物 191.36 KB。
- **T41（2026-12-07，未发版）**：参照 `Vercel-cn` 的「分册清单 + 单一校验入口」治理词典。诊断：10 个词典文件里 77 处跨分册重复键（76 同名 + 1 大小写变体），逐条比对译文全部相同、0 处值冲突；`codespaces.js` 16 键中 15 键是别册副本。处置：新增 `registry.js` 作分册清单唯一来源（合并 / 看板 / 门禁共用）；按语义归属重排后删除重复键，`mergeAllDictionaries()` 去重前后逐键一致（仅 `Code review` 大小写归一）；`codespaces.js` 剩余 1 条错误提示迁入 `miscActions` 后删册；删 `common/misc.js` 门面。门禁：新增 `lint:dict`（未登记分册 / 跨册重复 / 非法词条 / 词条基线）与 `lint:i18n`（真实引擎 18 条抽样）；版本校验 3 → 7 槽位；顺带修复词典管理台完成率恒 100%（`stringExtractor` import 断裂且方法未实现，改按「待翻译: 」口径并删文件）。验证：lint / lint:length / typecheck / lint:dict / lint:i18n / build / validate / 186 单测全绿；产物 188.47 KB / 82 模块。
- **T42（2026-12-07，未发版）**：用户脚本结构重构（方案与四批实施见 `docs/refactor-plan.md` §12）。诊断（脚本实测）：66 文件 / 4897 非空代码行，0 循环依赖、0 孤立模块，最大文件 191 行；真问题是**依赖方向与状态归属**——① `core/errorHandler` 反向 import `translation-core/dictionaryManager`；② `isPageUnloading` 在 6 个对象各存一份，其中 3 处只写不读，`perfPanel` 还读一个从未赋值的 `window.isPageUnloading`；③ `page-monitor` 的 `domObserver` 与 `translationTrigger` 直接穿透 `translationCore` 门面；④ `configUI` 通过 `window.GitHub_i18n` 取翻译动作；⑤ `perfPanel` 直接 import 核心门面。处置：钩子化词典恢复、`pageLifecycle` 成为唯一卸载状态源、`pageModeDetector` 下沉 core、`main/lifecycle` 作为装配根注入三类能力、`errorHandler` 拆出 `overflow.js`、删除 `translationCore` 上 5 个零引用转发并断开 `translator` 内部回环。验证：lint / lint:length / lint:dict / lint:i18n / 版本 7 槽位 / build / 186 单测全绿；产物 192.88 KB / 83 模块。
- **SEO-3 + 归属统一（2026-12-08，未发版）**：仓库 owner 由 `Tanox` 变为 `sutchan` 后，全仓 73 处现行链接与元信息统一（`CHANGELOG` 历史条目按规范保留）。过程中查出三个此前被长度校验放过的缺陷——① 仓库 description 的中文在 `PATCH /repos` 写入时被终端编码打成 `?`（长度仍 223 字符，故未暴露），改用 node `fetch` + `charset=utf-8` 重写为 217 字符；② `layout/robots/sitemap` 的 `NEXT_PUBLIC_SITE_URL` 兜底值指向已 404 的 `tanox.github.io`，而 Pages 实际绑定的 `github.ewuse.com` DNS 未解析、站点整体不可达（登记 SEO-4）；③ 「Release 无写入 API」是误判——`PATCH /repos/{owner}/{repo}/releases/{id}` 可用，据此把 7 条历史 Release 说明全部补齐（3 条空说明、4 条只有 `Full Changelog` 且指向旧仓库 `sutchan/GitHub_i18n`），回读校验中文完好、无旧仓库链接。
- **T43（2026-12-08，v1.14.0）**：用户要求「添加页面内容翻译」，经确认口径为**引擎用本地词典、保持完全离线**、**范围仅 README 与文件内容**（不做 Issue/PR 评论）。实现：新增 `translation-core/contentTranslator.js`，以 `TreeWalker` 遍历 `.markdown-body` 的文本节点，逐节点走 `dictionaryManager` 的「精确 → 大小写不敏感 → 部分匹配」链路；跳过 `pre` / `code` / 高亮（`token`、`highlight`、`language-*`、`blob-code`）、跳过链接可见文字为 URL 本身者，只替换命中词条，长段落（>120 字符）不做部分匹配，因此呈现为术语级补译而非整段机器翻译。安全与性能：只改 `nodeValue`、不移除回插任何元素；单次最多 800 节点；已处理节点记 `WeakSet`，DOM 增量只补新节点。配置面板「基本设置」新增「翻译页面内容（README / 文件正文）」，默认开启。顺带修复配置持久化：`configStore.saveUserSettings` 此前落盘扁平键，重启后 merge 到 `CONFIG` 顶层而真实读取路径是 `CONFIG.performance.*`（等于从不生效），同时 `configUI` 构造函数从未把 `settings` 交给 `mergeUserConfig`；现两者均已对齐。验证：`tests/content-translator.test.mjs` 3 用例 + 全量 189 用例全绿、7 槽位版本一致（含 3 个原型页脚 `V1.14.0·`）、lint / lint:length / lint:dict / lint:i18n / format:check 全绿；产物 200.24 KB。
- **T44（2026-12-08，v1.14.1）**：T43 交付后用户截图反馈个人主页 tab 栏、置顶区、贡献日历仍是英文。根因三处——① `SKIP_CLASS_PATTERNS` 的 `/label/` 把 `Button-label` / `p-label` / `UnderlineNav-item-label` 这些文案容器整片挡掉；② React 把 `Contribution<!-- --> settings` 拆成两个文本节点，逐节点查词典落空且 `settings` 被部分匹配成「设置」，产出「Contribution 设置」；③ `aria-hidden` 一律跳过，而 GitHub 贡献日历把完整月份放 `sr-only`、把视觉缩写 `Dec` / `Sun` 挂 `aria-hidden`，结果只翻了不可见的全称。处置：移除 `/label/` 并新增 `isUserLabelElement`（class 命中 `Label` 且 style 含 `--label-*` 才判为用户标签，可见性徽章 `Public` 恢复翻译）；`elementTranslator` 对「子节点全为文本/注释且多于一个文本节点」先整串合并匹配（上限 120 字符），命中则整段写入首节点、其余置空但保留结构；`aria-hidden` 不再直接跳过，改由 `checkVisibility` 与 class/tag 规则判定。词条：`Customize your pins`、`Pinned Loading`、`Day of Week`、12 个月 + 12 缩写、7 星期 + 7 缩写、`Loading`，词典 458 → 499。验证：内置浏览器真实登录态页面注入构建产物后，tab 栏「概览 / 仓库 / 项目 / 包 / 星标」、`自定义固定项`、`贡献设置`、`公开`、`星期`、`12 月` 全部命中；`tests/element-translator.test.mjs` 新增 3 用例 + 全量 192 用例全绿；lint / lint:length / lint:dict / lint:i18n 通过；产物 204.54 KB / 84 模块 / 7 槽位 1.14.1 一致。
- **T45（2026-12-08，v1.14.2）**：用户再次截图，全局汉堡菜单 14 项仍是英文。诊断：① `domObserverConfig.selectOptimalRootNode` 在 profile / dashboard 模式只取 `main`，而弹窗、下拉菜单、命令面板全部经 Primer Portal 挂到 `#__primerPortalRoot__`（在 `body > div.logged-in > #__primerPortalRoot__`），点开菜单的插入完全不在观察范围；② 即使触发，`translationTrigger.delayedTranslate` 也只处理 `pageAnalyzer.identifyKeyTranslationAreas()` 返回的「关键区域」，Portal 不在其中；③ `isMutationContentRelated` 对 profile 模式下的 childList 一律 `return false`。处置：`setup.js` 新增 `ensurePortalRootObserved`（幂等绑定，mutation 回调补绑）与 `schedulePortalRootBinding`（1s×6 重试，覆盖 React 晚建容器）、`isPortalContentMutation`（Portal 内新增带文本节点即触发）；`pageAnalyzer` 在关键区域列表末尾追加有内容的 Portal 根；`dictionaryManager` 对 `owner/repo` 形式文本跳过 Trie 部分匹配。词条 +7（`Home`/`Feed`/`All issues`/`All pull requests`/`All repositories`/`Top repositories`/`Show more`），`MCP registry` 复用 explore 既有键，词典 499 → 506。验证：内置浏览器真实登录态页面开菜单后 14 项全中文、`Tanox/OpenPNR` 保持原文；lint / lint:length / lint:dict / lint:i18n / 192 单测全绿；产物 209.74 KB / 84 模块 / 7 槽位 1.14.2 一致。
- **T46（2026-12-08，v1.14.3）**：用户第四张截图，头像下拉菜单多项仍是英文。诊断分两层：① 缺词条——`Profile` / `Gists` / `Organizations` / `Enterprises` / `Copilot settings` / `Appearance` / `Accessibility` / `Try Enterprise` / `Free` 均无整词条目，`Organizations` 因此走了 `Organization` 的部分匹配、被拼成「组织s」；② 有词条却不翻——`Settings`（设置）、`Sign out`（登出）在同一菜单里始终英文。用临时节点验证词典与 `translate` 单元素路径均正常（`Repositories`→仓库、`Settings`→设置、`Sign out`→登出 全部命中），说明异常在元素自身的跳过判定。对比同一菜单的 label span 属性后定位：id 为 `_r_q_--label`（无数字）的仓库、星标能翻，id 为 `_r_10_--label`（两位数）的设置、出口类全部不翻——`SKIP_ID_ENTITY_PATTERNS` 里的 `/\d+/`、`/-\d+/`、`/_\d+/` 把 React useId 生成的所有 id 判成技术标识。处置：三条宽规则收敛为 `/-\d+$/`（只跳过以编号结尾的实体 id），构建哈希类 id 由 `/[0-9a-f]{12,}/i` 兜住（`skipIdsTechnical` 里原 `/\b\w+[0-9]\w*\b/` 同样过宽，一并替换）。词条 +26：头像菜单 13 条（`Profile`/`Gists`/`Organizations`/`Enterprises`/`Copilot settings`/`Appearance`/`Accessibility`/`Try Enterprise`/`Free`/`Edit status`/`Account switcher`/`Create new...`/`Create new repository`）、贡献图图例与活动区 13 条（`Less`/`More`/`No contributions.` 等五档图例、`Private contributions`/`Activity overview`/`Retry.`/`Save pins`/`Show more activity`/`Load more`），词典 506 → 532。验证：内置浏览器真实登录态页面注入产物后点头像，菜单 16 项全中文（个人资料 / 仓库 / 星标 / 代码片段 / 组织 / 企业 / 赞助者 / 设置 / Copilot 设置 / 功能预览 / 新建 / 外观 / 无障碍 / 试用企业版 / 免费 / 登出），贡献图 7 条图例全中文，用户名与仓库名保持原文；lint / lint:length / lint:dict / lint:i18n / 192 单测全绿；产物 211.25 KB / 84 模块 / 7 槽位 1.14.3 一致。
- **T47（2026-12-08，v1.15.0）**：用户第五张截图，个人主页贡献区仍是英文。分类归纳：① 带变量的句子——`12,894 contributions in the last year`、`Created 338 commits in 21 repositories`、`Created 2 repositories`、`December 2026`、`This contribution was made on Dec 3`，词典只能整串命中，这类句子永远进不了词条表；② 纯短语——`Contribution settings`、`Learn how we count contributions`、`Show more activity`、`Less` / `More` 与月份、星期缩写，属于缺词条或已由 T44 覆盖但当时未落到该区域；③ 页脚 `Community` 缺词条。做法：新增 `translation-core/patternTranslations.js`，把「正则识别 + 变量回填」做成 7 条规则（过去一年贡献数、创建提交与仓库数、创建仓库数、贡献产生日期、月份与年份、某日贡献数、某日无贡献），排在精确匹配之后、Trie 部分匹配之前——顺序很关键，否则部分匹配会先把单词翻成半句。数字原样保留，英文日期回填为「12 月 3 日」。跨元素问题：GitHub 把数字单独放进 span（`<span>12,894</span> contributions in the last year`），逐文本节点成不了句，因此在 `elementTranslator` 增加 `translatePatternWithChildren`：仅当元素有子元素、整串长度 ≤ 160、文本节点 ≤ 8、不含 `a` / `button`、且整串命中模板时才动手，译文写入首个文本节点、其余置空，元素节点一个不动；`sr-only` / `VisuallyHidden` 内的文本（按钮里的 Expand）不参与拼接、也不清空，读屏照旧。词条 +4：`Learn how we count contributions`、`Seeing something unexpected? Take a look at the`、`GitHub profile guide`、`Community`，词典 532 → 536。验证：真实登录态页面注入 1.15.0 产物后构造同构节点，`12,894 contributions in the last year` → 过去一年 12,894 次贡献、`Created 338 commits in 21 repositories` → 创建了 338 次提交，涉及 21 个仓库（sr-only 的 Expand 保留）、`Created 2 repositories` → 创建了 2 个仓库、`December 2026` → 2026 年 12 月、`This contribution was made on Dec 3` → 此贡献产生于 12 月 3 日；非模板文本 `Hello World` 不跨元素合并；`Settings` / `Repositories` / `Community` 等词条照常命中；页脚「条款 / 隐私 / 安全 / 状态 / 社区 / 文档 / 联系」全中文。门禁：lint / lint:length / lint:dict / lint:i18n 与 199 单测全绿（新增 `tests/pattern-translations.test.mjs` 6 例，`tests/element-translator.test.mjs` 2 例改写）；产物 219.91 KB / 85 模块 / 7 槽位 1.15.0 一致。

---

> 完整验收要点与发版记录见 [`CHANGELOG.md`](../CHANGELOG.md) 对应版本小节。本归档文件仅作追溯，不再维护。
