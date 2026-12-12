# 项目规范

> 版本：**v1.17.2** ｜ 版本权威源：`src/userscript/version.js` ｜ 指标快照：2026-12-09

## 项目概述

GitHub Chinese 简体中文是一个浏览器用户脚本项目，为 GitHub 网站提供中文本地化翻译支持；同时附带一个基于 Next.js 的词典采集工作台，用于持续沉淀翻译词条。

### 核心功能

- **静态文本翻译**：将 GitHub 界面的英文文本翻译为中文
- **动态内容监控**：监听 DOM 变化，自动翻译新增内容
- **多模式支持**：支持 Issue、PR、Code、Explore、Codespaces 等页面的智能翻译
- **性能优化**：Trie 树部分匹配、LRU 缓存、虚拟 DOM、批量处理
- **词典采集工作台**：从 GitHub 页面抓取 UI 词条，清洗后沉淀为本地词典
- **配置与更新**：内置配置面板、性能监控面板与自动更新检查

### 技术栈

| 层次 | 技术 |
|------|------|
| 用户脚本 | JavaScript (ES6+)、ES Modules、Tampermonkey / Greasemonkey API |
| 采集工作台 | Next.js 16（App Router）、React 19、TypeScript、Tailwind CSS |
| 采集内核 | puppeteer-core（可选依赖）+ 系统 Chrome / Edge（Headless 抓取） |
| 构建 | 自研 ESM 依赖图拼接（`build.cjs`）+ Next 构建 |
| 质量 | ESLint（Flat Config）、Prettier、Husky + lint-staged |

---

## 目录结构

```
GitHub_Chinese/
├── src/                              # 源码根目录（用户脚本 + 采集工作台）
│   ├── userscript/                   # 用户脚本引擎
│   │   ├── main/                     # 入口 index.js + 生命周期编排 lifecycle.js
│   │   ├── core/                     # 基础设施（缓存 / 错误 / Trie / 虚拟 DOM）
│   │   ├── translation-core/         # 翻译核心引擎（elementTranslator/ 为目录门面 index.js + critical/stats 分片）
│   │   ├── page-monitor/             # DOM 与路由监听（domObserver/ 为目录门面 index.js + config/constants/setup/trigger/elementChecker/mutationAnalyzer）
│   │   ├── ui/                       # 配置界面（configUI/ 门面 index.js）与样式分片（styles/configUI/ 门面 index.js）
│   │   ├── config/                   # 全局配置与配置分片（performance / selectors / elements）
│   │   ├── versionChecker/           # 远程版本抓取
│   │   ├── updateNotification/       # 更新通知 UI
│   │   ├── version.js                # 版本信息（单一版本源）
│   │   └── versionUtils.js           # 版本比较与提取
│   ├── dictionaries/                 # 翻译词典
│   │   └── common/                   # 通用词典（nav / repo / pr / issue / misc 及其分片）
│   ├── app/                          # Next.js App Router（采集工作台，五页：/ ·/overview ·/coverage ·/dictionary ·/dictionary/manage）
│   │   ├── page.tsx                  # 采集控制台（服务端外壳 + 客户端岛）
│   │   ├── overview/page.tsx         # 项目概览（服务端实时指标）
│   │   ├── coverage/page.tsx         # 覆盖率 / 缺口看板（T22）
│   │   ├── dictionary/               # 词典助手页 + dictionary/manage 词库管理台
│   │   ├── api/collect/route.ts      # 文本粘贴采集
│   │   ├── api/batch-collect/route.ts# 批量 URL 采集
│   │   ├── styles/                   # 模块化 CSS（17 个文件，layout.tsx 统一注册）
│   │   ├── layout.tsx / globals.css  # 外壳布局与全局样式入口
│   │   └── robots.ts / sitemap.ts    # SEO
│   ├── components/                   # Shell / TopNav（服务端）+ navItems（导航源）+ CollectorConsole（客户端岛）+ Dashboard / DataCenter / PreviewTable / ScriptInjector（叶组件）
│   ├── hooks/                        # useCollector.ts（状态 Hook）+ collector-types / constants / sse.ts（拆分模块）
│   ├── lib/                          # 采集内核：collector-core / dictionary-processor / extract-page-text / page-navigation / collector-logic / request-body/（index.js + limit.ts）/ url-guard（SSRF）/ browser-resolver / browser-semaphore / collect-codes / coverage-report / sse-stream / api-guard（鉴权限流）/ batch-collector / project-metrics
│   ├── utils/                        # 双端通用工具（functionUtils / securityUtils / string 分片；tools/ 仅保留工作台侧 dictionaryStats + stringExtractor）
│   ├── types/puppeteer-core.d.ts     # 可选依赖类型声明
│   └── proxy.ts                      # 安全响应头 + nonce CSP（Next 16 起取代 middleware）
├── prototype/                        # 高保真原型（单文件自包含 HTML，CSS 内联、无服务器）
│   ├── prototype.html                # 高保真可交互原型（动效 + 真实数据）
│   ├── wireframes.html               # 组件库规范（基础 / 复合 / 业务组件 + 使用规则）
│   └── app.html                      # 应用级页面走查
├── scripts/
│   ├── build/                        # build.cjs 构建入口 + moduleGraph.cjs 依赖图 + transform.cjs ESM 拼接
│   ├── check-file-length.cjs         # 行数门禁（≤200 行）
│   ├── check-version-consistency.cjs # 版本一致性校验（发布作业）
│   ├── extract-release-notes.cjs     # Release Notes 抽取（发布作业）
│   └── collect-dict.cjs 等           # 词典采集 / 清洗 / 合并 / 审阅工具链
├── tests/                            # 单测（node --test）、integration/、helpers/
├── server/collect-service/           # 独立采集服务（W5 解耦，可自托管部署的 Node 服务）
├── docs/                             # 正式规范文档（权威正文，入口 docs/README.md）
├── build/                            # 用户脚本构建产物（需纳入版本控制）
├── next.config.mjs                   # Next 配置（根级，与 src 解耦）
├── tailwind.config.ts / postcss.config.mjs
├── eslint.config.js + eslint/rules/  # ESLint Flat Config（规则按类拆分）
├── .husky/pre-commit                 # 提交前钩子（lint-staged）
├── tsconfig.json                     # TypeScript 配置（strict + @/* 别名）
├── package.json                      # NPM 包配置（含 Prettier 与 lint-staged 配置）
└── CHANGELOG.md
```

---

## 核心模块说明

### 1. translation-core（翻译核心）

执行实际翻译工作的核心引擎。

- `dictionaryManager.js`：词典加载、哈希索引、Trie 树与缓存查询
- `elementSelector.js` / `selectorUtils`：筛选需要翻译的元素
- `elementTranslator/`（`index.js` 门面 + `stats.js`、`critical.js` 分片）：单元素翻译与关键区域兜底翻译
- `contentTranslator.js`：README / 文件页 `.markdown-body` 正文的术语级补译（跳过代码块与链接地址）
- `partialTranslator.js`：基于 Trie 树的部分匹配翻译
- `translator.js` / `batchProcessor.js`：翻译编排与分批执行
- `pageModeDetector.js`：识别当前页面模式（Code / Issue / PR / Explore 等）
- `performanceMonitor.js` / `cacheController.js`：性能统计与缓存治理
- `lifecycle.js`：翻译核心的初始化与资源清理

### 2. page-monitor（页面监控）

负责监听 GitHub 页面变化，检测新内容并触发翻译。

- `domObserver.js`（+ `domObserver/*`）：MutationObserver 监听与突变权重分析
- `pathListener.js`：监听路由变化，检测 SPA 页面切换
- `pageAnalyzer.js`：分析页面类型，确定翻译策略
- `translationTrigger.js`：节流触发翻译
- `state.js`：页面监控运行状态（路径 / 模式 / 卸载标记 / DOM 缓存）

### 3. core（基础设施）

- `cacheManager.js`：LRU 缓存，减少重复翻译
- `trie.js`：Trie 树结构，加速部分匹配查询
- `errorHandler/`：分级错误处理与恢复（`index.js` / `constants.js`）
- `virtualDom/`：虚拟 DOM 优化（`index.js` / `manager.js` / `node.js` / `nodes.js` / `constants.js`）
- `pageLifecycle.js`：页面卸载事件统一注册

### 4. ui（用户界面，`src/userscript/ui/`）

- `configUI/index.js`：配置面板主类与全局单例
- `configUI/store.js`：用户配置持久化（`localStorage` + 轻量混淆）
- `configUI/renderer.js`：面板 DOM 渲染
- `configUI/bootstrap.js`：浮动入口按钮与用户脚本菜单命令
- `components/dom.js`：配置面板 DOM 构建原语（分区 / 行 / 勾选项 / 文字行）
- `components/perfPanel.js`：性能监控面板
- `styles/configUI/*`：面板样式（base / buttons / components）

### 5. 采集工作台（Next.js）

- `src/app/page.tsx`：采集控制台服务端外壳；交互收敛在 `src/components/CollectorConsole.tsx` 客户端岛
- `src/app/overview/page.tsx` / `src/app/coverage/page.tsx`：项目概览、覆盖率/缺口看板（T22）（`coverage` 为 `force-dynamic` 服务端实时统计）
- `src/components/Shell.tsx` / `TopNav.tsx`：服务端外壳与顶部导航；`navItems.ts` 为导航唯一数据源
- `src/components/CollectorConsole.tsx` 叶组件：`ScriptInjector`（探针复制）、`DataCenter`（文本/批量归集 + JSON 导出）、`PreviewTable`（词条预览）、`Dashboard`（实时进度/终端/备份）
- `src/hooks/useCollector.ts`：采集状态与 SSE 事件流解析；`collector-types.ts` / `collector-constants.ts` / `collector-sse.ts` 按职责拆分
- `src/lib/collector-core.js`：Headless 抓取与采集编排（链路唯一实现）
- `src/lib/dictionary-processor.js`：调用 `scripts/collect-dict.cjs` 的子进程桥接（`term` 结构化事件下发，解除前后端输出耦合）
- `src/lib/extract-page-text.js`：浏览器端自包含文本提取（作用域根 + 噪声过滤），可经 `page.evaluate` 注入
- `src/lib/page-navigation.js`：导航超时降级、hydration 等待、滚动懒加载、指数退避重试
- `src/lib/collector-logic.ts` / `request-body.js` / `collect-codes.js`：类型门面、请求体校验、错误码契约
- `src/lib/url-guard.js`（SSRF）、`browser-resolver.js` / `browser-semaphore.js`（浏览器解析与并发限流）、`sse-stream.ts`（SSE 工厂）、`api-guard.ts`（鉴权 + 限流）、`coverage-report.ts`（覆盖率统计）、`project-metrics.ts`（磁盘指标）、`batch-collector.js`
- 根级采集工具脚本：`scripts/collect-dict.cjs`（清洗子进程）、`review-store.cjs`（审阅状态机，T19）、`merge-into-dictionary.cjs`（合并入库，T20）、`history-diff.cjs`（轮次对比/回滚，T23）、`io-dictionary.cjs`（导入导出，T24）、`term-operations.cjs`（搜索批量，T25）、`coverage.cjs`（覆盖率度量，T17）、`merge-dictionaries.cjs`；`scripts/`：`dict-report.cjs`、`collect-history.cjs`
- `src/app/api/*/route.ts`：`text/event-stream` 流式接口（`createSseResponse` 统一心跳/取消）
- `src/proxy.ts`：附加 nonce CSP 与安全响应头（Next 16 起取代 `middleware`）

---

## 开发规范

> 分支策略、提交信息格式、代码审查流程、质量门禁与测试规范的唯一权威正文见 [development.md](./development.md)；编码风格与命名见 [coding-style.md](./coding-style.md)。本节仅保留版本号管理要点。

### 版本号管理

- **格式**：SemVer（主版本.次版本.修订号）
- **单一版本源**：`src/userscript/version.js` 的 `VERSION`
- **升级规则**：任意修改至少升 patch；新功能升 minor；破坏性变更升 major
- **仅更新被改动文件的头注释版本号**，禁止全仓库批量刷写

### 代码质量

- ESLint：`npm run lint`（当前 0 error / 0 warning）
- Prettier：`npm run format`
- TypeScript：`tsc --noEmit`（strict 模式，当前通过）
- 单代码文件不超过 200 行，超出须按职责拆分
- 主要容器与交互控件需带语义化 `id`

---

## 构建与发布

### 命令

```bash
npm run build:userscript  # 构建用户脚本 → build/GitHub_zh-cn.user.js
npm run validate          # 产物校验（存在性 / 体积 / 元数据 / 语法）
npm run dev               # 启动 Next 采集工作台
# 原型为静态预览，直接用浏览器打开 prototype/prototype.html，无需命令
npm run build             # 构建工作台（= build:web）
npm run lint              # 代码检查
npm test                  # lint → lint:length → build → test:unit
```

完整命令表见 [development.md §2](./development.md)（权威来源为 `package.json` 的 `scripts`）。

### 发布流程

唯一权威正文见 [development.md §8](./development.md)。发布为**全自动**：

1. 更新单一版本源 `src/userscript/version.js` 的 `VERSION`，按发版清单同步全部展示位并重建产物；
2. `npm test` 全绿；
3. 推送 `main` 后 CI 全量检查，三个检查作业（build / integration / security）全绿即自动创建 `v<版本号>` tag 与 GitHub Release（幂等护栏防重复发布，详见 development.md §6.2）。

---

## 开发现状

> 版本权威源 `src/userscript/version.js`；迭代记录见本文档「迭代记录」节，变更历史见 [CHANGELOG.md](../CHANGELOG.md)（唯一归处），活动任务见 [tasks.md](./tasks.md)（唯一清单）。

### 当前版本与双链路

- 当前版本 **v1.17.2**（2026-12-12）。
- 双链路：① 用户脚本引擎（核心交付物 `build/GitHub_zh-cn.user.js`，Tampermonkey / Greasemonkey）；② 词典采集工作台（Next.js 16 App Router，五页 `/`、`/overview`、`/coverage`、`/dictionary`、`/dictionary/manage`）。两链路仅共享词典数据。

### 量化指标

量化指标随发版由对应命令实算，**禁止手填**（最近实算：2026-12-12 代码审查治理；每次发版重新实算，或以 `/overview` 页服务端实时统计为准）：

| 指标 | 数值 | 采集方式 |
|------|------|---------|
| `src/` 源码文件数 | 185 | 递归统计 `.js/.cjs/.mjs/.ts/.tsx/.css` |
| `src/` 源码总行数 | 14441 | 同上，按非空行计数 |
| 用户脚本源码规模 | 75 文件 / 6128 行 | `src/userscript/**/*.js`（非空行，含注释） |
| 用户脚本纳入模块数 | 91 | `node scripts/build/build.cjs` 输出 |
| 用户脚本孤立模块数 | 2（`utils/logger.js`、`utils/tools/dictionaryStats.js`，均为工作台侧活代码） | 同上 |
| 构建期循环引用 | 0 | 同上 |
| 用户脚本产物大小 | 239.75 KB（build.cjs 输出） | `build/GitHub_zh-cn.user.js` |
| 翻译词典词条数 | 628 | `mergeAllDictionaries()` 合并计数（`npm run lint:dict`） |
| 词典分册数 | 8（nav / repo / pr / issue / miscOrganization / miscMarketing / miscActions / explore） | `src/dictionaries/registry.js` |
| 词典跨分册重复键 | 0 | `npm run lint:dict` |
| 翻译抽样回归 | 18 条通过 | `npm run lint:i18n` |
| 版本槽位一致 | 7 槽位（package.json / lock×2 / version.js / CHANGELOG / README / 产物 @version） | `node scripts/check-version-consistency.cjs` |
| 原型资源数 | 3 个自包含 HTML（prototype / wireframes / app） | `prototype/` |
| 工作台页面路由 | 5（/ ·/overview ·/coverage ·/dictionary ·/dictionary/manage） | `src/components/navItems.ts` |
| 代码检查 | 0 error / 0 warning | `npm run lint` |
| 类型检查 | 通过（strict 模式，0 错误） | `npm run typecheck` |
| 产物校验 | 通过（build.cjs 生成成功，vm 编译校验通过） | `npm run build:userscript` |
| 单元测试 | 221 用例全部通过（221 通过 / 0 跳过，含 a11y 自动化） | `node --test` |
| 超长代码文件（>200 行） | 0（含 CSS，行数门禁覆盖 js/cjs/mjs/ts/tsx/css） | `npm run lint:length` |
| Next 构建 | 通过（同上一次全流水线绿灯） | `npm run build:web` |

> 工作台「项目概览」页（`/overview`）已把多数指标改为服务端实时统计，不再依赖本文档的手工数字。

> ✅ 上述「类型检查」「单元测试」「Next 构建」指标已全部转绿（以 v1.17.1 实跑为准）；早期版本记录的 4 个 TS 错误与 lint error 已在后续迭代中修复，量化数字以 `/overview` 页服务端实时统计与门禁实跑结果为准。

### 已完成能力

- **用户脚本引擎**：静态/动态翻译、Trie 部分匹配、LRU 缓存/虚拟 DOM/批处理、配置面板 + 性能监控、浮动入口 + 菜单命令、自动更新、输入净化。
- **采集工作台**：探针一键复制、文本粘贴/批量 URL 采集（Headless）、词条预览表、实时处理中心（进度/终端日志）、智能清洗/导出 JSON、五页互通与响应式顶部导航、项目概览（实时指标）、**覆盖率/缺口看板（/coverage，T22）**、词典助手与管理台（/dictionary、/dictionary/manage）。（设计系统展示保留于原型 `prototype/app.html` 的 /design 页，应用路由已裁撤。）
- **工程化**：依赖图构建 + 循环/孤立检测、产物校验（`npm run validate`）、ESLint（Flat）/Prettier/Husky/lint-staged、CI/CD（lint→build/integration/security→release/deploy-pages/notify）、GitHub Pages 部署、TS 严格模式、`middleware`→`proxy` 迁移、语义化 `id`、单文件 ≤200 行、Node 内置 test runner（186 用例）、a11y 自动化检查。

### 活动任务

> 全部活动任务、优先级与验收要点以 [docs/tasks.md](./tasks.md) 为**唯一清单**，本节不再维护任务条目。当前无开放任务（T1–T39 与 W5 均已交付：W5 经维护者决议采纳「自托管服务」路径，交付文档 [collect-service.md](./collect-service.md)，归档见 tasks-done.md）。

### 迭代里程碑（节选，详见 CHANGELOG）

- **v1.9.26** 工作台外壳修复 + 概览/设计页 + `proxy` 迁移 + 采集逻辑去重 + TS 严格模式。
- **v1.9.35–1.9.42** SSRF（T1）/ CSP（T2）/ a11y（T8）/ 依赖审计（T7）/ 行数门禁（T6）等安全加固与质量门禁。
- **v1.10.0** 采集成功率 P1（T12–T14：提取精准化 / SPA 适配 / 单页鲁棒性）。
- **v1.11.1–1.11.16** 采集安全（C1–C3/W1–W6/S1–S2/T27–T34）+ 词典管理数据层（T17 度量、T19 审阅、T20 合并、T23 历史、T24 导入导出、T25 搜索批量）+ 覆盖率看板（T22）。
- **v1.12.0** 文档收口（合并 `docs/TASKS.md` 入 `docs/PROGRESS.md` §5，删除 TASKS.md）。

---

## 迭代记录

> 以下为按版本的内部迭代记录（缺陷修复 / 架构改进 / 文档完善），对应变更的细化与验收以 [CHANGELOG.md](../CHANGELOG.md) 为准。原 `docs/PROGRESS.md` 的 §4 已并入本节。

### 4.1 v1.9.26 · 缺陷修复

| 编号 | 问题 | 影响 | 处置 |
|------|------|------|------|
| C1 | 工作台外壳外层容器误用 `.workspace`（`flex-direction: column`） | 侧栏与主区**上下堆叠**，侧栏导航布局完全错位 | 新增 `.app-shell` 横向外壳，`Shell.tsx` 改用它 |
| C2 | `.badge` / `.badge.untranslated` / `.badge.translated` **从未定义样式** | 词条状态一直以裸英文文本展示 | 在 `terms.css` 补齐样式，并把文案本地化为「待翻译 / 已翻译」 |
| C3 | 构建期循环引用 `dictionaryManager → partialTranslator → dictionaryManager` | 拼接顺序依赖启发式，构建输出持续告警 | `partialTranslator` 改为接收调用方注入的查询上下文 |
| C4 | `next.config.mjs` 保留 Next 16 已不支持的 `eslint` 键 | 每次构建输出 2 条无效配置告警 | 移除该键；`typescript.ignoreBuildErrors` 保留 |
| C5 | `src/middleware.ts` 使用 Next 16 已弃用的 `middleware` 约定 | 构建输出迁移提示 | 迁移为 `src/proxy.ts`（具名导出 `proxy`），路由表显示 `ƒ Proxy` |
| C6 | 原型服务器把采集临时文件写入仓库根目录 | 污染工作区，与 Next 侧行为不一致 | 统一走 `dictionary-processor.js` 的系统临时目录 |
| C7 | `src/lib/collector-core.js` 达 206 行 | 违反「单代码文件 ≤ 200 行」约定 | 拆出 `dictionary-processor.js`（子进程桥接） |

### 4.2 v1.9.26 · 架构与性能改进

- **客户端边界收敛**：`src/app/page.tsx` 原为整页 `'use client'`，现改为服务端页面 + `CollectorConsole` 客户端岛；侧栏、顶栏、步骤条等静态结构不再进入客户端包。
- **导航真实化**：侧栏三个入口由 `aria-disabled` 占位改为 `next/link` 真实路由（`prefetch` + `aria-current`）。
- **新增页面**：`/overview`（服务端读取磁盘指标）、`/design`（设计令牌与组件展示），均静态预渲染。
- **采集逻辑去重（P1-5）**：删除 `src/server/collector.js`，Next 路由与原型服务器共用 `collector-core.js`（抓取编排）+ `dictionary-processor.js`（子进程桥接）；SSE 适配各自保留。
- **可选依赖处理**：`puppeteer` 改为运行时解析（`createRequire` + 变量说明符），并加入 `serverExternalPackages`；未安装时返回明确提示而非崩溃。
- **类型安全**：`tsconfig.json` 开启 `strict: true`，零错误（与「避免 any」约定对齐）。
- **移除未引用的 i18n 框架（P1-2，决策 B）**：删除 `src/i18n.js` + `src/i18n/`（9 个文件 / 641 行），移除依据：1. 精确检索（import 说明符）确认**零外部引用**，构建时持续报告 9 个孤立模块；2. 产品为单语言（中文）工具，其自身 UI 固定中文，无语言切换需求；3. `translations.js` 的 `github.*` 键与词典职责重叠，双翻译源易产生分叉（词典 459 条 vs 硬编码 8 条）；4. `loader.js` 提供远程拉取翻译 JSON 的能力，与「本地优先 · 离线可用」定位相悖。内容仍完整保留在 git 历史中，如需恢复可整体还原。

### 4.3 v1.9.26 · 文档完善

- 重写 `docs/PROGRESS.md`：指标实算、任务状态、架构图与变更记录同步至 v1.9.26。
- `docs/architecture.md` 同步工作台架构与目录结构。
- `CHANGELOG.md` 新增 1.9.26 小节。
- 版本同步范围：`src/userscript/version.js`、`package.json`、`README.md` 徽章、`CHANGELOG.md`、以及**本次实际改动文件**的头注释版本号。

### 4.4 v1.9.27 · 移动端可用性

| 编号 | 问题 | 影响 | 处置 |
|------|------|------|------|
| D1 | `@media (max-width: 1024px)` 直接 `display: none` 隐藏侧栏 | 窄屏下**三个页面无法互相跳转**（新增概览/设计页后影响放大） | 新增 `MobileNav.tsx` 横向导航条替代侧栏；导航定义抽为 `navItems.ts` 单一来源 |
| D2 | ≤640px 顶栏固定 `height: 5rem` 且横向排列 | 标题与状态徽标在窄屏被挤压、内容区内边距过大 | 顶栏改为纵向堆叠（`height: auto`），内容区内边距收到 `1rem` |

### 4.5 v1.9.28 · 体验修复与契约完善

| 编号 | 问题 | 影响 | 处置 |
|------|------|------|------|
| E1 | 配置面板「性能监控」区的 `刷新`/`导出` 按钮仅创建 DOM，从未绑定 `click` 事件 | 两个按钮完全是死的，用户点击无反应（P2-4） | `performanceMonitor.js` 内绑定 `updatePerformanceStats` / `exportPerformanceStats`；导出无数据时按钮短暂显示「暂无数据」 |
| E2 | 采集错误仅以文本消息返回，前端难以按类型分流处理（P2-7） | 所有失败在 UI 里都是无差别红字，无法区分依赖缺失 / 抓取失败 / 子进程失败 | 新增 `collect-codes.js`（纯数据、客户端可安全导入）定义 `CollectErrorCode`；服务端 `error` 事件填充 `code`，`Dashboard` 渲染 `E<code>` 徽标 |
| E3 | 空文本 / 空 URL 会进入子进程并以晦涩方式失败 | 错误提示不可读 | `processRawData` / `collectFromUrls` 入口直接返回 `INPUT_INVALID` |

### 4.6 v1.9.33–1.9.42 · 任务清单与安全加固

| 版本 | 变更 |
|------|------|
| 1.9.33 | 新增 `docs/IMPROVEMENT-TASKS.md` 改进建议任务文档（代码审查 + 实地核查） |
| 1.9.34 | 新增 `docs/TASKS.md` 作为**唯一任务清单**，合并 PROGRESS 遗留任务与改进建议文档；PROGRESS §5 改为指向 TASKS 的指针 |
| 1.9.35 | **T1 SSRF 加固**：新增 `src/lib/url-guard.js` 纯函数（协议白名单 + 私网 / 回环 / 链路本地 / 云元数据拦截）与 `CollectErrorCode.INVALID_URL`，`collector-core.js` 抓取前逐项校验；**T3** 清理文档漂移（双锁陈述、版本行、变更记录） |
| 1.9.36 | **T2 CSP**：`src/proxy.ts` 注入基于 nonce 的 Content-Security-Policy；**T4** OG/Twitter 元信息：`src/app/layout.tsx` 补全 `metadataBase` / `openGraph` / `twitter` |
| 1.9.37 | **T5 API 集成测试**：新增 `src/lib/request-body.js` 纯函数及 `tests/request-body.test.mjs`、`tests/collector-core.test.mjs`；SSRF 校验前移至浏览器启动前（全部非法则不启动浏览器） |
| 1.9.38 | **T6 行数门禁**：新增 `scripts/check-file-length.cjs`（>200 行即失败）并纳入 `npm test` 与 CI；**T7 依赖审计**：CI 改为 `npm audit --audit-level=high`（高危阻塞、低危放行） |
| 1.9.39 | **T9 命名澄清**：README 新增「命名与兼容性说明」，说明旧名 `GitHub_i18n` 因 `@updateURL` 依赖刻意保留（该保留策略已于 v1.9.43 被脚本更名推翻，新文件名为 `GitHub_zh-cn.user.js`） |
| 1.9.40 | **T8 a11y**：axe-core + jsdom 检查三页静态产物（serious / critical 阻断）+ 语义修复；**T10 采集趋势**：`scripts/collect-history.cjs` 记录统计、`/overview` 展示趋势；拆分 `collect-dict.cjs`（211 行）至 `scripts/dict-report.cjs`；行数门禁扩展至根脚本 |
| 1.9.41 | **文档整理**：清理 `docs/TASKS.md`（第 1 节空节合并、第 2 节归档改紧凑索引表）；同步 `docs/` 与 `openspec/` 全部文档版本行至 v1.9.41；PROGRESS 指标实算刷新（产物字节 / 用例数） |
| 1.9.42 | **T11 CI 门禁补齐**：CI `lint` 作业新增类型检查（`typecheck`）、`build` 作业新增单元测试（`test:unit`，20 用例） |

### 4.7 v1.9.43–1.9.47 · 文档刷新与采集流程改进

| 版本 | 变更 |
|------|------|
| 1.9.43 | 文档指标刷新（`src/` 行数 9230 → 9342、产物 198,899 → 198,838 字节）；同步版本展示位至 v1.9.43 |
| 1.9.44 | 原型简化：仅保留高保真原型并改名为 `index.html`；版本同步 |
| 1.9.45 | 高保真原型重定向为「GitHub 页面字符串采集工具」 |
| 1.9.46 | 原型单一化（删除 `mobile.html`，`desktop.html` → `index.html`）；用户脚本文件名 `GitHub_i18n.user.js` → `GitHub_zh-cn.user.js` |
| 1.9.47 | 采集流程改进：提取去噪（跳过 `script`/`style`/隐藏元素）、匹配归一化（`normalizeText`）、修复并发竞态（独立临时文件）、区分告警/错误、`request-body` 增加 `MAX_URLS=50`、`@babel/core` 移入 `dependencies` |

### 4.8 v1.10.0 · 采集成功率/覆盖率（P1 首批：T12–T14）

| 编号 | 能力 | 处置 |
|------|------|------|
| T12 | 提取精准化：作用域从整页 `body` 收窄为 GitHub SPA 根（`#react-app` / `.application-main` 回退 `body`），跳过 `markdown-body`/`highlight`/`blob-code`/`CodeMirror`/评论等「内容型容器」，进一步降噪、提升信噪比 | `src/lib/extract-page-text.js` 新增 `resolveScopeRoot()` 与内容噪声判定 |
| T13 | SPA/动态内容适配：导航优先 `networkidle2`，超时降级为 `domcontentloaded` + 固定等待；等待 hydration（`#react-app`）后再提取；滚动触发懒加载（`autoScroll`） | 抽离 `src/lib/page-navigation.js`（gotoWithFallback / waitForHydration / autoScroll） |
| T14 | 单次采集鲁棒性：逐 URL 错误隔离（单页失败不中断整批、记日志续跑）；导航超时/反爬(429)/网络错误指数退避重试（最多 3 次） | `page-navigation.js` 的 `navigateWithRetry`（RetryableError + computeBackoffDelay） |

> 抽出 `src/lib/page-navigation.js`（Node 侧、无浏览器依赖、可单测）承载全部导航交互辅助，采集核心 `collector-core.js` 仅保留编排；新增 `tests/page-navigation.test.mjs`（4 用例）覆盖退避与可重试判定。

### 4.9 v1.11.16 · 覆盖率看板（T22）

- 新增 `/coverage` 路由与服务端取数模块 `src/lib/coverage-report.ts`：实时扫描磁盘词典，计算整体翻译覆盖率、按文件（common/codespaces/explore）细分进度条、Top-N 采集缺口（读 `docs/untranslated-terms.txt`）、跨模块同键多值冲突与近似键聚类；服务端渲染（`force-dynamic`），不依赖浏览器，规避 W5 架构约束。
- 复用 `Shell` 外壳与 `progress`/`showcase` 设计令牌，新增覆盖率页样式（当时位于 `public/css/coverage.css`，后随样式模块化迁至 `src/app/styles/coverage.css`）；`navItems.ts` 导航新增「覆盖率」项。
- 版本同步至 1.11.16：`src/userscript/version.js`、`package.json`、`README.md`、`CHANGELOG.md` 与本次改动文件头注释。

---

## 4.10 v1.12.1 · 文档收口与 UI 对齐原型

- **Docs（合并 OpenSpec 索引入 docs）**：`openspec/` 规范索引与配置并入 `docs/README.md`（唯一文档入口），删除 `openspec/`，消除第二份文档副本与维护脱节；修正活跃交叉引用（`docs/project.md`、`docs/architecture.md`、根 `README.md`、`docs/development.md`、`docs/coding-style.md` 移除 `openspec/`、`config.yaml` 等引用）。
- **Refactor（应用 UI 对齐原型 / 首页重构）**：`CollectorConsole` 以原型四区块（h2+meta）包裹各模块；`DataCenter` 补原型描述；`Shell` 新增页脚（原型 `proto-footer`）；`grid-2` 列宽对齐原型 `1fr 1fr`；新增 `.section`/`.footer` 样式。

## 4.11 v1.12.2 · 采集页整页复刻原型

- 采集工具首页（`/`）脱离标准 `Shell`，改用原型外壳：`proto-topbar`（品牌「GitHub 中文 · 采集工具」+ 设置齿轮）、hero（eyebrow / 标题 / 导语）、页脚「高保真原型 · 仅供设计走查」；隐藏深侧栏，导航经页脚链接与移动端导航保留。
- 新增 `public/css/prototype.css`（该目录后随样式模块化移除，组件级覆盖现由 `src/app/styles/` 相关模块承载）：在 `.proto-page` 作用域内对齐原型 `ct-*` 组件值（步骤徽标绿底 26px、卡片内边距 16px / 标题 16px·600、栅格 16px、tab 下划线式、输入框 / 代码块 / 词条表 / 进度卡 / 终端尺寸与圆角对齐）；覆盖仅作用于采集页，不影响 `/overview` `/coverage` `/design`。

## 4.12 v1.12.3 · 采集页恢复标准应用框架

- 撤销「整页复刻原型」模式：采集页 `page.tsx` 改回标准 `Shell`（侧栏 + 真实顶栏 + 真实页脚），恢复应用身份并保留全部交互功能（探针复制 / 文本·批量 URL 采集 / 实时日志 / JSON 导出）。
- `Shell` 移除 `prototype`/`brand` 模式分支，新增 `contentClass` 仅用于采集页承接 `prototype.css` 的组件级视觉对齐（`.proto-page` 作用域），不影响其余三页。
- `prototype.css` 删除失效的 proto 顶栏 / 齿轮样式，保留 hero 与 `.proto-page` 组件覆盖；hero eyebrow 由「PROTOTYPE · COLLECTOR」改「采集工具 · COLLECTOR」。

## 4.13 v1.12.4 · 清理冗余依赖与重复代码（+ 产物重建）

- 移除未使用的 devDependencies：`serve`、`@babel/preset-env`（含传递依赖共 147 个包）；`dev:prototype` 实际由 `server.js`（express）驱动，无 babel 配置引用 preset-env。
- 去重：`DictionaryProcessor.mergeDictionaries()` 改为复用 `dictionaries/index.js` 的 `mergeAllDictionaries()`，删除重复遍历逻辑。
- **分析发现并修复产物脱节**：`build/GitHub_zh-cn.user.js` 自 v1.11.16 起从未重建，UserScript `@version` 与内联 `version.js` 仍停留 1.11.16，导致 `tests/smoke.test.cjs`「产物含当前版本号」断言失败；本次已 `node build.cjs` 重建，产物现含 `@version 1.12.4`、纳入 92 模块、193.98 KB，全量单测 62 用例（61 通过 / 1 跳过 / 0 失败）。

---

## 4.14 v1.12.6 · T21 翻译建议 + 词典助手页

- **Feat（T21 翻译建议）**：新增翻译建议引擎 `src/lib/translation-suggest.js`（纯函数、无网络）——基于现有词典（翻译记忆）给出建议译文，覆盖精确命中 / 大小写命中 / 多词组合，并跳过「待翻译」占位；新增可选 LLM 增强 `src/lib/llm-suggest.js`（配置 `GHZH_LLM_KEY` 时调用 OpenAI 兼容接口，无密钥或失败均降级跳过）。
- **Feat（词典助手页 + 持久化）**：新增 `GET /api/dictionary/suggest` 接口与「词典助手」页（`/dictionary`，`DictionaryHelper` 客户端岛），支持输入词条获取建议、采纳后存 `localStorage` 待入库并导出 JSON；导航新增「词典助手」项；新页面纳入 a11y 走查。
- 单元测试 `tests/translation-suggest.test.mjs` 覆盖引擎（10 用例）；全量单测 73 用例（72 通过 / 1 跳过 / 0 失败）。

## 4.15 v1.17.1 · 审查治理（代码审查 / 文档校准 / 设计改进）

前后端并行审查 + 低风险改进的一轮治理，详见 [CHANGELOG.md](../CHANGELOG.md) v1.17.1 与 `docs/tasks-done.md`。

- **审查发现**：后端 11 项、前端 14 项（按严重 / 中等 / 建议分级），覆盖采集内核安全边界、翻译引擎健壮性、可访问性对比度、响应式与语义地标等。
- **已修复的高价值项**：`page-navigation.js` autoScroll 序列化闭包导致整批采集 0 文本的严重 bug、词库管理页窄屏译文不可见、预览表空状态误导、品牌绿对比度低于 WCAG AA 等。
- **文档校准**：全量文档头版本行对齐 v1.17.1；量化指标实算刷新（184 文件 / 14370 行 / 608 词条 / 216 用例 / 238.72 KB 产物 / 91 模块）；清除 README 重复段落与 wiki 过时数字；补全浮动按钮拖拽与页脚导航描述。
- **保留为后续建议**：api-guard 分布式限流 / 受信任 IP 分桶、SSRF DNS rebinding 防护、原型 ARIA tabs 键盘导航、userscript 生命周期拆分（均需架构决策或较大改动面）。

## 版本与文档同步清单

发版同步的唯一权威清单见 [development.md §8](./development.md)（含单一版本源、`package.json` / `package-lock.json`、文档与原型展示位、CHANGELOG、按文件惰性更新的头注释与产物重建）。

## 路线图（Roadmap）

> 当前采集链路（v1.17.1）已具备「粘贴/批量 URL → Headless 抓取 → 词典匹配 → 报告/趋势」主干能力，其中 **T12 提取精准化、T13 SPA/动态适配、T14 单页鲁棒性、T15 并发限流已落地**（详见本文「迭代记录」）；**T26（`extractPageText` 经 `page.evaluate` 序列化丢失辅助、整批提取 0 文本回归）已在 v1.10.2 修复**，同源的 `autoScroll` 序列化闭包问题已在 v1.17.1 修复并补回归测试；**覆盖率度量（T17）+ 覆盖率/缺口看板（T22）已交付**；T19–T25 数据层（审阅/合并/历史/导入导出/搜索批量）已就绪，T21 的 UI 接入与 localStorage 持久化已由 v1.12.6「词典助手」页交付；剩 T18 采集源扩展，以及本轮审查中需架构决策的限流 / SSRF 加固项。
>
> **活动任务以 [docs/tasks.md](./tasks.md) 为唯一清单（含 P1–P3 优先级与 S/M/L 工作量标签、验收要点）；变更记录以 [CHANGELOG.md](../CHANGELOG.md) 为唯一归处。**

### 9.1 采集成功率与覆盖率提升（T12–T18）
围绕「提取更准、适配更稳、度量更清」三条主线：提取精准化（限定 UI 容器）、SPA 动态内容适配、单页错误隔离与退避重试、并发限流、匹配策略增强、覆盖率度量、采集源扩展。

### 9.2 采集后词典管理增强（T19–T25）
围绕「审阅 → 入库 → 度量 → 回溯」闭环：词条级审阅、一键合并入库、翻译建议、覆盖率/缺口看板、历史轮次对比、导入导出增强、搜索与批量操作。

---

## 项目信息

| 属性 | 值 |
|------|------|
| **项目名称** | GitHub Chinese 简体中文 |
| **仓库** | https://github.com/sutchan/GitHub_Chinese |
| **当前版本** | 1.17.2 |
| **核心语言** | JavaScript (ES6+) / TypeScript |
| **目标平台** | 浏览器用户脚本 + Next.js 采集工作台 |
| **默认署名** | Sut |
| **许可证** | GPL-2.0 |

---

## 规范文档索引

完整文档地图、单一权威来源（SSOT）分工与统一术语表见 [README.md](./README.md)；核心规范：[architecture.md](./architecture.md)（架构）、[development.md](./development.md)（流程）、[coding-style.md](./coding-style.md)（编码）、[prototype.md](./prototype.md)（原型）、[tasks.md](./tasks.md)（任务）。
