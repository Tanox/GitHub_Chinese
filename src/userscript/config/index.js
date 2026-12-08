/**
 * GitHub 中文翻译配置文件
 * @file src/userscript/config/index.js
 * @description 用户脚本的唯一配置入口：版本、调试、更新检查、性能与选择器配置。
 */

import { VERSION } from '../version.js';
import { performanceConfig } from './performance.js';
import { selectorsConfig, pagePatternsConfig } from './selectors.js';

/**
 * 配置对象，包含所有可配置项
 */
export const CONFIG = {
  version: VERSION,
  debounceDelay: 500,
  routeChangeDelay: 500,
  debugMode: false,
  updateCheck: {
    enabled: true,
    intervalHours: 24,
    scriptUrl: 'https://github.com/sutchan/GitHub_Chinese/raw/main/build/GitHub_zh-cn.user.js',
    autoUpdateVersion: true,
  },
  performance: performanceConfig,
  selectors: selectorsConfig,
  pagePatterns: pagePatternsConfig,
};
