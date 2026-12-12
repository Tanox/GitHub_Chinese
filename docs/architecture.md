# GitHub Chinese 简体中文架构文档

> 版本：**v1.17.2** ｜ 版本权威源：`src/userscript/version.js`

## 1. 系统整体架构概述

### 1.1 项目简介
GitHub Chinese 简体中文是一个浏览器用户脚本，旨在为 GitHub 提供全面的中文本地化支持。该项目采用模块化设计，使用现代 JavaScript 技术栈，提供高性能、可扩展的 GitHub 界面翻译功能。

项目由两条**相互独立、仅共享词典数据**的链路组成：

| 链路 | 交付物 | 构建方式 |
|------|--------|---------|
| A. 用户脚本引擎 | `build/GitHub_zh-cn.user.js` 单文件用户脚本 | `build.cjs` 从 `src/userscript/main/index.js` 递归解析依赖图并拼接 |
| B. 词典采集工作台 | Next.js 16 应用（`src/app`） | `next build`（`npm run build:web`） |

### 1.2 架构特点
- **模块化设计**：将功能分解为独立模块，便于维护和扩展
- **事件驱动**：采用观察者模式实现模块间通信
- **高性能优化**：使用 Trie 树、LRU 缓存、虚拟 DOM 等技术提升性能
- **智能预检查**：无匹配翻译时不修改 DOM，减少不必要操作
- **构建即校验**：依赖图自动推导 + 跨模块重名冲突检测 + 孤立模块报告
- **质量保障**：ESLint / Prettier / TypeScript 类型检查 / 产物静态校验

### 1.3 用户脚本引擎架构图
```
┌─────────────────────────────────────────────────────────────┐
│                  用户脚本主入口 (main/index.js)               │
└────────────────────────┬────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
┌────────▼────────┐ ┌────────▼────────┐ ┌────────▼────────┐
│   翻译核心模块    │ │   页面监控模块  │ │   配置界面     │
│ (translationCore) │ │  (pageMonitor)  │ │  (configUI)    │
└────────┬───────────┘ └────────┬───────────┘ └──────────────────┘
         │                     │
         │                     │
┌────────▼───────────┐ ┌───▼───────────┐
│   翻译词典模块      │ │   页面监控子模块│
│   (dictionaries)   │ │  (page-monitor/*)│
└─────────────────────┘ └─────────────────┘
         │
         │
┌────────▼───────────┐
│   核心工具模块      │
│   (core/*, utils/*)│
└─────────────────────┘
```

---

## 2. 核心模块说明

### 2.1 翻译核心模块 (translationCore)

#### 2.1.1 模块职责
- 协调翻译过程的核心控制模块，负责整合各子模块的初始化、翻译执行和性能监控。
- 核心特性：预检查翻译匹配，无匹配时不修改 DOM。

#### 2.1.2 子模块组成
- **dictionaryManager.js**：管理翻译词典的加载、查询和更新
- **elementSelector.js**：选择需要翻译的 DOM 元素
- **contentTranslator.js**：正文补译（`README` / 文件页 / Wiki 的 `.markdown-body`），只改文本节点，
  跳过 `pre` / `code` / 高亮片段与链接地址，单次最多 800 节点，已处理节点记入 `WeakSet`
- **elementTranslator/**：执行元素翻译的核心实现（`index.js` 门面 + `stats.js` / `critical.js` 分片）
  - 预检查翻译匹配优化
  - 无匹配时返回 false，不修改 DOM
- **partialTranslator.js**：使用 Trie 树进行部分匹配翻译
  - 查询上下文（`dictionary` / `dictionaryTrie` / `regexCache`）由 `dictionaryManager` 在调用时注入，
    本模块**不反向依赖** `dictionaryManager`，以避免循环引用
- **batchProcessor.js / cacheController.js / lifecycle.js**：分批执行、缓存治理与卸载清理
- **performanceMonitor.js**：监控翻译性能数据
- **index.js**：组合根门面，只保留生命周期、翻译执行、缓存治理与性能快照；
  页面模式探测（`core/pageModeDetector.js`）与词典恢复钩子（`core/errorHandler`）都下沉到 core，
  本模块不再被下层反向依赖

#### 2.1.3 核心功能
```javascript
// 主要接口：
- init()              // 初始化翻译核心
- translate()         // 执行翻译
- processElementsInBatches() // 批量处理元素
- translateCriticalElementsOnly() // 仅翻译关键元素
- cleanCache()       // 清理缓存
- clearCache()       // 清除所有缓存
- getPerformanceStats() // 获取性能快照（作为装配根注入 UI 性能面板的数据源）
```

### 2.2 页面监控模块 (page-monitor)

#### 2.2.1 模块职责
- 监控页面变化，包括 URL 路径变化和 DOM 变化，触发翻译更新。

#### 2.2.2 子模块组成
- **domObserver/**：观察 DOM 变化并触发翻译（`index.js` + `config.js` 观察器配置 / `trigger.js` 阈值判定 / `setup.js` 订阅）
- **pathListener.js**：监听 URL 路径变化
- **translationTrigger.js**：管理翻译触发和节流；翻译动作由装配根注入（`pageMonitor.setTranslateActions`），不直连翻译核心门面
- **pageAnalyzer.js**：分析页面类型和关键区域
- **state.js**：页面监控运行状态（节点检查缓存、事件监听登记）；页面卸载标记统一读 `core/pageLifecycle`
- **index.js**：页面监控主入口

#### 2.2.3 核心功能
```javascript
// 主要接口：
- init()              // 初始化页面监控
- stop()              // 停止监控
- translateWithThrottle() // 带节流的翻译触发
- setTranslateActions()   // 注入翻译动作（由 main/lifecycle 装配）
- restart()           // 重启监控
```

### 2.3 翻译词典模块 (dictionaries)

#### 2.3.1 模块职责
- 提供翻译词典的组织、管理和合并。

#### 2.3.2 词典组成
- **registry.js**：分册清单唯一来源（分组 / 顺序 / 合并入口），合并、覆盖率看板、门禁脚本共用
- **index.js**：对外入口（`translationModule` 分组视图 + `mergeAllDictionaries()` 扁平合并）
- **common.js**：通用分册门面，按 registry 的 `common` 组展开
- **common/**：通用分册（`nav` / `repo` / `pr` / `issue` / `miscOrganization` / `miscMarketing` / `miscActions`）
- **explore.js**：GitHub Explore 页面专有词典

> 归属规则与新增分册流程见 [`coding-style.md` §20](coding-style.md#20-词典归属规则)；`npm run lint:dict` 会拦未登记分册、跨分册重复键与非法词条。

#### 2.3.3 核心功能
```javascript
// 主要接口：
- 加载和合并词典
- 提供翻译词条查询
```

### 2.4 UI 模块 (ui)

#### 2.4.1 模块职责
- 提供配置界面和用户交互功能

#### 2.4.2 组件组成
- **configUI/**：配置界面模块（`index.js` 主入口 + `store.js` 配置持久化 + `renderer.js` 面板渲染 + `bootstrap.js` 浮动按钮与菜单命令 + `dragController.js` 浮动按钮拖拽）
  - 浮动设置按钮（右下角，可自由拖动并记忆位置，见 `dragController.js`）
  - 配置面板 (响应式设计)
  - 性能监控面板
  - 关于信息面板

#### 2.4.3 配置面板功能
```
┌─────────────────────────────────────────────────────────────┐
│  🔧 基本设置   ⚡ 性能设置   🔄 更新设置   📊 性能监控   ℹ️ 关于  │
└─────────────────────────────────────────────────────────────┘
```

### 2.5 核心工具模块 (core)

#### 2.5.1 模块职责
- 提供核心工具类和优化功能

#### 2.5.2 组件组成
- **cacheManager.js**：LRU 缓存管理器
- **errorHandler/**：统一错误处理（`index.js` 计数与调度 + `constants.js` 类型常量 + `overflow.js` 阈值与降级策略 + `recovery.js` 重试）
  - 词典恢复通过 `registerDictionaryRecovery(fn)` 钩子注入，core 层不感知词典实现
- **trie.js**：Trie 树数据结构
- **virtualDom/**：虚拟 DOM 优化（`manager.js` / `node.js` / `nodes.js` / `constants.js` / `cleanup.js` / `lifecycle.js`）
- **pageLifecycle.js**：页面卸载事件统一注册，并充当全脚本唯一「页面是否正在卸载」状态源（`markPageUnloading` / `isPageUnloading`）
- **pageModeDetector.js**：页面模式探测（translation-core 与 page-monitor 共用，故下沉到 core）

### 2.6 主入口 (main/index.js)

#### 2.6.1 模块职责
- 整合所有模块，初始化脚本，处理资源清理。

#### 2.6.2 核心功能
```javascript
// 主要接口：
- init()              // 初始化脚本
- startScript()       // 启动脚本
- cleanup()           // 资源清理
```

### 2.7 生命周期编排 (main/lifecycle.js)

`src/userscript/main/index.js` 仅作为薄入口，实际编排收敛在 `main/lifecycle.js` 的 `lifecycleManager`：

- `init()`：版本检查 → 翻译核心初始化 → **注入翻译动作与性能数据源** → 首次翻译 → 页面监控 → 配置界面初始化
- `startScript()`：根据 `document.readyState` 决定立即初始化或等待 `DOMContentLoaded`
- `cleanup()`：停止页面监控、清理翻译缓存、销毁配置界面、移除事件监听

**装配根（composition root）职责**：`lifecycleManager.init()` 是唯一同时知道全部子系统的位置，负责把
translationCore 的能力以回调形式注入下游，避免下游反向依赖核心门面：

| 下游 | 注入方法 | 注入内容 |
|------|----------|----------|
| page-monitor | `pageMonitor.setTranslateActions()` | `translate(elements)` / `translateCriticalElementsOnly()` |
| ui/configUI | `configUI.setTranslateAction()` | 菜单「立即翻译页面」的动作 |
| ui/components/perfPanel | `setPerformanceSource()` | 性能快照数据源（`getPerformanceStats`） |

同时 `main/index.js` 暴露 `window.GitHub_i18n = { translationCore, configUI }`，仅作为调试入口；
运行期依赖（菜单动作、性能数据、错误恢复）已全部改为上面的注入路径。

### 2.8 配置界面启动链 (ui/configUI)

```
lifecycleManager.init()
  ├─ configUI.setTranslateAction()             ← 注入「立即翻译页面」动作（不读 window 全局）
  └─ configUI.init()
      ├─ mergeUserConfig()                     ← 合并 localStorage 中的用户配置
      ├─ configBootstrap.registerMenuCommands() ← 注册「打开配置面板 / 立即翻译页面」
      └─ configBootstrap.createFloatingButton() ← 页面右下角浮动入口按钮
```

---

## 3. 数据流和交互流程

### 3.1 初始化流程
```
1. 脚本加载
   ↓
2. DOMContentLoaded 事件触发
   ↓
3. main/index.js 初始化
   ├─ 检查版本更新
   ├─ 初始化翻译核心 (translationCore.init())
   │  ├─ 初始化词典管理器
   │  ├─ 设置页面卸载处理器
   │  ├─ 启动缓存清理定时器
   │  └─ 预热缓存
   ├─ 执行页面翻译 (translationCore.translate())
   ├─ 初始化页面监控 (pageMonitor.init())
   │  ├─ 初始化路径监听器
   │  ├─ 初始化 DOM 观察器
   │  └─ 启动缓存清理定时器
   └─ 初始化配置界面 (configUI.init())
      ├─ 合并用户配置
      ├─ 注册菜单命令
      └─ 创建浮动按钮
   ↓
4. 脚本运行中
```

### 3.2 翻译流程
```
1. 翻译触发 (页面加载/DOM变化/URL变化)
   ↓
2. translationCore.translate()
   ├─ 检测页面模式 (pageModeDetector)
   ├─ 获取需要翻译的元素
   │  └─ elementSelector.getElementsToTranslate()
   ├─ 批量处理元素
   │  └─ processElementsInBatches()
   │     ├─ 虚拟 DOM 优化
   │     └─ 逐元素翻译
   │        └─ elementTranslator.translateElement()
   │           ├─ 预检查翻译匹配 ⭐
   │           ├─ 无匹配? 直接返回 false, 不修改 DOM ⭐
   │           ├─ 有匹配? 继续翻译
   │           ├─ 词典查询
   │           ├─ 缓存查找
   │           └─ 原地改写直接文本节点的 nodeValue
   │              （只动文本、不摘除/回插元素节点：元素节点搬迁会打断
   │               React 渲染并产生海量 MutationRecord，导致页面停在骨架屏）
   └─ 记录性能数据
   ↓
3. 翻译完成
```

### 3.3 页面监控流程
```
1. 页面监控初始化
   ├─ pathListener 监听 URL 变化
   └─ domObserver 监听 DOM 变化
   ↓
2. 变化检测到变化
   ↓
3. translationTrigger.translateWithThrottle()
   └─ 节流控制
   └─ 触发翻译
```

### 3.4 模块间交互
```
main/index.js
├── translationCore
│   ├── dictionaryManager
│   ├── elementSelector
│   ├── elementTranslator (⭐ 预检查优化)
│   ├── pageModeDetector
│   └── performanceMonitor
├── pageMonitor
│   ├── pathListener
│   ├── domObserver
│   ├── translationTrigger
│   ├── pageAnalyzer
│   └── state
├── configUI (ui/)
└── dictionaries
└── core (cache, trie, virtualDom, etc)
```

---

## 4. 技术选型说明

### 4.1 核心技术栈

#### 4.1.1 JavaScript (ES6+)
- **理由**：
  - 浏览器原生支持，无需额外编译
  - 现代语法特性提高开发效率
  - 广泛的生态系统支持

#### 4.1.2 ES Modules
- **理由**：
  - 原生模块化支持
  - 提高代码可维护性
  - 更好的代码组织方式

### 4.2 开发工具

#### 4.2.1 Node 内置测试运行器（`node --test`）
- **用途**：单元测试运行器（**无需 Jest**，与 `development.md` 一致）
- **理由**：
  - Node 原生 `node:test` 模块，零额外依赖
  - 支持子测试与 Mock（`node:test/mock`）；覆盖率可经 c8 外接（当前未配置覆盖率门禁）
  - 与项目 ESM 构建天然兼容
  - 命令：`npm run test:unit`（= `node --test`）

#### 4.2.2 ESLint
- **用途**：代码规范检查
- **理由**：
  - 自定义规则配置
  - 自动修复功能
  - 插件生态丰富
  - 与 Prettier 集成

#### 4.2.3 Prettier
- **用途**：代码格式化
- **理由**：
  - 自动化格式化
  - 配置简单
  - 与编辑器集成
  - 统一代码风格

### 4.3 性能优化技术

#### 4.3.1 Trie 树
- **用途**：高效的字符串匹配
- **应用**：partialTranslator.js 中用于部分匹配翻译

#### 4.3.2 LRU 缓存策略
- **用途**：减少重复翻译计算
- **应用**：core/cacheManager.js 中缓存翻译结果

#### 4.3.3 虚拟 DOM 优化
- **用途**：减少真实 DOM 操作
- **应用**：core/virtualDom.js 中优化元素处理

#### 4.3.4 智能节流机制
- **用途**：避免过度翻译
- **应用**：page-monitor/translationTrigger.js 中控制翻译触发频率

#### 4.3.5 批量处理
- **用途**：优化大数据量场景
- **应用**：processElementsInBatches() 中实现

#### 4.3.6 预检查翻译匹配 ⭐
- **用途**：避免对无匹配内容进行不必要的 DOM 操作
- **应用**：elementTranslator.translateElement() 中实现
- **工作原理**：
  - 遍历**直接文本子节点**时，先查询词典匹配（元素节点不参与，交给选择器独立命中）
  - 命中后原地改写 `node.value`，保留前后空白
  - 如无匹配，直接返回 false，不修改 DOM

---

## 5. 目录结构

```
GitHub_Chinese/
├── src/                              # 源码根目录
│   ├── userscript/                   # 用户脚本引擎
│   │   ├── main/                     # index.js 薄入口 + lifecycle.js 生命周期编排
│   │   ├── core/                     # cacheManager / errorHandler(+/*) / trie / virtualDom(+/*) / pageLifecycle
│   │   ├── translation-core/         # 翻译核心引擎
│   │   │   ├── dictionaryManager.js  # 词典加载、哈希索引、Trie 与缓存查询
│   │   │   ├── elementTranslator/    # 门面 index.js + stats / critical 分片（单元素翻译）
│   │   │   ├── contentTranslator.js  # README / 文件正文的术语级补译（只改文本节点）
│   │   │   ├── partialTranslator.js  # Trie 部分匹配
│   │   │   ├── selectorUtils/        # patterns / matchers
│   │   │   ├── batchProcessor.js / cacheController.js / translator.js / lifecycle.js
│   │   │   └── index.js              # translationCore 对象
│   │   ├── page-monitor/             # domObserver(+/*) / pageAnalyzer / pathListener / translationTrigger
│   │   ├── ui/                       # configUI(+store,renderer,bootstrap) / components / styles/configUI
│   │   ├── config/                   # 全局配置与配置分片
│   │   ├── version.js                # 单一版本源
│   │   └── versionUtils.js / versionChecker/ / updateNotification/
│   ├── dictionaries/                 # registry(分册清单) / common(+common/ 7 分册) / explore
│   ├── app/                          # Next.js App Router：/ ·/overview ·/coverage ·/dictionary ·/dictionary/manage + api/* + styles/
│   ├── components/                   # Shell / TopNav（服务端）、navItems（导航源）、CollectorConsole（客户端岛）、叶组件
│   ├── hooks/useCollector.ts         # 采集状态管理
│   ├── lib/                          # collector-core.js / dictionary-processor.js / collector-logic.ts / project-metrics.ts 等
│   ├── utils/                        # functionUtils / securityUtils / string 分片（JSON / regex / security）；tools/ 仅工作台侧 dictionaryStats + stringExtractor
│   ├── types/                        # puppeteer-core.d.ts 等最小类型声明
│   └── proxy.ts                      # 安全响应头（Next 16 起取代 middleware）
├── prototype/                        # 设计系统与高保真原型（单文件自包含 HTML，与应用代码分离）
├── scripts/build/                    # build.cjs 构建入口 / moduleGraph.cjs / transform.cjs
├── scripts/                          # check-file-length / check-version-consistency / extract-release-notes / collect-dict 等工具链
├── tests/                            # 单测（node --test）、integration/、helpers/
├── docs/                             # 正式规范文档（权威正文）
├── build/GitHub_zh-cn.user.js        # 用户脚本构建产物（纳入版本控制）
├── server/collect-service/           # 独立采集服务（W5 解耦，可自托管部署的 Node 服务）
├── next.config.mjs / tailwind.config.ts / postcss.config.mjs
├── eslint.config.js / tsconfig.json
└── package.json / CHANGELOG.md / README.md
```

---

## 6. 开发规范

### 6.1 编码规范
- 使用 ES6+ 语法
- 函数级注释说明功能、参数和返回值
- 遵循 ESLint 规则
- Prettier 代码格式化

### 6.2 测试规范
- 单元测试覆盖核心功能
- 测试文件与源码文件对应
- 使用 Node 内置 `node --test`（无需 Jest，命令 `npm run test:unit`）

### 6.3 Git 提交规范
- 提交前由 Husky 钩子运行 lint-staged（对暂存文件 `eslint --fix` + `prettier --write`）
- 使用语义化版本管理；提交信息格式见 [development.md §4](./development.md)

---

## 7. 采集工作台架构（Next.js）

采集工作台是与用户脚本解耦的独立 Next.js 16 应用，复用同一份词典数据。

```
浏览器（src/app/page.tsx 服务端页面 + CollectorConsole 客户端岛）
  └─ useCollector（src/hooks/useCollector.ts）
      ├─ POST /api/collect        → processRawData(data)
      └─ POST /api/batch-collect  → collectFromUrls(urls)
            └─ src/lib/collector-logic.ts（类型门面）
                └─ src/lib/collector-core.js（抓取与编排，链路唯一实现）
                    ├─ puppeteer-core（可选依赖）+ 系统浏览器抓取页面文本
                    └─ src/lib/dictionary-processor.js
                          └─ spawn(scripts/collect-dict.cjs) ← 与用户脚本共享同一份词典
                                └─ SSE(text/event-stream) 实时回传日志 / 进度 / 完成
```

页面结构（服务端渲染外壳 + 最小客户端岛）：

| 路由 | 类型 | 说明 |
|------|------|------|
| `/` | 静态 | 采集控制台；仅 `CollectorConsole` 及其叶组件为客户端组件 |
| `/overview` | 静态 | 项目概览；由 `src/lib/project-metrics.ts` 在模块加载时一次性统计磁盘指标 |
| `/coverage` | 静态(force-dynamic) | 覆盖率看板（T22）；服务端实时统计 |
| `/dictionary` | 静态 | 词典助手（翻译建议 + 采纳导出） |
| `/dictionary/manage` | 静态 | 词库管理台（审阅 / 合并 / 历史 / 导入导出） |

> 设计令牌与组件展示由 `prototype/wireframes.html` 与 `prototype/app.html` 承载，应用路由不设 `/design` 页。

顶部导航（无额外客户端 JS）：

```
全局顶栏 TopNav（src/components/TopNav.tsx，服务端组件），按视口宽度自适应：
  > 1024px : 横向导航条完整展开
  ≤ 1024px : 折叠为横向可滚动标签条
导航数据  : navItems.ts 单一来源（5 项：采集控制台 / overview / coverage / dictionary / 词库管理）
```

`TopNav` 为**服务端组件**，窄屏布局由 CSS 媒体查询切换可见性，
不引入汉堡菜单状态机，因此窄屏不增加客户端包体积。

要点：

- 两条 API 路由均声明 `runtime = 'nodejs'`（需要 `child_process` 与文件系统）
- 采集原始文本写入统一临时目录 `.tmp/`（自动创建、git 忽略、可 `npm run clean:tmp` 一键清理），不污染仓库根目录
- `puppeteer-core` 为**可选运行时依赖**（配合系统已安装的 Chrome / Edge）：由 `browser-resolver.js` 以
  动态 `import()`（`turbopackIgnore`）在运行期解析；不声明 `serverExternalPackages`（该包为 ESM，显式外部化会触发
  Turbopack 告警）；未安装依赖或未找到可用浏览器时批量采集返回明确错误提示，而非崩溃
- `src/proxy.ts` 为所有响应附加 `X-Content-Type-Options` 等基础安全头（`X-Frame-Options` 已由 CSP `frame-ancestors` 取代，不再下发）
- **采集错误码约定（P2-7）**：`src/lib/collect-codes.js` 定义服务端与前端共用的 `CollectErrorCode`
  （纯数据模块，不含 `fs`/`child_process`，可安全被客户端导入）；服务端 `error` 事件均携带 `code`，
  前端 `useCollector` 与终端日志据此渲染 `E<code>` 徽标，便于按类型分流处理
- **无浏览器采集（W5 决议：自托管路径）**：serverless 运行时无浏览器，采集计算下沉到自托管
  `server/collect-service/`（Express + SSE，直接复用 `collector-core`）；Next 路由配置 `COLLECT_SERVICE_URL`
  后将请求代理至该服务并透传其 SSE 流，上游不可用 / 401 / 中断时自动回退本地采集（默认行为不变）。
  部署、接口、鉴权契约与排查的唯一权威文档见 [collect-service.md](./collect-service.md)
- 原型为一组轻量高保真静态预览（`prototype/prototype.html` 等高保真原型、`prototype/wireframes.html` 组件库规范、`prototype/app.html` 应用预览），与应用代码完全分离；`server/` 仅含 `collect-service/`，采集引擎仅由工作台（`src/app/api/*`）与自托管 `server/collect-service/` 使用。

架构边界：Next 仅处理 `app` / `components` / `lib` / `hooks` / `types` / `proxy.ts`；
用户脚本核心 `.js` 由 `scripts/build/build.cjs` 独立构建，二者互不打包
（`scripts/build/moduleGraph.cjs` 以 `USERSCRIPT_ROOT_SEGMENTS` 白名单只放行 `userscript`/`dictionaries`/`utils`，
其余根级目录一律不打包；出现未登记根级目录时构建告警）。

---

## 8. 版本历史

变更记录统一维护在根目录 [CHANGELOG.md](../CHANGELOG.md)（Keep-a-Changelog 格式，含 1.9.x 至今的全部版本），本文档不再重复维护版本历史表。