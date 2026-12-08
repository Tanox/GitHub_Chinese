# Release 说明规范与执行稿

本目录存放 GitHub Release 的**可粘贴文案**与写作规范。Release 说明是仓库页的重要对外内容：它既是版本事实源，也是搜索引擎与 AI 引擎最容易抓取的"带日期的一手陈述"。

## 1. 写作规范

每条 Release 说明固定为以下五段，顺序不变：

1. **一句话摘要**：这一版对使用者意味着什么（≤ 60 字，含版本号）
2. **亮点**：3–5 条，每条以动词开头，说清"变了什么 + 好处"
3. **变更明细**：按 `新增 / 修复 / 变更 / 移除` 分类，细节链接到 `CHANGELOG.md` 对应段落
4. **升级方式**：Tampermonkey 自动更新 / 一键重装链接
5. **校验与已知限制**：测试结论、未覆盖场景

硬约束：

- 不写"性能大幅提升"这类无法验证的形容；给数字或命令。
- 所有链接必须指向 `sutchan/GitHub_Chinese`，不得残留旧仓库 `sutchan/GitHub_i18n` 的链接。
- 版本号与 `src/userscript/version.js` 一致；tag 为 `v<版本>`。
- 未发布版本不得提前打 tag 或创建 Release（发版口径见 `docs/development.md` §8）。

## 2. 当前状态与执行方式

| Release | 状态 | 处理 |
|---------|------|------|
| v1.9.5 / v1.9.1 / v1.8.37 / v1.8.8 / v1.7.7 / v1.7.5 / First | 说明为空，或仅一行失效的 `Full Changelog` 链接 | 按 [history.md](./history.md) 逐条替换 |
| v1.13.35 | 未发布（当前开发版） | 按 [v1.13.35.md](./v1.13.35.md) 在发版时使用 |

> 本仓库的 GitHub 连接器不提供 Release 写入接口，上述文案需在网页端 Releases → 对应 tag → Edit release 粘贴，或用带 `repo` 权限的 token 调 `PATCH /repos/{owner}/{repo}/releases/{id}`。

## 3. 与 Wiki 的分工

- Release 说明：**版本级**事实（这一版改了什么）。
- Wiki：**常青**事实（怎么装、怎么排错、词典怎么贡献），见 `docs/wiki/`。
- README：**入口**，只保留精简版并链接到上述两处，避免同一内容三处维护。
