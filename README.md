# GitHub Chinese 简体中文

把 GitHub 全站界面一键变成简体中文的浏览器用户脚本——**本地词典、离线翻译、不改动页面布局**。

[![License: GPL-2.0](https://img.shields.io/github/license/sutchan/GitHub_Chinese?color=blue)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/sutchan/GitHub_Chinese?display_name=tag&color=green)](https://github.com/sutchan/GitHub_Chinese/releases)
[![Stars](https://img.shields.io/github/stars/sutchan/GitHub_Chinese?color=yellow)](https://github.com/sutchan/GitHub_Chinese/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/sutchan/GitHub_Chinese)](https://github.com/sutchan/GitHub_Chinese/commits/main)

![GitHub Chinese 简体中文：GitHub 全站界面，一键汉化](docs/assets/social-preview.jpg)

> 当前版本：**v1.14.3**（版本单一来源：`src/userscript/version.js`）

## 快速事实

| 项 | 内容 |
|----|------|
| 项目类型 | 浏览器**用户脚本**（Tampermonkey / Violentmonkey / Greasemonkey） |
| 解决的问题 | GitHub 界面没有官方简体中文，英文界面阅读成本高 |
| 翻译方式 | 内置本地词典（458 条界面词条）+ Trie 部分匹配，翻译过程**不联网** |
| 覆盖范围 | `github.com` 与 `docs.github.com` 的仓库、Issues、Pull Request、设置、通知、Codespaces、Explore、Wiki、Actions、Projects 等页面 |
| 运行时依赖 | 无。只需浏览器 + 脚本管理器 |
| 技术栈 | JavaScript (ES Modules) + 原生 DOM；另附 Next.js 16 词典采集工作台 |
| 许可证 | [GPL-2.0](LICENSE) |
| 当前版本 | v1.14.3，产物为仓库内 `build/GitHub_zh-cn.user.js`（随源码同步入库） |

## 目录

- [这个项目解决什么问题](#这个项目解决什么问题)
- [核心功能](#核心功能)
- [安装（三步）](#安装三步)
- [使用示例](#使用示例)
- [工作原理](#工作原理)
- [常见问题](#常见问题)
- [命名与兼容性说明](#命名与兼容性说明)
- [词典采集工作台](#词典采集工作台)
- [高保真原型](#高保真原型)
- [项目结构](#项目结构)
- [参与开发](#参与开发)
- [相关链接](#相关链接)
- [许可证](#许可证)

## 这个项目解决什么问题

GitHub 的界面语言没有简体中文选项，中文用户要么对着英文菜单操作，要么依赖浏览器整页机器翻译——后者会把代码块、仓库名、变量名一起"翻译"掉，反而更难读。

GitHub Chinese 简体中文换一种做法：**只翻译界面文案**，再对 README 与文件正文做术语级补译。仓库标题、代码、文件名、提交信息保持原样，按钮、菜单、设置项、状态提示变成中文；README 段落里命中的术语（如 "Pull requests"、"New repository"）按词典替换，代码块与链接地址不动。词典在本地，查表即出结果，没有网络往返，也不上传任何页面内容。

它不是一个"更强的翻译器"，而是一个**术语级的界面本地化层**：稳定、可预期、不会因为模型幻觉改错按钮含义。

## 核心功能

| 能力 | 说明 |
|------|------|
| 即时汉化 | 页面加载后自动翻译，无网络往返；切换页面 / 懒加载内容同样生效 |
| 覆盖全面 | 仓库、Issues、Pull Request、设置、通知、Codespaces、Explore、Wiki、Actions、Projects、`docs.github.com` |
| 正文补译 | README / 文件页 / Wiki 的 `.markdown-body` 内做术语级替换，代码块、行内代码、链接地址与纯英文长句保持原样，可开关 |
| 部分匹配 | 基于 Trie 的句内词汇替换，可开关；超过 120 字符的长句不做部分匹配，避免误伤 |
| 不破坏布局 | 只改写元素自身文本节点，不摘除 / 回插任何元素，React 页面不会因结构变动而卡住 |
| 动态内容 | MutationObserver 监听增量渲染，SPA 路由切换后自动重建翻译范围 |
| 性能可控 | LRU 缓存 + 虚拟 DOM 内容指纹 + 批处理 + 节流；容器节点不计算指纹，正文单次最多 800 节点 |
| 配置面板 | 右下角浮动按钮，可调整部分匹配、页面内容翻译、虚拟 DOM 等开关 |
| 性能监控 | 面板内查看翻译耗时、命中率、缓存状态 |
| 自动更新 | Tampermonkey 按脚本头部 `@updateURL` 检查仓库 `main` 分支产物 |

## 安装（三步）

### 1. 安装脚本管理器

- Chrome / Edge：[Tampermonkey](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
- Firefox：[Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/)
- Safari：[Tampermonkey](https://apps.apple.com/app/tampermonkey/id1482490089)

### 2. 安装脚本

点击 **[一键安装](https://github.com/sutchan/GitHub_Chinese/raw/refs/heads/main/build/GitHub_zh-cn.user.js)**，在脚本管理器中确认「安装」。

> 安装地址指向仓库内的构建产物，因此 `build/GitHub_zh-cn.user.js` **必须纳入版本控制**；只改 `src/` 不会影响已安装的脚本，需重新构建。

### 3. 刷新 GitHub

打开任意 GitHub 页面，界面即为中文。右下角绿色浮动按钮可打开配置面板，也可通过脚本管理器菜单使用「打开配置面板」「立即翻译页面」。

## 使用示例

1. 打开 `https://github.com/sutchan/GitHub_Chinese`：左侧导航、Star / Fork 按钮、仓库信息区变为中文；README 里的术语行（如 "Pull requests"）同时补译，整段英文说明保持原句。
2. 进入某个仓库的 Issues 列表：列表标题、筛选器、状态标签（Open / Closed）显示为中文，Issue 标题与正文不动。
3. 点击右下角浮动按钮：面板出现「基本设置 / 性能设置 / 更新设置 / 性能监控 / 关于」，可关闭「部分匹配」观察差异——关闭后只做整串命中，句子内的单个词不再替换；关闭「翻译页面内容」则 README 恢复全英文。
4. 从仓库页跳到 Pull Request 页面：地址变化由路径监听捕获，新页面内容自动翻译，无需手动刷新。

想验证"只翻译界面、不动代码"：打开任意文件页，代码块与文件名保持英文，而上方分支选择器、按钮与提示文字为中文。

想验证"只翻译界面、不动代码"：打开任意文件页，代码块与文件名保持英文，而上方分支选择器、按钮与提示文字为中文。

## 工作原理

1. **词典查表**：`dictionaryManager` 初始化时合并 8 个分册（458 条词条），构建哈希表与 Trie；查询顺序为「精确命中 → 大小写不敏感 → 部分匹配」。
2. **元素选择**：`elementSelector` 只挑出"自身直接文本节点且可见"的元素，跳过 `markdown-body` / `blob-code` / 编辑器等内容型容器，避免把用户内容当界面文案。
3. **正文补译**：`contentTranslator` 单独遍历 `.markdown-body` 的文本节点，跳过 `pre` / `code` / 高亮片段与链接地址，逐节点走同一份词典；已处理节点记在 `WeakSet`，DOM 更新只补新内容。
4. **原地改写**：`elementTranslator` 直接改文本节点的 `nodeValue`，不移动、不摘除、不重排任何元素；隐藏判定用 `Element.checkVisibility()`（不支持时回退样式判定）。
5. **增量维护**：`pageMonitor` 监听 DOM 变化与路径变化，按阈值触发增量翻译；已翻译节点写入内容指纹缓存，内容未变则跳过。

## 常见问题

### 安装后界面还是英文？

先确认脚本管理器里本脚本处于启用状态，再硬刷新页面（`Ctrl+F5`）。脚本以 `document-idle` 注入，页面结构就绪后才开始翻译，首次加载可能晚 1–2 秒。若地址不是 `github.com` 或 `docs.github.com`（例如自建 GitHub Enterprise），脚本不会运行。

### 翻译会不会拖慢 GitHub？

不做全页扫描。候选元素只按"直接文本子节点"判定，容器跳过内容指纹，长文本不做部分匹配；基准测试在 6000+ 节点、4500 候选元素的页面上约 1.3 秒完成首轮翻译（jsdom，见 `tests/element-translator.test.mjs`）。

### 需要联网吗？

**翻译过程完全离线**：词典内置在脚本中，不请求任何接口，也不上传页面内容。只有"检查新版本"会访问 `raw.githubusercontent.com` 读取脚本头部版本号。

### 和浏览器自带的整页翻译有什么区别？

整页机器翻译会把代码块、仓库名、分支名一起改写，且每次渲染都可能变；本项目是术语级替换，只动界面文案与正文里命中的词条，代码与链接地址保持原样，结果稳定可预期。

### README 正文会被整段翻译吗？

不会整段翻。正文补译沿用本地词典与「120 字符以上只做精确匹配」的上限，因此只有和词典词条完全对上（或短句内命中）的片段才会替换，长英文句子保持原句，呈中英混排。它的作用是让 "Pull requests" 这类术语不再突兀，而不是替代机器翻译；不需要时可在面板关闭「翻译页面内容」。

### 支持私有仓库和 GitHub Enterprise 吗？

私有仓库的界面同样会被翻译（词典在浏览器本地运行，不依赖仓库权限）。**自建 GitHub Enterprise 域名不支持**——脚本的 `@match` 只覆盖 `github.com` 与 `docs.github.com`。

### 升级后旧安装收不到更新？

旧版本文件名为 `GitHub_i18n.user.js`，其 `@updateURL` 指向旧路径，重命名后无法自动更新。请按上面的「一键安装」重新安装一次新脚本（`GitHub_zh-cn.user.js`），之后即可正常自动更新。

### 想补词条或修正翻译怎么办？

词典按分册放在 `src/dictionaries/`（清单见 `registry.js`），键保持页面原文原样、值为简体中文。改完跑 `npm run lint:dict` 与 `npm run lint:i18n`，再按 [CONTRIBUTING.md](CONTRIBUTING.md) 提 PR；也可以直接开 Issue 贴出原文与期望译法。

### 可以商用或二次分发吗？

可以，但须遵守 [GPL-2.0](LICENSE)：分发衍生物需保留同样许可并公开源码。

## 命名与兼容性说明

- **产品名**：GitHub Chinese 简体中文（文档与界面统一使用此名）。
- **仓库名**：`github.com/sutchan/GitHub_Chinese`；全局变量仍保留 `window.GitHub_i18n` 以兼容历史安装。
- **用户脚本文件名**：`GitHub_zh-cn.user.js`（自 v1.9.43 起由 `GitHub_i18n.user.js` 更名）。

## 词典采集工作台

仓库同时提供一个基于 Next.js 16 的本地采集工作台，用于从 GitHub 原生界面抓取 UI 词条并沉淀为词典——它不参与用户脚本运行，只是词条生产线。

```bash
npm ci
npm run dev     # http://localhost:3000
```

工作台能力：探针脚本一键复制 → 文本粘贴 / 批量 URL 采集 → SSE 实时日志与进度 → 词条预览 → 导出 JSON。采集清洗由 `scripts/collect-dict.cjs` 完成，与用户脚本共享同一份词典数据。

> 批量 URL 采集依赖可选依赖 `puppeteer-core` 与系统已安装的 Chrome / Edge。未满足条件时该功能返回明确提示，其余功能不受影响。

> **独立采集服务（W5 解耦）**：生产环境（EdgeOne / Vercel 等 serverless）无法运行无头浏览器，采集实际不可用。可将采集引擎抽离为自托管 Node 服务（`npm run collect-service`，监听 `COLLECT_SERVICE_PORT`，默认 8787），由 `src/lib/collect-service-client.js` 在配置 `COLLECT_SERVICE_URL` 时把采集请求代理到该服务并透传 SSE；未配置时退回本地采集逻辑，行为不变。

> **令牌鉴权（公网部署必配）**：采集服务默认无鉴权，仅适用于本机 / 内网。公网部署时须在**两端配置同一个密钥**——服务侧设置 `COLLECT_SERVICE_TOKEN`（对 `/api/*` 强制校验 `Authorization: Bearer <token>`，恒定时间比对，`/health` 放行）；Next 应用侧设置同名变量。只配一边会导致 401 或鉴权形同虚设。

> **API 限流与 IP 头信任**：接口默认按客户端 IP 限流（60s 30 次，`COLLECT_RATE_LIMIT` / `COLLECT_RATE_WINDOW_MS` 可调）。由于代理头在直达链路上可被伪造，限流默认**不读取任何代理头**；部署在 Cloudflare / EdgeOne / Nginx 之后时，须显式设置 `COLLECT_TRUSTED_IP_HEADER` 为边缘保证覆写的那个头，才按真实客户端 IP 分桶。

工作台页脚的版本展示统一为 `V<版本>· build <10 位编号>`（例如 `V1.2.3· build 2611051259`）：版本号取自单一版本源，build 编号为 `yymmddhhmm`，由构建流程注入 `NEXT_PUBLIC_BUILD_ID`（唯一实现 `src/lib/build-id.js`）。规范见 [`docs/coding-style.md` §15](docs/coding-style.md#15-页脚版本信息)。

## 高保真原型

> **分工说明**：`prototype/` 是**轻量高保真预览**（评审 / 演示用途），仅前端静态资源，**不接入真实采集后端、不含数据持久化**；`src/app`（Next.js 采集工作台）才是正式的采集 / 审阅 / 词典沉淀运行环境。改造以工作台为准。

| 模块 | 路径 | 说明 |
|------|------|------|
| 高保真原型 | [prototype/prototype.html](prototype/prototype.html) | 采集流程 / 探针脚本 / 数据中心 / 清洗预览 / 实时处理中心 |
| 组件库规范 | [prototype/wireframes.html](prototype/wireframes.html) | 基础 / 复合 / 业务组件与设计令牌、使用规则 |
| 应用预览 | [prototype/app.html](prototype/app.html) | 采集工具应用级页面走查 |

直接用浏览器打开 [prototype/prototype.html](prototype/prototype.html) 即可预览，无需服务器或构建。

## 项目结构

```
src/
├── app/                     # 词典采集工作台（Next.js 16 App Router）
│   ├── api/                 # collect / batch-collect（SSE 流式）+ dictionary/suggest（JSON）
│   ├── overview|coverage|dictionary/   # 指标 / 覆盖率看板 / 词典助手 + 词库管理台
│   └── styles/              # 工作台样式（模块化 CSS，由 Next 构建打包）
├── components/              # 工作台组件（服务端外壳 + 'use client' 客户端岛）
├── hooks/                   # 工作台状态 Hook（useCollector 等）
├── lib/                     # 工作台服务端逻辑（采集核心 / api-guard / SSE / 指标）
├── dictionaries/            # 翻译词典（registry 分册清单 / common[+common/ 分册] / explore）
├── types/                   # 类型声明（puppeteer-core.d.ts 等）
├── userscript/              # 用户脚本引擎
│   ├── main/                # 入口（index.js）与生命周期编排（lifecycle.js）
│   ├── core/                # 基础设施（LRU 缓存 / 错误处理 / Trie / 虚拟 DOM / 页面模式）
│   ├── translation-core/    # 翻译核心（词典管理 / 元素翻译 / 部分匹配 / 性能监控）
│   ├── page-monitor/        # 页面监控（DOM / 路径监听）
│   ├── ui/                  # 配置面板（configUI/）与样式分片
│   ├── config/              # 全局配置与配置分片
│   ├── versionChecker/ + updateNotification/  # 版本检查与更新通知
│   └── version.js           # 版本信息（单一版本源）
├── utils/                   # 双端共用工具（string/、tools/ 分片）
└── proxy.ts                 # 安全响应头（Next 16 取代 middleware）
prototype/                   # 设计系统与高保真原型（单文件自包含 HTML）
scripts/                     # 构建依赖图、行数门禁、版本一致性、词典采集工具链
scripts/build/               # 用户脚本构建器（入口 src/userscript/main/index.js）
server/collect-service/      # 独立采集服务（自托管 Node 服务）
build/                       # 用户脚本构建产物（纳入版本控制）
tests/                       # 单测（node --test）、integration/、helpers/
docs/                        # 项目规范文档（唯一权威正文，入口 docs/README.md）
```

## 参与开发

```bash
git clone https://github.com/sutchan/GitHub_Chinese.git
cd GitHub_Chinese
npm ci
npm test        # lint → 长度门禁 → 构建 → 单测（含产物冒烟）
```

贡献流程、提交规范与审查要求见 [CONTRIBUTING.md](CONTRIBUTING.md)，社区行为规范见 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

### 开发命令

| 命令 | 说明 |
|------|------|
| `npm run build` / `build:web` | 构建 Next.js 采集工作台 |
| `npm run build:userscript` | 构建用户脚本 → `build/GitHub_zh-cn.user.js`（须纳入版本控制） |
| `npm run dev` | 启动 Next.js 采集工作台 |
| `npm run lint` / `lint:fix` | 代码检查 / 自动修复 |
| `npm run lint:length` | 单文件行数门禁（≤ 200 行） |
| `npm run lint:dict` / `lint:i18n` | 词典结构校验 / 翻译抽样回归 |
| `npm run format` / `format:check` | 代码格式化 / 格式校验 |
| `npm test` | 完整流水线：lint → 长度门禁 → 工作台构建 → 单测 |
| `npm run dict:collect -- <文件>` | 采集文本文件中的待翻译词条 |

## 相关链接

| 资源 | 链接 |
|------|------|
| 安装（最新产物） | [build/GitHub_zh-cn.user.js](https://github.com/sutchan/GitHub_Chinese/raw/refs/heads/main/build/GitHub_zh-cn.user.js) |
| 版本记录 | [CHANGELOG.md](CHANGELOG.md) · [Releases](https://github.com/sutchan/GitHub_Chinese/releases) |
| 问题反馈 | [Issues](https://github.com/sutchan/GitHub_Chinese/issues) · [Bug 模板](.github/ISSUE_TEMPLATE/bug_report.md) |
| 功能建议 | [Feature 模板](.github/ISSUE_TEMPLATE/feature_request.md) |
| 安全漏洞 | [.github/SECURITY.md](.github/SECURITY.md)（请勿公开提交） |
| 支持与联系 | [.github/SUPPORT.md](.github/SUPPORT.md) |
| 文档入口 | [docs/README.md](docs/README.md)（SSOT、术语表、文档地图） |
| 项目概览 | [docs/project.md](docs/project.md) · [docs/architecture.md](docs/architecture.md) |
| 开发规范 | [docs/development.md](docs/development.md) · [docs/coding-style.md](docs/coding-style.md) |
| 仓库页 SEO/GEO 方案 | [docs/seo-geo.md](docs/seo-geo.md) |
| AI 可读摘要 | [llms.txt](llms.txt) |

## 许可证

[GNU General Public License v2.0](LICENSE)。分发衍生物需保留同一许可并公开源码。

<sub>关键词：GitHub 汉化 · GitHub 中文化 · GitHub 简体中文 · GitHub 界面翻译 · GitHub 中文化插件 · Tampermonkey 用户脚本 · GitHub Chinese · GitHub localization · userscript</sub>
