# 安装与排错

## 一、安装

### 1. 脚本管理器

| 浏览器 | 安装地址 |
|--------|----------|
| Chrome / Edge | <https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo> |
| Firefox | <https://addons.mozilla.org/firefox/addon/tampermonkey/> |
| Safari | <https://apps.apple.com/app/tampermonkey/id1482490089> |

Violentmonkey 同样可用；Greasemonkey（Firefox）在 4.x 之后对 `@grant` 的兼容性较差，建议用 Tampermonkey。

### 2. 安装脚本

点击 <https://github.com/sutchan/GitHub_Chinese/raw/refs/heads/main/build/GitHub_zh-cn.user.js>，脚本管理器会弹出安装确认页，点「安装」。

安装地址指向仓库内的构建产物，因此仓库的 `build/GitHub_zh-cn.user.js` 必须入库；只改 `src/` 不会影响已安装版本。

### 3. 验证

- 打开 <https://github.com> ，左侧导航与按钮应显示中文
- 脚本管理器面板里能看到「GitHub Chinese 简体中文」，版本与 [Releases](https://github.com/sutchan/GitHub_Chinese/releases) 一致
- 右下角出现绿色浮动按钮，点击可打开配置面板

## 二、装了但没效果：排查顺序

1. **脚本是否启用**：脚本管理器里确认开关为开启，且未被「仅允许特定站点」策略挡住
2. **域名是否在范围内**：只对 `github.com` 与 `docs.github.com` 生效；自建 GitHub Enterprise 域名不会运行
3. **是否等够时间**：脚本以 `document-idle` 注入，首次翻译通常在页面结构就绪后 1–2 秒内完成
4. **是否被其他脚本干扰**：同时安装多个 GitHub 汉化脚本会互相改写同一批节点，先只保留本脚本
5. **硬刷新**：`Ctrl+F5`（macOS 为 `Cmd+Shift+R`），排除缓存里的旧脚本

## 三、更新

- Tampermonkey 会按脚本头部 `@updateURL` 定期检查 `main` 分支产物，通常 24 小时内提示更新
- 手动更新：脚本管理器里选中本脚本 → 「检查更新」
- 仍在使用旧文件名 `GitHub_i18n.user.js`：该文件的 `@updateURL` 指向旧路径，无法自动更新，请重新安装一次新脚本

## 四、卸载

在脚本管理器中删除「GitHub Chinese 简体中文」即可，脚本不写入 GitHub 账号数据；配置项保存在浏览器本地存储（`localStorage`），可在配置面板重置。
