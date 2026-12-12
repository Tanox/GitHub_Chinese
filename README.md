# GitHub Chinese 简体中文

把 GitHub 全站界面一键变成简体中文的浏览器用户脚本——**本地词典、离线翻译、不改动页面布局**。

[![License: GPL-2.0](https://img.shields.io/github/license/sutchan/GitHub_Chinese?color=blue)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/sutchan/GitHub_Chinese?display_name=tag&color=green)](https://github.com/sutchan/GitHub_Chinese/releases)
[![Stars](https://img.shields.io/github/stars/sutchan/GitHub_Chinese?color=yellow)](https://github.com/sutchan/GitHub_Chinese/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/sutchan/GitHub_Chinese)](https://github.com/sutchan/GitHub_Chinese/commits/main)

![GitHub Chinese 简体中文：GitHub 全站界面，一键汉化](docs/assets/social-preview.jpg)

> 当前版本：**v1.17.2**（版本单一来源：`src/userscript/version.js`）

## 功能概览

| 能力 | 说明 |
|------|------|
| 即时汉化 | 页面加载后自动翻译，无网络往返；切换页面与懒加载内容同样生效 |
| 覆盖全面 | 仓库、Issues、Pull Request、设置、通知、Codespaces、Explore、Wiki、Actions、Projects、`docs.github.com` |
| 正文补译 | README / 文件页 / Wiki 的术语级替换，跳过代码块、行内代码与链接地址，可开关 |
| 部分匹配 | 基于 Trie 的句内词汇替换，可开关；超过 120 字符的长句不做部分匹配，避免误伤 |
| 不破坏布局 | 只改写元素自身文本节点，不摘除 / 回插任何元素，React 页面不会因结构变动而卡住 |
| 动态内容 | MutationObserver 监听增量渲染，SPA 路由切换后自动重建翻译范围 |
| 性能可控 | LRU 缓存 + 虚拟 DOM 内容指纹 + 批处理 + 节流；容器节点不计算指纹 |
| 配置面板 | 右下角可拖动浮动按钮，调整部分匹配、页面内容翻译、虚拟 DOM 等开关，并查看耗时 / 命中率 |
| 离线运行 | 词典内置脚本，翻译过程不联网、不上传页面内容；仅「检查新版本」访问 `raw.githubusercontent.com` |

- **项目类型**：浏览器用户脚本（Tampermonkey / Violentmonkey / Greasemonkey）
- **翻译方式**：内置本地词典（628 条界面词条）+ Trie 部分匹配
- **运行时依赖**：无，只需浏览器 + 脚本管理器
- **技术栈**：JavaScript (ES Modules) + 原生 DOM；另附 Next.js 16 词典采集工作台
- **许可证**：[GPL-2.0](LICENSE)

## 安装（三步）

1. **安装脚本管理器**：Chrome / Edge / Firefox / Safari 任选 [Tampermonkey](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo) 等管理器。
2. **安装脚本**：点击 **[一键安装](https://github.com/sutchan/GitHub_Chinese/raw/refs/heads/main/build/GitHub_zh-cn.user.js)**，在管理器中确认「安装」。安装地址指向仓库内构建产物，因此 `build/GitHub_zh-cn.user.js` 必须纳入版本控制；只改 `src/` 需重新构建才会生效。
3. **刷新 GitHub**：打开任意 GitHub 页面即为中文。右下角浮动按钮可打开配置面板，也可通过管理器菜单使用「打开配置面板」「立即翻译页面」。

## 工作原理

1. **词典查表**：初始化时合并 8 个分册（628 条词条），构建哈希表与 Trie；查询顺序为「精确命中 → 大小写不敏感 → 部分匹配」。
2. **元素选择**：只挑「自身直接文本节点且可见」的元素，跳过 `markdown-body` / `blob-code` / 编辑器等内容型容器，避免把用户内容当界面文案。
3. **正文补译**：单独遍历 `.markdown-body` 文本节点，跳过 `pre` / `code` / 高亮片段与链接地址，逐节点走同一份词典；已处理节点记入 `WeakSet`，DOM 更新只补新内容。
4. **原地改写与增量维护**：直接改文本节点 `nodeValue`，不移动、不摘除、不重排；页面监控监听 DOM 与路径变化，按阈值触发增量翻译，已翻译节点写入内容指纹缓存，内容未变则跳过。

## 常见问题

**安装后还是英文？** 先确认脚本已启用，再硬刷新（`Ctrl+F5`）。脚本以 `document-idle` 注入，首次加载可能晚 1–2 秒。非 `github.com` / `docs.github.com`（如自建 GitHub Enterprise）不会运行。

**翻译会不会拖慢 GitHub？** 不做全页扫描。候选元素只按「直接文本子节点」判定，容器跳过内容指纹，长文本不做部分匹配；基准测试在 6000+ 节点、4500 候选元素的页面上约 1.3 秒完成首轮翻译（jsdom，见 `tests/element-translator.test.mjs`）。

**和浏览器整页翻译有什么区别？** 整页机器翻译会把代码块、仓库名、分支名一起改写；本项目是术语级替换，只动界面文案与正文命中的词条，代码与链接地址保持原样，结果稳定可预期。

**README 正文会被整段翻译吗？** 不会。正文补译沿用本地词典与「120 字符以上只做精确匹配」上限，只有命中词条的片段替换，长英文句子保持原句，呈中英混排；不需要时可在面板关闭「翻译页面内容」。

**支持私有仓库与 Enterprise 吗？** 私有仓库界面同样翻译（词典在浏览器本地运行，不依赖仓库权限）；**自建 GitHub Enterprise 域名不支持**，脚本 `@match` 只覆盖 `github.com` 与 `docs.github.com`。

**升级后收不到更新？** 旧版本文件名为 `GitHub_i18n.user.js`，其 `@updateURL` 指向旧路径，重命名后无法自动更新。请按「一键安装」重新安装新脚本（`GitHub_zh-cn.user.js`），之后即可正常自动更新。

**想补词条或修正翻译？** 词典按分册放在 `src/dictionaries/`（清单见 `registry.js`），键保持页面原文、值为简体中文。改完跑 `npm run lint:dict` 与 `npm run lint:i18n`，按 [CONTRIBUTING.md](.github/CONTRIBUTING.md) 提 PR；也可直接开 Issue 贴出原文与期望译法。

**可以商用或二次分发吗？** 可以，但须遵守 [GPL-2.0](LICENSE)：分发衍生物需保留同样许可并公开源码。

## 词典采集工作台

仓库附带一个基于 Next.js 16 的本地采集工作台，用于从 GitHub 原生界面抓取 UI 词条并沉淀为词典；它不参与用户脚本运行，只是词条生产线。

```bash
npm ci
npm run dev     # http://localhost:3000
```

能力：探针脚本一键复制 → 文本粘贴 / 批量 URL 采集 → SSE 实时日志与进度 → 词条预览 → 导出 JSON。采集清洗由 `scripts/collect-dict.cjs` 完成，与用户脚本共享同一份词典数据。

- **浏览器依赖**：批量 URL 采集依赖可选依赖 `puppeteer-core` 与系统已安装的 Chrome / Edge；未满足时返回明确提示，其余功能不受影响。
- **独立采集服务（W5 解耦）**：生产环境（EdgeOne / Vercel 等 serverless）无法运行无头浏览器，可将采集引擎抽离为自托管 Node 服务（`npm run collect-service`，监听 `COLLECT_SERVICE_PORT`，默认 8787）；配置 `COLLECT_SERVICE_URL` 后由 `src/lib/collect-service-client.js` 代理并透传 SSE，未配置时退回本地采集逻辑。
- **令牌鉴权（公网必配）**：采集服务默认无鉴权，仅适用本机 / 内网。公网部署须在**两端配置同一个密钥**——服务侧 `COLLECT_SERVICE_TOKEN` 对 `/api/*` 强制校验 `Authorization: Bearer <token>`（恒定时间比对，`/health` 放行），应用侧设同名变量；只配一边会导致 401 或鉴权形同虚设。
- **API 限流与 IP 头信任**：接口默认按客户端 IP 限流（60s 30 次，`COLLECT_RATE_LIMIT` / `COLLECT_RATE_WINDOW_MS` 可调）。代理头在直达链路上可伪造，限流默认不读取任何代理头；部署在 Cloudflare / EdgeOne / Nginx 之后时，须显式设置 `COLLECT_TRUSTED_IP_HEADER` 为边缘保证覆写的头，才按真实 IP 分桶。

## 项目结构

```
src/
├── app/                     # 词典采集工作台（Next.js 16 App Router）
│   ├── api/                 # collect / batch-collect（SSE）+ dictionary/suggest（JSON）
│   ├── overview|coverage|dictionary/   # 指标 / 覆盖率看板 / 词典助手 + 词库管理台
│   └── styles/              # 工作台模块化 CSS
├── components/              # 工作台组件（服务端外壳 + 'use client' 客户端岛）
├── hooks/                   # 工作台状态 Hook（useCollector 等）
├── lib/                     # 工作台服务端逻辑（采集核心 / 鉴权限流 / SSE / 指标）
├── dictionaries/            # 翻译词典（registry 分册清单 / common / explore）
├── userscript/              # 用户脚本引擎（main / core / translation-core / page-monitor / ui / config）
├── utils/                   # 双端共用工具
└── proxy.ts                 # 安全响应头（Next 16 取代 middleware）
prototype/                   # 设计系统与高保真原型（单文件自包含 HTML）
scripts/                     # 构建、行数门禁、版本一致性、词典采集工具链
server/collect-service/      # 独立采集服务（自托管 Node 服务）
build/                       # 用户脚本构建产物（纳入版本控制）
tests/                       # 单测（node --test）、integration/、helpers/
docs/                        # 项目规范文档（唯一权威正文，入口 docs/README.md）
```

> `prototype/` 是轻量高保真预览（评审 / 演示用途），仅前端静态资源，不接真实采集后端、不含持久化；`src/app` 才是正式的采集 / 审阅 / 词典沉淀运行环境，改造以工作台为准。直接用浏览器打开 [prototype/prototype.html](prototype/prototype.html) 即可预览。

## 开发命令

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

```bash
git clone https://github.com/sutchan/GitHub_Chinese.git
cd GitHub_Chinese
npm ci
npm test
```

贡献流程、提交规范与审查要求见 [CONTRIBUTING.md](.github/CONTRIBUTING.md)，社区行为规范见 [CODE_OF_CONDUCT.md](.github/CODE_OF_CONDUCT.md)。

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
| 项目概览 / 架构 | [docs/project.md](docs/project.md) · [docs/architecture.md](docs/architecture.md) |
| 开发规范 | [docs/development.md](docs/development.md) · [docs/coding-style.md](docs/coding-style.md) |
| 仓库页 SEO/GEO 方案 | [docs/seo-geo.md](docs/seo-geo.md) |
| AI 可读摘要 | [llms.txt](llms.txt) |

## 许可证

[GNU General Public License v2.0](LICENSE)。分发衍生物需保留同一许可并公开源码。

<sub>关键词：GitHub 汉化 · GitHub 中文化 · GitHub 简体中文 · GitHub 界面翻译 · GitHub 中文化插件 · Tampermonkey 用户脚本 · GitHub Chinese · GitHub localization · userscript</sub>
