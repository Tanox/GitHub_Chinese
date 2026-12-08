# 历史 Release 说明补全文案

用途：7 条历史 Release 的空说明替换为可读内容的**文案源**。2026-12-08 已通过 REST `PATCH /repos/{owner}/{repo}/releases/{id}` 批量写入线上 Release，本文档保持与线上一致，后续改文案可直接复用其中的 body 结构。

**通用尾部**（每条都追加，链接已改为当前仓库）：

```markdown
**安装**：[一键安装 v{{版本}}](https://github.com/sutchan/GitHub_Chinese/releases/tag/v{{版本}})
或直接装最新产物：[GitHub_zh-cn.user.js](https://github.com/sutchan/GitHub_Chinese/raw/refs/heads/main/build/GitHub_zh-cn.user.js)

**反馈**：[Issues](https://github.com/sutchan/GitHub_Chinese/issues) · **变更总表**：[CHANGELOG.md](https://github.com/sutchan/GitHub_Chinese/blob/main/CHANGELOG.md)
```

---

## v1.9.5（2026-05-01）

一句话：引入 Trie 与 LRU 缓存，翻译命中与重复查询都变快的第一版。

### 亮点
- 新增 Trie 树词条匹配与 LRU 缓存模块，长句部分匹配与重复元素查询走内存结构
- 新增 i18n 自动化工具界面，词条采集开始在界面里完成
- 修复构建脚本对 ES6 模块导出的处理，产物不再带 source map 注释

### 变更明细
- 新增：Trie 树、LRU 缓存、i18n 工具界面
- 修复：构建脚本的 ES6 导出处理、source map 注释残留
- 变更：README 安装链接更新为当前产物路径

详见 [CHANGELOG 1.9.5](https://github.com/sutchan/GitHub_Chinese/blob/main/CHANGELOG.md)。

（追加通用尾部）

---

## v1.9.1（2026-05-01）

一句话：统一模块导出方式、修掉 Trie 参数问题的过渡版本。

### 亮点
- 修复 Trie `findAllMatches` 的参数问题，部分匹配不再漏词
- 修复 i18n 模块导出，工具界面可正常加载
- 移除 UMD 导出，只保留 ES 模块，构建链路更简单

### 变更明细
- 修复：Trie 参数、i18n 导出
- 变更：版本号统一、UMD 移除、规范文档更新

详见 [CHANGELOG 1.9.1](https://github.com/sutchan/GitHub_Chinese/blob/main/CHANGELOG.md)。

（追加通用尾部）

---

## v1.8.37（2025-10-20）

一句话：早期迭代版本，当时尚未建立逐版本变更记录。

### 说明
本版本发布时项目还未接入统一的 CHANGELOG 流程，变更细节未逐条归档。如需了解该阶段的能力，请看当前 [CHANGELOG](https://github.com/sutchan/GitHub_Chinese/blob/main/CHANGELOG.md) 中 `1.8.x` 段落与当时的提交记录。

（追加通用尾部）

---

## v1.8.8（2025-10-01）

一句话：项目命名与仓库迁移前的版本。

### 说明
该版本早于仓库更名为 `sutchan/GitHub_Chinese`，安装链接与仓库路径均已变化。变更细节未逐条归档，请以当前 CHANGELOG 与提交历史为准。

（追加通用尾部）

---

## v1.7.7（2025-10-01）

一句话：早期版本，仅保留历史记录。

### 说明
变更细节未归档；如需追溯，请在提交历史中查看 `v1.7.5..v1.7.7` 区间。

（追加通用尾部）

---

## v1.7.5（2025-09-30）

一句话：早期版本，仅保留历史记录。

### 说明
变更细节未归档。当前版本的功能与安装方式请以 [README](https://github.com/sutchan/GitHub_Chinese#readme) 为准。

（追加通用尾部）

---

## First（2025-09-29）

一句话：仓库的第一次发布，项目自此开始。

### 说明
初始骨架：用户脚本入口、基础词典与构建脚本。该 Release 仅作历史起点保留，不建议安装。

**建议安装**：[最新版本](https://github.com/sutchan/GitHub_Chinese/releases/latest)

---

## 执行检查表（2026-12-08 复核通过）

- [x] 7 条 Release 均无空说明
- [x] 无任何 `sutchan/GitHub_i18n` 残留链接
- [x] 每条都有安装链接与反馈入口
- [x] `First` 明确标注"不建议安装"
- [x] 中文经 `GET /releases` 回读校验未被编码破坏（7 条 body 246–851 字符）
