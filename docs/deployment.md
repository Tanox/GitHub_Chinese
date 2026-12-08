# 安装部署指南

> 版本：**v1.13.36** ｜ 版本权威源：`src/userscript/version.js`
> 本文件是**安装与多环境部署的唯一权威正文**。环境变量全表见 [development.md §1.1](./development.md)；npm 命令以 `package.json` 的 `scripts` 为准（镜像见 [development.md §2](./development.md)）；自托管采集服务的专属部署见 [collect-service.md](./collect-service.md)；API 验证方法见 [api.md](./api.md)。

## 目录

- [1. 环境依赖清单](#1-环境依赖清单)
- [2. 本地安装与验证](#2-本地安装与验证)
- [3. 部署形态总览（多环境矩阵）](#3-部署形态总览多环境矩阵)
- [4. 本地开发环境](#4-本地开发环境)
- [5. 生产自托管（Node 服务器）](#5-生产自托管node-服务器)
- [6. serverless 部署（EdgeOne / Vercel）](#6-serverless-部署edgeone--vercel)
- [7. GitHub Pages（静态资产站点）](#7-github-pages静态资产站点)
- [8. 用户脚本分发](#8-用户脚本分发)
- [9. 部署后验证清单](#9-部署后验证清单)
- [10. 升级与回滚](#10-升级与回滚)

---

## 1. 环境依赖清单

| 依赖 | 版本要求 | 用途 | 必需性 |
|------|---------|------|--------|
| Node.js | **≥ 22.22.2**（`package.json` `engines`） | 工作台 / 构建工具链 / 采集服务 | 部署工作台或采集服务时必需 |
| npm | 随 Node 22 分发 | 依赖安装与脚本 | 必需 |
| Chrome / Edge | 现代版本（系统安装即可） | 批量 URL 采集的 Headless 内核（`puppeteer-core` 不自带） | 仅采集功能需要 |
| Git | 现代版本 | 源码获取 | 必需 |
| Tampermonkey / Greasemonkey | — | 用户脚本运行环境 | 仅安装用户脚本的用户需要 |

> 浏览器自动探测失败时用 `PUPPETEER_EXECUTABLE_PATH` 显式指定内核路径（经 `src/lib/browser-resolver.js` 解析）。

## 2. 本地安装与验证

```bash
git clone https://github.com/sutchan/GitHub_Chinese.git
cd GitHub_Chinese
npm ci          # 按锁文件安装依赖，并自动安装 Husky 钩子（prepare）
npm test        # 质量流水线：lint → 行数门禁 → 构建 → 单测
```

验证：`npm test` 全绿（lint 0 error / 行数门禁 ≤ 200 行 / Next 构建成功 / 单测全部通过）即安装成功。

## 3. 部署形态总览（多环境矩阵）

| 部署形态 | 工作台页面 | 词典建议 API | 批量采集 API | 适用场景 |
|---------|-----------|-------------|-------------|---------|
| 本地开发（`npm run dev`） | ✅ | ✅ | ✅（需本机浏览器） | 日常开发 / 自用 |
| 生产自托管（`npm run start`） | ✅ | ✅ | ✅（需宿主机浏览器） | 团队 / 个人服务器完整功能 |
| serverless（EdgeOne / Vercel） | ✅ | ✅ | ❌（无浏览器）→ 配置 `COLLECT_SERVICE_URL` 代理后 ✅ | 免运维托管 |
| GitHub Pages | ❌（仅静态仓库文件） | ❌ | ❌ | 文档 / 原型静态预览 |
| 用户脚本（Release 资产） | — | — | — | GitHub 界面汉化（无需部署） |

> 核心约束：**批量 URL 采集必须运行在有 Chrome / Edge 内核的环境**。serverless 运行时无法启动浏览器，必须按 §6 把采集计算代理到自托管采集服务（W5 决议，见 [collect-service.md](./collect-service.md)）。

## 4. 本地开发环境

```bash
npm ci
npm run dev           # http://localhost:3000
```

- 可选：启动独立采集服务联调（默认 :8787）：`npm run collect-service`，再设 `COLLECT_SERVICE_URL=http://localhost:8787`。
- 环境变量写入本地 `.env.local`（**禁止提交**，含令牌与 cookie 等敏感凭据）；全表见 [development.md §1.1](./development.md)。
- 验证：按 §9 清单执行；单测 / 集成测试分别 `npm run test:unit`、`npm run test:integration`。

## 5. 生产自托管（Node 服务器）

```bash
npm ci
npm run build         # Next 构建（TS strict 门禁）
npm run build:userscript
npm run start         # 生产服务（默认 3000 端口，可用 PORT 覆盖）
```

要点：

1. **进程守护**：pm2 / systemd，防止退出；
2. **浏览器内核**：宿主机安装 Chrome / Edge，或设 `PUPPETEER_EXECUTABLE_PATH`；
3. **公网必配**：`COLLECT_API_TOKEN`（工作台 API）与限流配置（见 [development.md §1.1](./development.md)）；
4. **反向代理**：HTTPS 终止；SSE 需关闭代理缓冲（nginx：`proxy_buffering off; proxy_read_timeout 300s;`）；
5. **发布方式**：推 `main` 后 CI 自动构建并创建 GitHub Release（见 [development.md §8](./development.md)）；服务器以 `git pull` + 重启的方式同步版本。

## 6. serverless 部署（EdgeOne / Vercel）

工作台页面、词典建议 API 可直接部署；批量采集按 W5 决议走代理：

1. 按平台常规流程导入仓库并部署（构建命令 `npm run build`，输出 Next 默认产物）；
2. 环境变量面板配置（详见 [collect-service.md §4](./collect-service.md)）：
   - `COLLECT_SERVICE_URL`：自托管采集服务地址（**非空即启用代理**）；
   - `COLLECT_SERVICE_TOKEN`：与服务端**成对配置同一值**；
3. 在具备浏览器的主机上按 [collect-service.md §3](./collect-service.md) 启动采集服务；
4. 验证：工作台发起一次批量采集，Next 日志应见上游透传；服务不可达时自动回退本地并输出「采集服务代理失败，回退本地采集」。

> 限流为单实例内存固定窗口；serverless 多实例计数独立，建议在平台边缘层（WAF / Rate Limiting）叠加限流（见 [optimizations.md](./optimizations.md) O-2）。

## 7. GitHub Pages（静态资产站点）

CI 的 `deploy-pages` 作业在 push `main` 后把**整个仓库作为静态站点**发布到 GitHub Pages：

- 可访问：`prototype/*.html`（原型走查）、`docs/assets/` 配图、仓库文件浏览；
- **不可用**：Next 工作台与全部 API（Pages 无服务端运行时，仓库亦不含构建产物）；
- 用途：设计走查与文档分发，不是工作台的托管形态——完整功能请用 §5 / §6。

## 8. 用户脚本分发

- **正式渠道**：GitHub Release 资产 `build/GitHub_zh-cn.user.js`（CI 自动构建并校验后发布）；
- **安装步骤**见 [user-guide.md §2](./user-guide.md)；
- 产物每版本重建且经 `npm run validate` 校验（存在性 / 体积 / UserScript 元数据 / 版本号 / 语法），发布以 Release 页对应版本为准，勿从仓库直接引用历史提交的产物。

## 9. 部署后验证清单

| # | 验证项 | 方法 | 通过标准 |
|---|--------|------|---------|
| 1 | 页面可达 | 浏览器打开工作台首页 | 五页导航均可渲染 |
| 2 | 词典建议 | `curl '<host>/api/dictionary/suggest?term=Pull%20request'` | `200` 且 `suggestion` 非空或明确 `null` |
| 3 | 文本采集 | §3 的 curl SSE 示例 | 收到 `log/progress/done` 帧 |
| 4 | 批量采集 | §4 的 curl SSE 示例（公网 URL） | 逐 URL `progress` + `done`；无浏览器环境应报 `1001` 或已配置代理后成功 |
| 5 | 鉴权（如配置令牌） | 不带 / 带错 Bearer 请求 | `401`；带正确令牌 `200` |
| 6 | 限流（如调整配置） | 短时间连发超出 `COLLECT_RATE_LIMIT` | `429` + `Retry-After` |
| 7 | 自托管服务（如部署） | `curl https://your-collect-host:8787/health` | `{"ok":true}` |
| 8 | 版本一致性 | 页脚展示 `V<版本>· build <10 位编号>`；产物 `@version` 与 Release 版本一致 | 三处一致 |

## 10. 升级与回滚

- **升级**：拉取新版本 → `npm ci` → `npm run build` → `npm run build:userscript` → 重启服务；版本号与变更见 [CHANGELOG.md](../CHANGELOG.md)。
- **回滚**：`git checkout v<目标版本号>`（Release 均带 tag）→ 重复安装步骤；产物可从对应 Release 页重新下载。
- 升级后必跑 §9 验证清单第 1、8 项；数据库 / 词典数据无独立存储（词典随仓库），无数据迁移步骤。
