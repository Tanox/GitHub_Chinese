# API 接口文档

> 版本：**v1.13.36** ｜ 版本权威源：`src/userscript/version.js`
> 本文件是工作台与自托管采集服务 **HTTP API 契约的唯一权威正文**；机器可读契约见 [openapi.yaml](./openapi.yaml)（OpenAPI 3.1）。鉴权 / 限流的环境变量见 [development.md §1.1](./development.md)，自托管服务部署见 [collect-service.md](./collect-service.md)。

## 目录

- [1. 总则](#1-总则)
- [2. SSE 事件协议](#2-sse-事件协议)
- [3. POST /api/collect](#3-post-apicollect)
- [4. POST /api/batch-collect](#4-post-apibatch-collect)
- [5. GET /api/dictionary/suggest](#5-get-apidictionarysuggest)
- [6. 自托管采集服务接口](#6-自托管采集服务接口)
- [7. 错误码总表](#7-错误码总表)
- [8. 调用示例](#8-调用示例)
- [9. OpenAPI 契约的维护](#9-openapi-契约的维护)

---

## 1. 总则

| 项 | 约定 |
|----|------|
| 运行时 | 全部路由声明 `runtime = 'nodejs'`（依赖 `child_process` / 文件系统 / 可选浏览器） |
| 请求体 | `application/json`；上限 **1 MiB**（`MAX_COLLECT_BODY_BYTES`），超限返回 `413` |
| 成功响应（采集类） | `text/event-stream`（SSE 流式，见 §2） |
| 成功响应（词典建议） | `application/json` |
| 错误响应 | `application/json`，结构 `{ "error": "<中文消息>", "code?": <CollectErrorCode> }` |
| 鉴权 | 默认开放（仅限流）；配置 `COLLECT_API_TOKEN` 后要求 `Authorization: Bearer <token>`，恒定时间比对 |
| 限流 | 每 IP 固定窗口，默认 60s / 30 次（`COLLECT_RATE_LIMIT` / `COLLECT_RATE_WINDOW_MS`）；超限 `429` + `Retry-After`；限流先于鉴权执行（失败令牌同样计入配额） |
| 代理分流 | 配置 `COLLECT_SERVICE_URL` 后，采集请求代理至自托管服务并透传其 SSE 流；代理不可用时自动回退本地采集（对调用方透明） |

**通用错误响应**：

| 状态码 | 触发条件 |
|--------|---------|
| `400` | 请求体不是合法 JSON / 缺少必填字段 / 字段非法 |
| `401` | 已配置 `COLLECT_API_TOKEN` 且缺少或错误 Bearer 令牌 |
| `413` | 请求体超过 1 MiB |
| `429` | 触发每 IP 限流（响应头含 `Retry-After`，单位秒） |

---

## 2. SSE 事件协议

采集类接口成功响应为 `text/event-stream`，每帧格式 `data: <JSON>\n\n`，事件结构（`CollectEvent`，定义于 `src/lib/collector-logic.ts`）：

```json
{
  "type": "log | error | progress | done | term",
  "message": "可选的文本消息",
  "data": { },
  "code": 2001
}
```

| 事件类型 | 含义 | 关键字段 |
|---------|------|---------|
| `log` | 过程日志（清洗进度、单页抓取结果等） | `message` |
| `term` | 结构化词条事件（前后端解耦，T27） | `data`（词条对象） |
| `progress` | 进度 | `data.type`: `fetch`（含 `current` / `total` / `url`）或 `analyze`；`data.percent` |
| `error` | 错误（单页失败不中断整批） | `message` + `code`（见 §7）；子进程类错误由前端渲染 `E<code>` 徽标 |
| `done` | 流结束 | `code` 为清洗子进程**退出码**（语义与错误码不同） |

- **心跳**：每 15s 发送注释帧 `: ping\n\n`，防止代理缓冲超时断连（客户端可忽略）。
- **取消**：客户端断开（`AbortController.abort()` 或关闭连接）即取消采集，服务端释放浏览器槽位并删除临时文件。
- **异常兜底**：流异常时下发一条 `{type:'error', message:'采集过程发生错误，请稍后重试'}` 后关闭，不暴露内部路径与堆栈。

---

## 3. POST /api/collect

文本粘贴采集通道：将用户归集的原始文本交由词典清洗子进程。

| 项 | 值 |
|----|-----|
| 请求体 | `{ "data": "<粘贴文本>" }`，`data` 必须为非空字符串 |
| 成功响应 | `200` SSE 流（§2） |
| 处理链 | `processRawData`（`src/lib/collector-core.js`）→ 临时文件 → `spawn scripts/collect-dict.cjs`（清洗）→ SSE 回传 |

**错误示例**：

```json
// 400：缺 data / 非字符串 / 空串
{ "error": "没有提供数据" }
// 400：body 非法
{ "error": "请求体不是合法的 JSON" }
```

---

## 4. POST /api/batch-collect

批量 URL 采集通道：Headless 抓取每个页面的可见 UI 文本后清洗。

| 项 | 值 |
|----|-----|
| 请求体 | `{ "urls": ["https://github.com/..."], "cookies"?: [{ "name","value","domain?","path?" }] }` |
| URL 上限 | **20 个**（`MAX_COLLECT_URLS`，校验与执行共用同一上限，T27） |
| cookies（T18） | 可选登录态 cookie 数组，抓取需鉴权的私有页；非数组则忽略 |
| 成功响应 | `200` SSE 流（§2） |
| 处理链 | `extractUrls` 校验 → `guardUrl` SSRF 校验（逐 URL，非法发 `INVALID_URL` 事件）→ 浏览器信号量（并发 2）→ `collectBatch`（组内页并发 ≤ 3）→ 清洗 → SSE |

约束：仅 `http(s)` 协议；拒绝本机 / 内网 / 链路本地 / 云元数据地址（SSRF 防御）。依赖 `puppeteer-core` + 系统 Chrome / Edge——**serverless 无浏览器环境必须配置 `COLLECT_SERVICE_URL`** 代理到自托管服务，否则返回 `MISSING_DEPENDENCY`。

---

## 5. GET /api/dictionary/suggest

词典助手（T21）的翻译建议接口：翻译记忆优先，可选 LLM 增强。

| 项 | 值 |
|----|-----|
| 查询参数 | `term`（必填，trim 后非空，≤ 200 字符） |
| 成功响应 | `200` `application/json` |

**响应结构**：

```json
{
  "term": "Pull request",
  "llmEnabled": false,
  "suggestion": "拉取请求",
  "source": "memory-exact",
  "confidence": 0.95
}
```

| 字段 | 说明 |
|------|------|
| `suggestion` | 建议译文；无建议时为 `null`（待翻译占位词条不参与建议） |
| `source` | 命中来源：`memory-exact`（精确）/ `memory-ci`（大小写不敏感）/ `memory-composed`（多词组合）/ `llm`（LLM 生成）/ `none`（无匹配）/ `empty`（空词条） |
| `confidence` | 置信度：精确 `0.95` > LLM `0.8` > 组合 `0.6`；无匹配 `0` |
| `llmEnabled` | 服务端是否配置 `GHZH_LLM_KEY`；无密钥或 LLM 失败均降级为纯翻译记忆 |

---

## 6. 自托管采集服务接口

`server/collect-service` 暴露与工作台**同契约**的采集接口（复用同一处理链，前端无需区分来源）：

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| `POST` | `/api/collect` | `COLLECT_SERVICE_TOKEN`（若配置） | 同 §3 |
| `POST` | `/api/batch-collect` | 同上 | 同 §4 |
| `GET` | `/health` | **始终免鉴权** | 存活探测，返回 `{ "ok": true }` |

部署、环境变量与两层鉴权说明见 [collect-service.md](./collect-service.md)。

---

## 7. 错误码总表

SSE `error` 事件的 `code` 取值（`CollectErrorCode`，定义于 `src/lib/collect-codes.js`，已冻结且取值唯一）：

| 错误码 | 名称 | 含义 | 典型处理 |
|--------|------|------|---------|
| `1001` | `MISSING_DEPENDENCY` | `puppeteer-core` 未安装或系统无 Chrome / Edge | 本地 `npm i`；serverless 配置采集服务 |
| `2001` | `FETCH_FAILED` | 单个 URL 抓取失败 | 查看日志；单页失败不中断整批 |
| `2002` | `SUBPROCESS_FAILED` | 词典清洗子进程失败 | 检查临时文件目录与 Node 版本 |
| `2003` | `BROWSER_LAUNCH_FAILED` | 浏览器进程启动异常（依赖齐全） | 核对浏览器版本 / `PUPPETEER_EXECUTABLE_PATH` |
| `3001` | `INPUT_INVALID` | 输入非法（空文本 / 无有效 URL） | 检查请求体 |
| `3002` | `INVALID_URL` | URL 被安全策略拒绝（非 http(s) / 内网 / 元数据地址） | 改用合法公网 URL |
| `9000` | `UNKNOWN` | 未分类错误 | 查看服务端日志 |

HTTP 层错误码（`400` / `401` / `413` / `429`）见 §1 通用错误响应。

---

## 8. 调用示例

### 8.1 curl 消费 SSE 流

```bash
# 文本采集
curl -N -X POST http://localhost:3000/api/collect \
  -H 'Content-Type: application/json' \
  -d '{"data":"Repository Issues Pull request"}'

# 批量 URL 采集（带登录态 cookie）
curl -N -X POST http://localhost:3000/api/batch-collect \
  -H 'Content-Type: application/json' \
  -d '{"urls":["https://github.com/features"],"cookies":[{"name":"user_session","value":"<token>","domain":".github.com"}]}'

# 已配置令牌时追加 -H 'Authorization: Bearer <COLLECT_API_TOKEN>'
```

### 8.2 浏览器端流解析（与 `src/hooks/useCollector.ts` 一致）

```javascript
const resp = await fetch('/api/batch-collect', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ urls }),
  signal: controller.signal, // 取消旧请求，断开即取消服务端采集
});
const reader = resp.body.getReader();
const decoder = new TextDecoder();
let buffer = '';
for (;;) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const frames = buffer.split('\n\n');
  buffer = frames.pop() ?? '';
  for (const frame of frames) {
    const line = frame.split('\n').find((l) => l.startsWith('data: '));
    if (line) handleEvent(JSON.parse(line.slice(6))); // CollectEvent
  }
}
```

### 8.3 词典建议

```bash
curl 'http://localhost:3000/api/dictionary/suggest?term=Pull%20request'
```

---

## 9. OpenAPI 契约的维护

- 机器可读契约：[`openapi.yaml`](./openapi.yaml)（OpenAPI 3.1），与本文同步维护。
- **改动任一路由的路径 / 方法 / 请求体 / 响应结构时，必须同步修改 `openapi.yaml` 与本文件**（对应 [docs/README.md §6](./README.md) 的文档同步义务）。
- 契约与代码的自动一致性校验为待办项，见 [tasks.md](./tasks.md)（O-3）。
