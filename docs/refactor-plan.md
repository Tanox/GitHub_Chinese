# 全面重构方案（REF）

> 版本：**v1.13.35** ｜ 版本权威源：`src/userscript/version.js`

本文件是本次**结构性重构**的唯一方案正文，记录诊断证据、目标结构、阶段任务与验收基线。
任务执行状态以 [tasks.md](./tasks.md) 为准；编码与流程约束仍以 [coding-style.md](./coding-style.md)、
[development.md](./development.md) 为唯一权威，本文不复制其正文。

## 1. 结论

项目当前不存在功能性缺陷，v1.13.34 已完成 30+ 项缺陷修复，门禁全绿。因此本次重构的定位是
**降体积、消重复、统命名、固边界**，而不是重写架构或迁移框架。八项任务中只有两处
（REF-3 桶导出、REF-5 门面归位）会改动多处 import，其余均为局部改动，可按阶段独立回滚。

实测基线（2026-12-04，本机）：

| 指标 | 实测值 | 来源 |
|------|--------|------|
| `src/` 源码文件 | 183 个 | 递归统计 js/cjs/mjs/ts/tsx/css |
| `src/` 源码总行数 | 15279 行 | 同上 |
| 用户脚本纳入模块 | 92 个 | `node scripts/build/build.cjs` |
| 用户脚本产物体积 | 200.86 KB | 同上 |
| 孤立模块 | 1 个（`src/utils/logger.js`） | 同上 |
| 跨文件同名函数 | 8 组 | 全量符号扫描 |
| 版本一致性 | 1.13.35 一致 | `scripts/check-version-consistency.cjs` |
| 行数门禁 | 235 文件全部 ≤ 200 行 | `scripts/check-file-length.cjs` |

## 2. 现状诊断

### 2.1 死代码被打进产物

`src/utils/tools/`（`stringExtractor` / `autoUpdater` / `dictionaryStats` / `index`，共 4 文件 116 行 4.1 KB）
在全仓零业务引用，仅用于开发期字符串统计；`build.cjs` 通过 `EXTRA_ENTRIES` 强制把它与入口一同打包。
产物中 `stringExtractor`、`AutoStringUpdater`、`DictionaryStats` 均实际出现，属纯体积负担。

`src/utils/logger.js` 是构建期唯一的孤立模块（文档也如实记录），可一并删除或迁入 `.tmp/` 工具脚本。

### 2.2 桶导出造成隐性依赖膨胀

`src/utils/utils.js` 以对象聚合导出 23 个函数，被 9 处引用。单文件拼接模式下，任何一处引用都会把
5 个实现模块整体拼接进产物。实测 23 个导出中 **12 个在全仓零使用**：

- `throttle`、`safeExecute`、`isSafeRegex`、`getNestedProperty`、`deepClone`
- `collectTextNodes`、`getCurrentPath`、`getCurrentUrl`、`isCurrentPathMatch`、`getQueryParam`、`getAllQueryParams`
- `base64Encode`、`base64Decode`（另 `obfuscateData` / `deobfuscateData` / `sha256Hash` 仅 `configUI/store` 与 `versionChecker` 使用）

后果：`domUtils.js`（1.8 KB）、`urlUtils.js`（1.6 KB）整文件进产物却零调用；`functionUtils`、`securityUtils`
也只用到一部分。合计约 6–7 KB 可直接剔除。

### 2.3 同一逻辑存在多份实现

| 名称 | 出现位置 | 说明 |
|------|----------|------|
| `describeError` | `lib/collect-errors.js`、`lib/page-navigation.js`、`hooks/useCollector.ts` | 三份同语义实现，仅首份为权威定义 |
| `resolveScopeRoots` | `lib/extract-html-text.js`、`lib/extract-page-text.js` | 作用域根策略重复 |
| `isContentNoise` | 同上 | 噪声类名表重复 |
| `delay` | `lib/dictionary-processor.js`、`utils/functionUtils.js` | 前者自行实现 |
| `unloadHandler` | `core/virtualDom/lifecycle.js`、`page-monitor/index.js`、`translation-core/lifecycle.js` | 三处同名清理逻辑 |

**约束提醒**：`extract-page-text.js` 的函数必须自包含（`page.evaluate` 序列化会丢失模块闭包，T26 已踩过坑），
所以跨文件共享只允许发生在 Node 侧；浏览器侧仅同步常量值并保留内联注释，禁止直接 import 共享模块。

### 2.4 userscript 门面命名三套并存

同一层级同时存在三种"目录 + 分片"的组织方式：

| 模式 | 实例 |
|------|------|
| 门面在目录外 | `translation-core/elementTranslator.js`(163 行) + `elementTranslator/{critical,stats}.js` |
| 门面在目录外（更碎） | `page-monitor/domObserver.js`(74) + `domObserver.config.js`(119) + `domObserver.utils.js`(14 纯转发) + `domObserver/{5 分片}` |
| 门面在目录内 | `core/errorHandler/index.js`、`core/virtualDom/index.js`、`ui/configUI/index.js` |
| 门面在目录外（样式） | `ui/styles/configUI.styles.js`(26) + `ui/styles/configUI/{base,buttons,components}.js` |

`domObserver.utils.js` 只做一行 re-export，属可直接删除的中间层；`domObserver/` 目录内却无 `index.js`，
新读者无法判断"这个目录的入口是谁"。

### 2.5 lib 技术栈边界未固化

`src/lib/` 27 个文件中 21 个 `.js`、6 个 `.ts`，规则只有一句「新文件优先 TS」，实际形成 JS/TS 混杂：
`request-body.js`（URL 归一化）与 `request-body-limit.ts`（流式限长）同域不同后缀，
`collector-core.js`（实现）与 `collector-logic.ts`（门面）成对出现。同一目录内缺乏可判断的统一约定。

### 2.6 构建边界靠黑名单

`scripts/build/moduleGraph.cjs` 用 `NEXT_ONLY_SEGMENTS = ['app','components','lib','hooks','server']`
排除工作台代码。新增一个根级目录时若忘记登记，其文件会被当作用户脚本模块纳入产物（`listAllSources`
还会把它计入孤立模块统计）。当前 92 个模块的判定依赖这份人工名单。

### 2.7 文档指标漂移

`docs/project.md` 记录 180 文件 / 15009 行 / 197.90 KB，与实测 183 文件 / 15279 行 / 200.86 KB 不一致；
`architecture.md` §7 称跳过逻辑位于 `build.cjs`，实际在 `moduleGraph.cjs`。属文档维护义务范围内的回写项。

## 3. 重构原则与边界

**做**：删除真实死代码；拆解桶导出；归并重复实现；统一门面命名；固化技术栈与构建边界；回写指标。

**不做**（明确排除，避免范围失控）：

1. 不合并用户脚本与工作台两条链路，不改变"仅共享词典数据"的架构前提。
2. 不改用户脚本对外契约：`window.GitHub_i18n`、`GM_*` 权限、`@match`、`@updateURL`/`@downloadURL`、产物文件名。
3. 不重写翻译算法、Trie/虚拟 DOM、SSE 链路，不做框架升级或 Next 大版本迁移。
4. 不引入新的运行时依赖；不新增覆盖率门禁之外的 CI 作业。
5. 不动 `GitHub_Chinese.code-workspace`、`LICENSE`、`package-lock.json` 的既有策略。
6. 重构期间不发版、不 bump 版本号；CI 全绿并经人工验收后，再按项目 SemVer 策略评估发版（结构级重构按 MAJOR 评审）。
7. 不与功能改动并行；全部改动在新分支上按阶段提交，每阶段独立可回滚。

## 4. 目标结构

### 4.1 userscript 门面统一

统一约定：**目录门面一律为 `index.js`**，同域分片放在该目录内，同域配置命名为 `config.js`，常量命名 `constants.js`；
禁止"门面文件在目录外 + 同名目录"和纯转发文件。

```
src/userscript/
├── translation-core/
│   ├── elementTranslator/
│   │   ├── index.js        ← 原 elementTranslator.js
│   │   ├── critical.js
│   │   └── stats.js
│   └── ...
├── page-monitor/
│   └── domObserver/
│       ├── index.js        ← 原 domObserver.js
│       ├── config.js       ← 原 domObserver.config.js
│       ├── constants.js
│       ├── setup.js
│       ├── trigger.js
│       ├── elementChecker.js
│       └── mutationAnalyzer.js   （删除 domObserver.utils.js 转发层）
└── ui/styles/
    └── configUI/
        ├── index.js        ← 原 configUI.styles.js
        ├── base.js
        ├── buttons.js
        └── components.js
```

### 4.2 utils 收敛

`src/utils/` 只保留被真实调用的实现：`functionUtils`（debounce/delay）、`stringUtils`（JSON/regex/object/security 分片）、
`securityUtils`（仅 obfuscate/deobfuscate/sha256）、`domUtils` / `urlUtils` 按使用情况删除或降为内部模块；
`utils.js` 桶文件删除，调用方改为直接 import 具体模块（构建器按需拼接）。

### 4.3 lib 边界

选定「服务端逻辑以 `.js` + JSDoc 为主，新文件优先 `.ts`」并在 `coding-style.md` §8 明确写出，
同域成对文件合并为目录门面（如 `lib/request-body/{index.js,urls.js,limit.ts}`），避免后缀混搭。

## 5. 分阶段任务

| 编号 | 任务 | 优先级 | 工作量 | 主要收益 |
|------|------|--------|--------|----------|
| REF-1 | 基线冻结与重构分支 | P0 | S | 可回滚前提 |
| REF-2 | 死代码清理 | P1 | S | 产物 −4.1 KB |
| REF-3 | 桶导出拆解 | P1 | M | 产物 −4~5 KB，依赖显式化 |
| REF-4 | 重复实现归并 | P2 | M | 一致性，防双源分叉 |
| REF-5 | userscript 门面归位 | P2 | M | 目录可读性 |
| REF-6 | lib 技术栈边界固化 | P2 | M | 混搭收敛 |
| REF-7 | 构建边界白名单化 | P2 | S | 防误入产物 |
| REF-8 | 文档与指标回写 | P1 | S | 消除漂移 |

### REF-1 基线冻结与重构分支（S）

- 从 `main` 新建 `refactor/structural-cleanup`，全程在该分支执行。
- 记录基线快照：产物 200.86 KB、92 模块、183 文件 / 15279 行、门禁全绿。
- 验收：`npm run lint:length`、`node scripts/check-version-consistency.cjs`、`npm run build:userscript` 均通过。

### REF-2 死代码清理（S）

- 删除 `src/utils/tools/`（4 文件 116 行）。
- 删除 `src/utils/logger.js`。
- 移除 `scripts/build/build.cjs` 的 `EXTRA_ENTRIES` 与对应分支逻辑。
- 若未来仍需字符串统计能力，迁为 `scripts/*.cjs` 一次性工具，不随产物发布。
- 验收：产物中无 `stringExtractor` / `AutoStringUpdater` / `DictionaryStats` 字符串；体积下降约 4.1 KB；
  `npm run validate` 与 `npm run test:unit` 通过。

### REF-3 桶导出拆解（M）

- 逐个调用点（9 处）改为直接 import 具体模块，删除 `src/utils/utils.js`。
- 按实测清单删除零使用导出；`domUtils` / `urlUtils` 若删除后无调用者，整文件移除。
- 保留 `configUI/store.js` 与 `versionChecker` 实际使用的 `obfuscate/deobfuscate/sha256`。
- 验收：产物中不再出现 `getCurrentUrl`、`getAllQueryParams`、`base64Encode`、`throttle` 等符号；
  体积在 REF-2 基础上再降 4–5 KB；`npm run test:unit` 全绿；产物 `vm` 编译通过（`npm run validate`）。

### REF-4 重复实现归并（M）

- `describeError`：`page-navigation.js` 与 `useCollector.ts` 改为从 `collect-errors.js` 导入；
  `collect-errors.js` 是纯数据模块，客户端可安全导入。
- `delay`：`dictionary-processor.js` 内的本地实现改用 `utils/functionUtils.js`。
- `unloadHandler`：收敛到 `core/virtualDom/lifecycle.js` 的单一实现，其余两处引用。
- `resolveScopeRoots` / `isContentNoise`：Node 侧抽为 `src/lib/extract-shared.js`；
  `extract-page-text.js` **保持内联**，只同步常量与注释（受 T26 序列化约束）。
- 验收：`tests/extract-page-text.test.mjs`、`tests/extract-html-text.test.mjs`、`tests/collector-core.test.mjs` 全绿；
  同一函数名跨文件出现次数降为 0（`page.evaluate` 内联函数除外，需在注释中标明原因）。

### REF-5 userscript 门面归位（M）

- 按 §4.1 移动三类门面文件，删除 `domObserver.utils.js`。
- 同步所有 import；构建产物需做 diff 校验：除路径注释与模块顺序外无代码差异。
- 更新 `coding-style.md` §13 的拆分实践清单、`architecture.md` §5 目录树。
- 验收：`node scripts/build/build.cjs` 输出模块数不变（92 → 91，少一个转发层）；产物字节差异 ≤ 1 KB；
  `npm run test:unit` + `npm run validate` 均通过。

### REF-6 lib 技术栈边界固化（M）

- 在 `coding-style.md` §8 明确：`src/lib/` 以 `.js` + JSDoc 为存量约定，新文件优先 `.ts`；
  同一业务域不得出现 `foo.js` 与 `foo-bar.ts` 成对命名，改为一目录一门面。
- 将 `request-body.js` + `request-body-limit.ts` 合并为 `lib/request-body/{index.js,limit.ts}`，
  导出契约（`extractUrls`、`MAX_COLLECT_URLS`、`readLimitedBody`）保持不变。
- 是否全量迁移 TS 单列为后续决策项，不在本次执行（成本 21 文件，收益与风险不匹配）。
- 验收：`npm run typecheck` 零错误；`tests/request-body.test.mjs`、`tests/api-guard.test.mjs` 全绿。

### REF-7 构建边界白名单化（S）

- `moduleGraph.cjs` 改为"入口可达性判定 + 根级目录白名单"：只有显式登记的用户脚本域目录可进入依赖图；
  出现未知根级目录时构建告警并列出文件，而不是静默纳入。
- 保留现有孤立模块报告与循环引用检测。
- 验收：新增临时根级目录 `src/_probe/` 后构建应告警且不打包该文件（用一次性用例验证后删除）。

### REF-8 文档与指标回写（S）

- `project.md` 指标按重构后实测回写（文件数 / 行数 / 模块数 / 产物体积）。
- `architecture.md` §5 目录树与跳过逻辑位置（`moduleGraph.cjs`）修正。
- `coding-style.md` §10 样式模块数、§13 门面约定同步。
- 本文与 `docs/README.md` §3 文档地图、§5 按任务找文档登记。
- 验收：`node scripts/check-version-consistency.cjs` 通过；文档间指标无互斥数字。

## 6. 验收基线

每阶段合并前必须全绿（顺序执行，任一失败即阻断）：

```bash
npm run lint
npm run format:check
npm run lint:length
npm run typecheck
npm run build:userscript
npm run test:unit
npm run validate
npm run test:integration
```

重构整体完成标准：

| 项 | 目标 |
|----|------|
| 用户脚本产物体积 | ≤ 192 KB（基线 200.86 KB，预期 −4~5%） |
| 纳入模块数 | ≤ 92（删除转发层与死代码后不增加） |
| 跨文件重复函数 | 0 组（`page.evaluate` 内联除外，需注释） |
| 门面命名模式 | 仅剩「目录 + index.js」一种 |
| lib 同域成对命名 | 0 处 |
| 文档指标漂移 | 0 处 |

## 7. 风险与回滚

| 风险 | 触发点 | 处置 |
|------|--------|------|
| 误删被动态访问的导出（`utils.xxx`） | REF-3 | 删除前全量符号扫描 + 产物 `vm` 编译 + 单测；必要时保留别名一版 |
| 产物行为偏移 | REF-5 | 构建产物 diff（只允许路径注释/顺序差异）；冒烟校验体积与元数据 |
| 采集文本量变化 | REF-4 | 以 `tests/extract-*.test.mjs` 与 HAR 回归样本为准，文本条数不得下降 |
| import 路径大范围改动 | REF-5 | 每文件单独提交，失败可 `git revert` 单提交 |
| 与功能改动冲突 | 全程 | 重构分支隔离，期间 `main` 不接受同区域改动 |

回滚粒度：每个 REF 编号对应一次或多次原子提交；REF-1 记录基线 commit，任意阶段可整段 revert 而不影响其他阶段。

## 8. 执行顺序与排期

依赖关系：REF-1 → REF-2 → REF-3 → REF-4 → REF-5 → REF-6 → REF-7 → REF-8。
REF-7 与 REF-8 无强依赖，可与 REF-6 并行；REF-8 必须最后执行（依赖前序实测数字）。

估算合计 5–6 人日：S 项各 0.5 天，M 项各 1–1.5 天。

## 9. 实施记录（2026-12-04）

分支 `refactor/structural-cleanup`，REF-1~REF-8 按序执行完成。每阶段均通过 lint / lint:length / typecheck /
build:userscript / test:unit 门禁；单元测试 178 用例全绿。

| 阶段 | 实际改动 | 结果 |
|------|----------|------|
| REF-1 | 建分支，记录基线：200.86 KB / 92 模块 / 183 文件 15279 行 | 完成 |
| REF-2 | 删除 `utils/tools/autoUpdater.js`、`utils/tools/index.js`，移除 `EXTRA_ENTRIES` | 197.32 KB，88 模块 |
| REF-3 | 8 处调用改直接 import；删除 `utils.js`、`stringUtils.js`、`domUtils.js`、`urlUtils.js`、`string/object.js`；删 `throttle`/`safeExecute` 与 base64 对外导出 | 190.27 KB，83 模块 |
| REF-4 | `describeError` 统一到 `collect-errors.js`；`delay` 统一到 `functionUtils`；新增 `core/pageLifecycle.js` 统一卸载事件；新增 `lib/extract-shared.js`（仅 Node 侧） | 190.81 KB，178 测试绿 |
| REF-5 | 门面移入目录：`elementTranslator/index.js`、`domObserver/index.js` + `config.js`、`styles/configUI/index.js`；删除 `domObserver.utils.js` 转发层 | 190.74 KB，83 模块 |
| REF-6 | `request-body.js` + `request-body-limit.ts` → `lib/request-body/{index.js,limit.ts}`，契约不变 | 结构收敛 |
| REF-7 | `moduleGraph.cjs` 改白名单 `USERSCRIPT_ROOT_SEGMENTS`，新增未登记目录告警；`_probe` 用例验证不进产物 | 告警生效，产物零命中 |
| REF-8 | 回写 `project.md` / `architecture.md` / `coding-style.md` / `tasks.md` / `tasks-done.md` | 漂移清零 |

**实施偏差（与 §5 原文不同，以此为准）**：

1. REF-2 原计划删除整个 `src/utils/tools/`。实测 `dictionaryStats.js` 被 `app/dictionary/manage/page.tsx` 引用，
   且其依赖 `stringExtractor.js`，二者为工作台活代码，**保留**；`logger.js` 被 `collect-service-client.js` 引用，
   同样保留。只删除真正零引用的 `autoUpdater.js` 与 `index.js`。原因：初次扫描使用了目录通配，漏掉 Next 侧引用，
   已在执行中纠正并改为逐文件精确扫描。
2. REF-3 实际影响点为 8 处（非 9 处）；`securityUtils` 的 base64 函数是混淆逻辑的内部依赖，保留实现、
   仅收敛对外导出。
3. REF-4 的 `unloadHandler` 未合并为「一个函数」，而是抽出统一的事件清单与注册入口
   （`core/pageLifecycle.js`），三处回调体保留各自语义——三者的清理对象不同，强行合并会引入耦合。

**最终指标**：177 文件 / 14902 行 / 83 模块 / 190.74 KB / 0 跨文件重复函数 / 178 测试用例全绿。

---

## 10. 用户脚本专项重构（2026-12-06）

范围仅 `src/userscript`（66 文件 / 5866 行），不改架构、不 bump 版本。先做三份量化审查
（`.tmp/audit-userscript.mjs` 导出使用率、`.tmp/audit-config.mjs` 配置键读取率、`.tmp/audit-graph.mjs`
模块图），据数据定动作：

| 维度 | 实测结论 | 动作 |
|------|----------|------|
| 配置键 | 33 个 performance 键中 9 个零读取，另有 2 个被读取但未定义 | 删 9 个死键，补 `cacheCleanupInterval` / `maxNodeCacheSize` |
| 配置块 | `CONFIG.externalTranslation` 整块零引用；`getVersionFromComment` 无调用 | 整块删除 |
| 配置表 | `config/elements.js` 126 行，`importantElements` / `ignoreElements` 的消费者恒传空数组 | 删文件，同时删 `elementChecker` 的两个死参数 |
| 中继层 | `domObserver` 4 个纯转发方法零外部调用 | 删除方法与对应 import |
| 假开关 | `enableFullTranslation` 只写不读；`enableVirtualDom` 只在面板存取 | 前者改为真实批延迟下限，后者由 `batchProcessor` 读取 |
| 命名 | `core/virtualNode.js` 与 `core/virtualDom/` 割裂；`page-monitor/cacheManager.js` 与 `core/cacheManager.js` 同名不同物 | 前者 `git mv` 进 `virtualDom/node.js`，后者改名 `state.js`（`pageMonitorState`） |
| UI | `configUI/renderer.js` 与 `perfPanel.js` 各自拼装 section/item 结构 | 抽 `ui/components/dom.js` 四原语 |
| 注释 | 19 处 `@file` 与真实路径不符（多为 REF-5 改名遗留） | 统一为 `src/userscript/<路径>` |

**验证**：lint / check-file-length / typecheck / 版本一致性 / `build:userscript` / `validate` / `node --test`
（186 用例）全绿；产物 190.41 KB（194982 B）、83 模块；`src/userscript` 66 文件 / 4983 行（−15.1%）。

**执行中修掉的问题**：`git mv` 后 `core/virtualDom/node.js` 的 `../config/index.js` 少退一层，
`node --test` 报 `ERR_MODULE_NOT_FOUND` 而 build 未暴露，已改为 `../../config/index.js`，并加了一次
全量相对 import 存在性校验（0 断裂）。

**有意不处理**：`translation-core/lifecycle.js` 的 `CLEANUP_INTERVAL_MS = 120000` 与
`core/virtualDom/constants.js` 同名常量值与语义均不同（前者是定时清理节拍，后者是节点级缓存回收阈值），
合并会耦合两条独立生命周期。

---

## 11. 参照 Vercel-cn 的脚本重构（2026-12-07）

### 11.1 对照结论：迁移什么、不迁移什么

| Vercel-cn 的做法 | 是否迁移 | 理由 |
|------------------|----------|------|
| 全局命名空间 `window.VercelCN` + IIFE 片段 | 否 | 本项目用户脚本与 Next.js 工作台共享 `lib`/`dictionaries`，走 ESM；改 IIFE 会推翻 186 个单测与 T40 的虚拟 DOM 修复 |
| `scripts/modules.mjs` 手工模块清单 + 顺序拼接 | 否 | 本项目 `moduleGraph.cjs` 已按 import 图拓扑排序并白名单校验，手工清单是退步 |
| 扁平 28 文件 / 单文件 ≤190 行 | 部分（已达标） | 行数门禁、`@file` 头、目录门面已具备，无需重排目录 |
| **词典分册清单单一来源** | **是** | 本项目原先 `common.js` 手工维护 import 与展开顺序，新增分册靠人记 |
| **跨模块重复词条检测** | **是** | 实测 77 处重复键、静默覆盖，无任何门禁拦截 |
| **词条完整性 / 非法值校验** | **是** | 无校验，空值与「待翻译: 」占位混在成品词典里 |
| **翻译抽样回归（samples）** | **是** | 186 单测覆盖引擎逻辑，但不覆盖「词典内容本身被改坏」 |
| **版本槽位集中校验（6 槽位）** | **是** | 原先只查 3 处，产物 `@version`、`README`、`package-lock` 全部漏检 |
| 语法校验 `new Function` | 否 | `eslint` + `tsc` + `node --test` 已覆盖语法层面 |

### 11.2 词典诊断（实测数字）

| 项 | 结果 |
|----|------|
| 词典文件 | 10 个（3 顶层 + 7 个 `common/` 分册）+ `common.js` / `index.js` 两个门面 |
| 合并键数 | 459（原始键）/ 458（小写去重）→ 存在 1 组大小写变体 |
| 跨分册重复键 | 77 处：76 同名 + 1 大小写变体（`Code Review` / `Code review`） |
| 重复键译文差异 | **0 处**（全部逐字相同，可安全去重） |
| `codespaces.js` | 16 键中 15 键为别册副本，仅 1 条整串错误提示独有 |
| 词典门禁 | 无（重复 / 未登记 / 非法值 / 总量下降都不拦） |

> 更正：初次扫描把 `miscOrganization` / `miscMarketing` / `miscActions` 判为「孤儿分册（184 键未生效）」，
> 复核发现 `common/misc.js` 是门面，三个子册由它展开、全部在用。结论改为：门面冗余（可由 registry 取代），
> 不是孤儿。执行时按修正后结论处理。

### 11.3 实施

| 步骤 | 改动 | 结果 |
|------|------|------|
| 1 | 新增 `src/dictionaries/registry.js`：8 个分册登记（group / name / dict），导出 `COMMON_PARTS` / `PAGE_PARTS` / `mergeParts()` | 清单单一来源 |
| 2 | `common.js` 改为 `mergeParts(COMMON_PARTS)`；`index.js` 的 `translationModule` 由清单生成；`mergeAllDictionaries()` 直接按清单合并 | 两处手工清单清零 |
| 3 | 按归属优先级（nav > repo > pr > issue > explore > misc* > codespaces）去重 77 键 | explore 125→100，miscOrganization 65→58，miscMarketing 76→47，miscActions 43（+1 迁入） |
| 4 | 删 `codespaces.js`（16→0，1 条迁入 `miscActions`）与 `common/misc.js` 门面 | 词典文件 10→8 分册 |
| 5 | 新增 `scripts/check-dictionary.cjs`（`lint:dict`）：未登记分册 / 跨册重复 / 非法词条 / 词条基线 | 458 键、唯一键 458、重复 0 |
| 6 | 新增 `scripts/check-translation.cjs`（`lint:i18n`）：真实 `dictionaryManager` 跑 18 条抽样 | 精确 / 大小写 / 未命中 / 长文本四类行为锁定 |
| 7 | `check-version-consistency.cjs` 扩到 7 槽位 | 全部一致 |
| 8 | `coverage-report.ts` 改用 `DICTIONARY_PARTS`：看板由 3 个粗粒度模块改为 8 个真实分册 | 漏统计消除 |
| 9 | 修 `DictionaryStats` 完成率恒 100%（服务端无 document，旧逻辑恒 0）并删腐坏的 `stringExtractor.js` | 口径与看板一致 |
| 10 | `npm run validate` / `npm run test` 纳入 `lint:dict` + `lint:i18n` | CI 自动生效 |

**去重验收方式**：重构前落盘 `.tmp/dict-snapshot-before.json`（459 键），重构后逐键比对，
仅允许 `Code review → Code Review` 一条白名单归一；其余任何增删改都判失败。

### 11.4 结果与验证

- 词典：8 分册 / 458 键 / 跨册重复 0 / 非法词条 0；产物 190.41 → **188.47 KB**，模块 83 → 82。
- `src/`：177 文件 / 13124 行 → 175 文件 / 13012 行。
- 门禁：lint / lint:length / typecheck / lint:dict / lint:i18n / build:userscript / validate（含新检查）/
  `node --test` 186 用例，全部通过。
- 版本号未 bump（1.13.35），未发版。

**未采纳**：目录扁平化、IIFE 化、手工模块清单、`new Function` 语法校验（理由见 11.1）。

## 12. 用户脚本结构重构（T42，2026-12-07）

### 12.1 诊断（脚本实测，非人工判断）

对 `src/userscript` 做了一次依赖图 + 状态归属审计（临时脚本 `.tmp/audit-userscript2.mjs`、`.tmp/audit-edges.mjs`，不入库）：

| 项 | 实测 |
|----|------|
| 规模 | 66 文件 / 5764 行（非空 4897 行）/ 源码 168.35 KB |
| 循环依赖 | 0 |
| 孤立模块 | 0（入口 `main/index.js` 可达全部文件） |
| 断链 import | 13 处，均为**设计内**的 `src/utils`、`src/dictionaries` 跨域引用（构建白名单放行） |
| 最大文件 | 191 行（上限 200），无超限 |
| 跨目录依赖边 | 72 条，其中 6 条方向违规 |

结论：**代码本身不脏，问题在依赖方向与状态归属**。

1. `core/errorHandler/index.js` → `translation-core/dictionaryManager.js`：底座反向依赖业务层。
2. `isPageUnloading` 在 6 个对象各存一份（`virtualDom.manager` / `domObserver` / `pageMonitorState` / `pageMonitor` / `translationCore` / `configUI`）；其中 `domObserver`、`pageMonitor`、`configUI` 只写不读；`perfPanel` 读的 `window.isPageUnloading` 从未被赋值（guard 永不生效）。
3. `page-monitor/domObserver/{config,setup,trigger}.js` 与 `translationTrigger.js` 直接穿透 `translationCore` 门面（观察者依赖核心业务层）。
4. `ui/configUI/index.js` 通过 `window.GitHub_i18n?.translationCore?.translate?.()` 取翻译动作（隐式全局耦合）。
5. `ui/components/perfPanel.js` 直接 `import translationCore` 取性能数据（UI 组件依赖核心门面）。
6. `translationCore` 门面上有 5 个零外部引用的转发方法（`updateDictionary` / `resetPerformanceData` / `logPerformanceData` / `recordPerformanceEvent` / `exportPerformanceData`）；`translator.js` 反过来经门面调用 `detectPageMode()`，形成同域回环。

### 12.2 方案与边界

- 采用「架构重排」而非「推倒重写」：保持对外 API（`window.GitHub_i18n`、`translationCore` 现有方法签名、`pageMonitor` / `configUI` 方法）不变，186 单测不改。
- 统一手段是**依赖注入**：底座只暴露能力/钩子，装配根（`main/lifecycle.js`）负责接线。
- 不搬迁目录树（再大改路径收益低、断链风险高）；目录分层另行评估。
- 保留 `src/userscript/version.js`、`versionUtils.js` 在根级：前者是构建与 7 槽位版本校验的约定位置，移动只增风险。

### 12.3 实施（四个原子提交）

| 批次 | 提交 | 改动 |
|------|------|------|
| 1 | `d14465b` | `ErrorHandler.registerDictionaryRecovery(fn)` 钩子替代 core→translation-core 的 import；`translationCore.init()` 装配时注册 |
| 2 | `028f983` | `core/pageLifecycle.js` 新增 `markPageUnloading` / `isPageUnloading`；各域改只读 getter（调用点签名不变）；删除 3 处死状态；`perfPanel` 改读真实状态；`errorHandler` 拆出 `overflow.js`（190 → 155 行）；`configUI` 删除自身卸载注册（由装配根统一 cleanup） |
| 3 | `79faa49` | `pageModeDetector` 由 `translation-core/` 迁 `core/`；`domObserver` 三文件改直接依赖；`translationTrigger` 增加 `setTranslateActions` / `runTranslate` / `runTranslateCritical`；`pageMonitor.setTranslateActions()` 由装配根注入 |
| 4 | `e271c6e` | `configUI.setTranslateAction()` + `setPerformanceSource()` 注入；删除 `translationCore` 5 个零引用转发；`translator.js` 去掉门面参数、直连 `pageModeDetector` |

### 12.4 结果与验证

- 用户脚本：66 → 67 文件（新增 `overflow.js`）、非空 4897 → 5025 行；产物体积 188.47 → **192.88 KB**、模块 82 → 83。
- `src/`：175 文件不变，非空行 13012 → 12982。
- 依赖方向：`core` 目录已无任何对 `translation-core` / `page-monitor` / `ui` 的 import（仅注释提及）；`page-monitor` 已无对 `translation-core` 的引用。
- 门禁：lint / lint:length / lint:dict / lint:i18n / 版本 7 槽位 / build:userscript / `node --test` 186 用例，全部通过；每次提交后重建产物并与提交版本比对无差异。
- 产物体积上升 4.41 KB 的原因：构建不剥离注释，本轮新增的文档注释与注入方法直接进产物；未做注释剥离（会牺牲产物可审计性）。

### 12.5 未采纳 / 待决策

- **目录分层重排**（`kernel/` / `domain/` / `adapters/` / `app/`）：会改动 60+ 文件路径与全部 import，收益主要是可读性，需单独评估后执行。
- **全局命名空间统一**（`window.GitHub_i18n` → 与产物名 `GitHub_zh-cn` 一致）：涉及对外兼容，保留现状并保留别名桥接方案。
- **切断对 `src/utils` / `src/dictionaries` 的 13 处跨域依赖**：会让用户脚本自包含，但需把 `security.js` / `json.js` / `regex.js` / `functionUtils.js` 的必要函数内联，存在双份实现风险；构建白名单当前已显式放行。
