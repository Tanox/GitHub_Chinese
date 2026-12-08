# GitHub Chinese 简体中文 · Wiki

把 GitHub 全站界面一键变成简体中文的浏览器用户脚本：本地词典、离线翻译、只改界面文案，不动代码与页面结构。

## 快速安装

1. 安装脚本管理器：[Tampermonkey（Chrome/Edge）](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo) · [Firefox](https://addons.mozilla.org/firefox/addon/tampermonkey/) · [Safari](https://apps.apple.com/app/tampermonkey/id1482490089)
2. 打开[一键安装链接](https://github.com/sutchan/GitHub_Chinese/raw/refs/heads/main/build/GitHub_zh-cn.user.js)，在脚本管理器中确认安装
3. 刷新任意 GitHub 页面即可看到中文界面

## 页面导航

| 页面 | 内容 |
|------|------|
| [Installation](https://github.com/sutchan/GitHub_Chinese/wiki/Installation) | 安装、验证、更新与卸载，以及装不上的排查顺序 |
| [FAQ](https://github.com/sutchan/GitHub_Chinese/wiki/FAQ) | 翻译范围、性能、误译处理、开关说明 |
| [Dictionary-Contribution](https://github.com/sutchan/GitHub_Chinese/wiki/Dictionary-Contribution) | 词典结构、归属规则、加词流程与校验命令 |
| [仓库 README](https://github.com/sutchan/GitHub_Chinese#readme) | 功能总览、工作原理、项目结构、开发命令 |
| [Releases](https://github.com/sutchan/GitHub_Chinese/releases) | 版本记录与安装包 |
| [Issues](https://github.com/sutchan/GitHub_Chinese/issues) | 问题反馈与功能建议 |

## 项目事实

- 当前版本：1.13.35（产物 `build/GitHub_zh-cn.user.js`，随源码入库）
- 生效域名：`github.com`、`docs.github.com`
- 词典规模：8 个分册 / 458 条界面词条
- 许可证：GPL-2.0
- 技术栈：JavaScript（ES Modules）+ 原生 DOM；另附 Next.js 16 词典采集工作台
- 翻译方式：内置词典查表，翻译过程不联网、不上传页面内容
