# 仓库页 SEO / GEO 优化方案

最后更新：2026-12-07 · 适用范围：`github.com/sutchan/GitHub_Chinese` 的仓库主页、README、Topics、Release、Wiki 与社交预览图

> **术语**：SEO = 搜索引擎优化（Google / Bing / 百度对 `github.com` 页面的收录与排名）；GEO = 生成式引擎优化（ChatGPT / 豆包 / Perplexity / Copilot 等 AI 引擎理解、引用并复述本项目的能力）。
> **本文是这套优化的唯一权威正文**；README 与仓库设置只执行，不另立规则。

## 1. 目标与判断标准

优化的目标不是"堆关键词"，而是让**同一份内容**同时满足三类读者的检索意图：

| 读者 | 真实检索 | 优化后应发生什么 |
|------|----------|------------------|
| 普通中文用户 | "github 汉化"、"github 中文界面 怎么设置"、"github 翻译成中文" | 在 GitHub 站内与外部搜索里，能落到本仓库并 30 秒内完成安装 |
| 脚本 / 扩展用户 | "github 汉化脚本"、"tampermonkey github chinese"、"userscript 翻译 github" | 从 Topics 与 README 明确知道这是用户脚本、需要 Tampermonkey |
| AI 引擎 | "有没有把 GitHub 界面改成中文的工具"、"GitHub 中文化 开源项目" | 能准确复述项目定位、安装方式、许可与限制，并引用本仓库 |

判断标准全部可验证，见 §7。

## 2. 检索意图与关键词矩阵

关键词必须出现在**它最有语义的位置**，而不是全页重复。下表是落点约定，后续任何改动都按此对齐。

| 意图簇 | 核心关键词（中） | 核心关键词（英） | 主要落点 |
|--------|------------------|------------------|----------|
| 产品是什么 | GitHub 汉化、GitHub 中文化、GitHub 中文界面、GitHub 简体中文 | GitHub Chinese、GitHub Chinese UI、GitHub localization | 仓库名 / description / README 首段 H1 下方第一句 |
| 交付形态 | 用户脚本、油猴脚本、Tampermonkey 脚本 | userscript、Tampermonkey、Greasemonkey | description、Topics、README「安装」 |
| 能力范围 | GitHub 翻译、界面翻译、本地词典翻译 | translate GitHub UI、UI translation、offline dictionary | README「核心功能」表 |
| 使用场景 | 不改布局、不联网、不卡顿、支持 Issues / PR | no layout break、offline、performance | README「常见问题」与功能表 |
| 身份与合规 | 开源、GPL-2.0、贡献指南 | open source、GPL-2.0、contributing | LICENSE、CONTRIBUTING、README 末尾 |

**避免**：把「GitHub 加速」「GitHub 镜像」「GitHub 客户端」这类与项目无关的高热词塞进 Topics——会拉低主题相关性，也误导读者。

## 3. 基线快照（优化前，2026-12-07 实测）

数据来源：GitHub REST `search/repositories`（`repo:sutchan/GitHub_Chinese`）、`list_releases`、仓库根目录文件清单、README 全文。

| 项 | 优化前状态 | 判定 |
|----|------------|------|
| 可见性 | public | 可被索引，SEO 有意义 |
| 仓库名 | `GitHub_Chinese`（下划线） | 可用；下划线在部分搜索分词中不如连字符稳定 |
| description | 含 emoji 的一句话，覆盖「简体中文 / 用户脚本 / 本地词典 / 页面范围 / 工作台」 | 内容合格，但缺英文关键词与「开源」属性 |
| Topics | 13 个：browser-extension / chinese / github / github-translation / greasemonkey / i18n / javascript / localization / tampermonkey / translation / userscript / web / zh-cn | 偏「技术标签」，缺检索型长尾（如 `github-chinese`、`chinese-translation`、`github-ui`） |
| 社交预览图 | 未确认（GitHub 无 API 可查，需网页核对） | 大概率是默认灰图 |
| Wiki | `has_wiki: false` | **关闭**，长尾内容无处承载 |
| Discussions | `has_discussions: false` | 关闭（非必需，但影响社区信号） |
| Release | 7 条：3 条无说明，4 条只有一行 `Full Changelog`，且链接指向旧仓库 `sutchan/GitHub_i18n` | **失效链接 + 空内容**，是页面质量硬伤 |
| Latest Release | v1.9.5（2026-05-01），与当前版本 1.13.35 脱节 | 版本信号陈旧 |
| README | 156 行：有简介 / 功能 / 安装 / 结构 / 命令 / 文档表 | **缺**目录、事实卡、使用示例、FAQ、截图、关键词段、贡献者/许可入口的完整闭环 |
| 社区健康文件 | LICENSE（GPL-2.0）、CONTRIBUTING、.github/SECURITY、SUPPORT、Issue/PR 模板、CODEOWNERS 均有 | **缺** `CODE_OF_CONDUCT.md` 独立文件 |
| Stars / Forks | 7 / 0 | 社交证明弱（非本次能直接改变，但结构化内容有助于转化） |

### 3.1 站内搜索基线（2026-12-07，GitHub REST `search/repositories`）

| 查询 | 结果总数 | 本项目是否命中 | 位次 |
|------|----------|----------------|------|
| `github 汉化` | 261 | 否（前 10 无） | — |
| `github 中文化 脚本` | 9 | 否（前 10 无） | — |
| `github chinese translation userscript`（best match） | 12 | 是 | 第 3 |
| 同上，按 stars 排序 | 12 | 是 | 第 5 |
| `topic:github-translation` | 4 | 是 | 第 2 |
| `translate github ui to chinese` | 1 | 否 | — |

**结论（决定策略）**：「github 汉化」这类头部词长期被 4 万星的 `maboloshi/github-chinese` 等竞品占据，本项目 7 星，短期不可能靠 star 权重进前 10。可行的路径是**长尾词 + 主题页 + AI 引用**：把 `topic:github-translation` 这类小池子做深（当前已第 2），让 description / Topics / README 覆盖「离线」「不破坏布局」「Next.js 工作台」等差异化长尾，用 GEO 争取被 AI 直接推荐。

### 3.2 站点域名与索引一致性（2026-12-08 实测）

仓库 owner 已由 `Tanox` 变更为 `sutchan`（同一 repo id `1066105048`，旧名靠 301 重定向）。这直接改变了所有绝对地址，其中最简单的误判出现在 GitHub Pages：

| 项 | 实测结果 | 判定 |
|----|----------|------|
| Pages 自定义域名 | `github.ewuse.com`（`https_pages: false`、`build_type: workflow`、`has_wiki` 无关） | 配置仍在，但 `github.ewuse.com` 的 DNS **A/CNAME 记录不存在**，域名不可解析 |
| `https://sutchan.github.io/GitHub_Chinese/` | 301 → `http://github.ewuse.com/` | 因自定义域名生效，默认域被强制跳转到不可达地址 |
| `https://tanox.github.io/GitHub_Chinese/` | 404 | 旧用户名域已失效，代码里的兜底值直接死链 |
| `NEXT_PUBLIC_SITE_URL` 兜底值 | 原为 `https://tanox.github.io/GitHub_Chinese`（`layout.tsx` / `robots.ts` / `sitemap.ts` 三处） | `metadataBase`、`sitemap.xml`、`robots.txt` 全部指向 404 域，**搜索引擎抓到的是死网页** |
| 代码内兜底现状 | 已改为 `https://github.ewuse.com` | 与 Pages 唯一的 canonical 配置一致；域名 DNS 修好后无需再改代码 |

**结论与动作**：Pages 站点当前整体不可访问，`sitemap.xml` / `robots.txt` / OG 绝对地址均无法被爬虫取得，属于「元信息不准确」的硬伤，已修正三处代码与 `development.md` 的环境变量示例。**域名解析需在 `ewuse.com` 的 DNS 后台补一条 `github` 子域 CNAME（指向 `sutchan.github.io`）**，或删除 Pages 自定义域名退回 `https://sutchan.github.io/GitHub_Chinese`；两者都会立刻恢复索引入口，属站点设置动作，登记为 SEO-4 待办。

## 4. 实施清单（三层）

### 4.1 A 层：仓库内文件（版本控制，可回滚）

| # | 动作 | 文件 | 目的 |
|---|------|------|------|
| A1 | README 重构：TOC、事实卡、功能表、安装、**使用示例**、**FAQ**、相关链接、配图 | `README.md` | 覆盖检索意图、提升停留与转化、给 AI 可引用的结构化事实 |
| A2 | 新增行为准则 | `CODE_OF_CONDUCT.md` | GitHub 社区健康档案完整；Contributor Covenant 2.1 中文版 |
| A3 | CONTRIBUTING 交叉链接行为准则与支持渠道 | `CONTRIBUTING.md` | 入口闭环 |
| A4 | 项目事实卡（供 AI 与人工快速读取的结构化摘要） | `llms.txt` | GEO：AI 引擎常直接抓取仓库根的 `llms.txt` |
| A5 | 社交预览图与 README 配图（1280×640，≤1 MB） | `docs/assets/` | 分享卡片、搜索结果缩略图、README 视觉锚点 |
| A6 | Release 说明模板与历史补全文案 | `docs/releases/` | 版本事实可引用，替换失效的旧仓库链接 |

### 4.2 B 层：仓库设置（需 GitHub 网页或 REST，无法靠 `git push` 完成）

| # | 动作 | 当前位置 | 验收 |
|---|------|----------|------|
| B1 | 改写 description（中文意图 + 英文关键词 + 开源属性，≤350 字符） | 仓库首页 About | 首屏可见完整句、含 "userscript" 与 "简体中文" |
| B2 | Topics 增补到 15–20 个，覆盖检索型长尾 | About 齿轮 → Topics | `github.com/topics/userscript` 等页面能反查到本仓库 |
| B3 | 上传社交预览图（1280×640） | Settings → Social preview | 分享链接出现自定义卡片 |
| B4 | 启用 Wiki 并写首页（安装 / 常见问题 / 词典贡献） | Settings → Features → Wikis | `has_wiki: true`，Wiki 首页可访问 |
| B5 | （可选）启用 Discussions | Settings → Features | `has_discussions: true` |

> **API 能力说明**：本仓库可用的 GitHub 连接器只覆盖代码/Issue/PR/Release 读取，**不提供**仓库设置、Release 写入、Wiki 写入接口；B 层与 C 层部分动作必须在网页端执行，或用带 `repo` 权限的 token 调 REST（`PATCH /repos/{owner}/{repo}`、`PUT /repos/{owner}/{repo}/topics`）。
>
> **执行状态（2026-12-07）**：B1（description）与 B2（Topics）、B4 的开关（`has_wiki`）已通过 REST 完成；B4 的首个 Wiki 页面、B3 的社交预览图上传需要网页操作；B5（Discussions）**未启用**——没有持续维护的讨论区反而是负面社区信号，等有需求再开。

### 4.3 C 层：内容分发

| # | 动作 | 说明 |
|---|------|------|
| C1 | 补全 7 条历史 Release 说明：一段「本版做了什么」+ 安装指引 + 变更链接（改指 `sutchan/GitHub_Chinese`）— ✅ 2026-12-08 已用 `PATCH /releases/{id}` 执行 | 消除空说明与失效链接 |
| C2 | 为 v1.13.35 准备结构化 Release 文案（默认存草稿，发版口径不变） | 版本信号与 CHANGELOG 对齐 |
| C3 | Wiki 三页：安装指南 / 常见问题 / 词典与贡献 | 承载长尾检索，减轻 README 负担 |

## 5. README 结构规范（GEO 核心）

AI 引擎抽取内容时偏好「标题即问题、段首即答案、事实可枚举」。因此 README 固定为以下顺序，且每节不超过一屏：

1. **H1** + 一句定位句（含「GitHub 简体中文」「用户脚本」「离线词典」三个关键词，40–80 字）
2. **事实卡**（表格：项目类型 / 支持页面 / 依赖 / 许可 / 版本 / 安装方式）——AI 最容易被这张表说服
3. **目录（TOC）**——长文档必备，同时给爬虫明确结构
4. **核心功能**（表格，能力 + 一句话说明，避免营销形容词）
5. **安装**（三步，含一键安装直链）
6. **使用示例**（真实操作序列 + 结果描述；有图更好）
7. **常见问题（FAQ）**（问句作小标题，答案 2–3 句，直接可引用）
8. **工作原理**（简短，解释为什么离线、为什么不破坏布局）
9. **词典采集工作台 / 参与开发**（面向贡献者）
10. **相关链接**（文档、CHANGELOG、Issues、Releases、许可）
11. **许可证**

硬约束：

- 每个 H2 至少一段 ≤ 5 行的正文；不写"敬请期待"之类空话。
- 所有外部链接必须可访问；失效链接按 [docs/coding-style.md §17](coding-style.md#17-安全红线) 同等对待。
- 图片必须有 `alt`，且 `alt` 写明内容而不是"截图"。
- 版本号只出现在「当前版本」一处，与 `src/userscript/version.js` 一致（`npm run lint:version` 校验）。

## 6. GEO 专项策略

| 策略 | 做法 | 为什么有效 |
|------|------|------------|
| 事实卡 | §5 第 2 项 | AI 抽取短事实时优先命中表格，减少幻觉 |
| 问答化 | FAQ 用真实问句（"GitHub 汉化后样式错乱怎么办？"） | 与用户提示词形态一致，容易被整段引用 |
| 术语单一 | 全站统一「用户脚本 / 词典 / 工作台」，见 `docs/README.md` §4 | 术语漂移会让 AI 判定为不同事物 |
| 可复制命令 | 安装、构建、校验都给出可直接粘贴的命令块 | AI 引用时倾向复制代码块 |
| `llms.txt` | 仓库根放一份 40 行内的结构化摘要（定位 / 能力 / 安装 / 限制 / 链接） | 多家 AI 抓取器已支持该约定；也让模型"一次读全" |
| 版本与时间 | README、CHANGELOG、Release 三处版本一致，带日期 | 新鲜度是排序与引用置信度的信号 |
| 反向链接 | README ↔ docs ↔ Wiki 互链，Wiki 回链 README | 提升站点内链接权重，也便于爬虫遍历 |

**不做**：关键词堆砌、隐藏文本、伪造 star、批量互链。这些在 GitHub 上会被判定为 spam，风险远大于收益。

## 7. 评估方法（可复核）

### 7.1 指标与采集方式

| 指标 | 采集方式 | 优化前 | 目标 |
|------|----------|--------|------|
| description 字符数 / 关键词覆盖 | `search/repositories` 取 `description` | 151 字，缺英文与"开源" | ≤350 字，中英关键词各 ≥2 |
| Topics 数量与相关性 | 同上取 `topics` | 13 个，偏技术标签 | 15–20 个，含 ≥3 个检索型长尾 |
| Wiki / Discussions | 同上取 `has_wiki` / `has_discussions` | false / false | true |
| Release 完整度 | `list_releases` 统计 body 为空或含失效链接的条数 | 7 条中 7 条不合格 | 0 条不合格 |
| README 结构完整度 | 人工核对 §5 的 11 项 | 6/11 | 11/11 |
| README 内部链接可访问率 | 抽查 20 条相对链接 | 未测 | 100% |
| GitHub 站内搜索命中 | `search_repositories` 分别搜 5 组关键词，记录本项目是否进前 10 及位次 | 5 组中命中 2 组（第 3 / 第 2） | 命中 ≥3 组，且 `github-translation` 主题页保持前 3 |
| 外部收录 | Google `site:github.com/sutchan/GitHub_Chinese`；Bing 同 | 待测（收录有延迟） | 有收录且标题/描述正确 |
| AI 复述准确度 | 5 条固定提示词（见 7.2）在 2 个以上 AI 引擎提问，按 4 项事实打分 | 待测 | ≥3 项事实正确的回答占比 ≥ 80% |

### 7.2 AI 复述测试提示词（固定，便于前后对比）

1. 「GitHub 界面怎么改成简体中文？有没有开源方案？」
2. 「GitHub_Chinese 这个项目是做什么的？需要装什么？」
3. 「有没有不联网也能翻译 GitHub 界面的用户脚本？」
4. 「GitHub 中文化脚本支持哪些页面？会不会影响页面布局？」
5. 「GitHub_Chinese 的开源许可证是什么？怎么参与贡献？」

打分项固定为：项目定位、安装方式、能力范围、许可与贡献——各 1 分，答错或缺失记 0。

### 7.3 复核节奏

- **T+0**：改动合并后立即用 `search/repositories` 与 `list_releases` 复核元数据类指标。
- **T+3 天**：清查外部收录（Google / Bing）。
- **T+7 天**：跑 §7.2 的 AI 复述测试，与基线对比，结论写回本文 §8。

## 8. 优化前后对比（2026-12-07 实施后实测，2026-12-08 补 owner 与域名一致性）

| 指标 | 优化前 | 优化后 | 说明 |
|------|--------|--------|------|
| description | 151 字中文单语 | **217 字符**，中英双语 + 开源属性 + 交付形态 | 2026-12-08 复核发现首批 `PATCH /repos` 写入被终端编码破坏：中文全部落成 `?`，因长度恰好仍是 223 字符，长度校验没拦住。已改用 node `fetch` + `charset=utf-8` 重写并逐字核对 |
| Topics | 13 个 | **20 个**（新增 `github-chinese` / `chinese-translation` / `github-ui` / `offline-translation` / `ui-translation` / `browser-userscript` / `userscripts`） | `PUT /repos/.../topics` 生效 |
| Wiki | 关闭 | **已启用**（`has_wiki: true`） | 首个页面需网页端「Create the first page」，之后可 clone `.wiki.git` 批量维护 |
| Release 合格率 | 0 / 7（空说明或失效链接） | **7 / 7** | `PATCH /repos/{owner}/{repo}/releases/{id}` 批量写入「摘要 + 亮点/明细 + 安装与反馈 + 定位句」；回读校验中文完好、0 条 `GitHub_i18n` 链接 |
| README 结构完整度 | 6 / 11 | **11 / 11** | 事实卡 / TOC / 功能表 / 示例 / FAQ / 配图 / 链接表齐全 |
| README 相对链接有效率 | 未测 | **63 条，0 失效** | 脚本扫描 md 相对链接 |
| 站内搜索（best match） | 第 3 / 第 2 | **第 2 / 第 2** | `github chinese translation userscript` 由第 3 升至第 2；`topic:github-translation` 稳居第 2；`github 汉化` 仍在前 10 外（高星竞品占位） |
| 社交预览图 | 默认灰图 | 图已入库 `docs/assets/social-preview.jpg`（1280×640 / 74.9 KB），**待网页上传** | GitHub 无 social preview API：Settings → Social preview → Edit |
| 站点 canonical（Pages） | `https://tanox.github.io/GitHub_Chinese`（已 404） | **`https://github.ewuse.com`**（Pages 唯一 canonical 配置） | `layout.tsx` / `robots.ts` / `sitemap.ts` 兜底值统一；域名 DNS 未解析，站点恢复可达前 sitemap 仍不可抓（见 §3.2 与 SEO-4） |
| 全仓旧 owner 引用 | 75 处 / 23 文件指向 `Tanox` | **1 处**（仅 CHANGELOG 历史条目，按规范不改） | README / llms.txt / Releases / Wiki / package.json / 脚本头模板 / `scriptUrl` 全部改为 `sutchan`，产物重建 |
| AI 复述准确度 | 未测 | T+7 待测 | 用 §7.2 的 5 条固定提示词，按 4 项事实打分 |

**结论**：可自动化的一项已全部落地（description / topics / wiki 开关 / Release 正文 / 文档与配图）。剩余三项全部卡在平台不提供写接口或域名侧配置：Wiki 首建（GitHub 需网页端创建首页面后才初始化 `.wiki.git`）、社交预览图（无 API）、Pages 自定义域名 `github.ewuse.com` 的 DNS 解析（见 §3.2 与 SEO-4）。文案与素材均已就绪。

## 9. 风险与边界

- **仓库改名**：改成 `github-chinese` 对搜索分词略好，但会波及 raw 安装链接、`@updateURL`、badge、7 条 Release 链接与全部文档引用。GitHub 会做 301 重定向，但仍可能打断旧安装的自动更新。当前判断：**收益小于风险，暂不改名**，改用 description 与 Topics 补足关键词。若要改，须单独评估并同步全仓替换。
- **发版**：本方案不改变现有口径——CI 全绿且功能完整才 bump 版本、发 Release。C2 只准备文案。
- **Wiki 与 README 重复**：Wiki 只放「安装排错 / FAQ 长尾 / 词典贡献细则」，README 保留精简版并链接过去，避免内容重复稀释。
