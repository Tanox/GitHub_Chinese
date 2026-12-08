/**
 * 配置界面数据持久化模块
 * @file src/userscript/ui/configUI/store.js
 */
import { CONFIG } from '../../config/index.js';
import { sanitizeErrorMessage } from '../../../utils/string/security.js';
import { obfuscateData, deobfuscateData } from '../../../utils/securityUtils.js';

const CONFIG_STORAGE_KEY = 'github-i18n-config';

export const configStore = {
  loadUserSettings() {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (!saved) return {};

      // 尝试解码混淆的数据
      const decoded = deobfuscateData(saved);
      if (decoded) {
        return JSON.parse(decoded);
      }

      // 如果解码失败，尝试直接解析（兼容旧格式）
      try {
        return JSON.parse(saved);
      } catch (_e) {
        return {};
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 加载用户配置失败:', sanitizeErrorMessage(error));
      }
      return {};
    }
  },

  /**
   * 保存用户设置
   * @param {object} settings - 面板上的扁平开关值
   * @returns {object} 实际落盘的嵌套结构，供调用方直接 merge 回 CONFIG
   * @description 落盘结构必须与 CONFIG 的真实读取路径一致（performance.* / updateCheck.*）。
   *   历史版本存的是扁平键，重启后 merge 到 CONFIG 顶层，开关看似保存、实则从未生效。
   */
  saveUserSettings(settings) {
    const payload = {
      debugMode: settings.debugMode,
      updateCheck: { enabled: settings.autoUpdate },
      performance: {
        enablePartialMatch: settings.enablePartialMatch,
        enableContentTranslation: settings.enableContentTranslation,
        enableTranslationCache: settings.enableTranslationCache,
        enableVirtualDom: settings.enableVirtualDom,
      },
    };
    try {
      const jsonData = JSON.stringify(payload);
      // 混淆存储配置数据
      const obfuscatedData = obfuscateData(jsonData);
      localStorage.setItem(CONFIG_STORAGE_KEY, obfuscatedData);
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 保存用户配置失败:', sanitizeErrorMessage(error));
      }
    }
    return payload;
  },

  resetUserSettings() {
    localStorage.removeItem(CONFIG_STORAGE_KEY);
  },

  mergeUserConfig(target, source) {
    const merge = (t, s) => {
      for (const key in s) {
        if (Object.prototype.hasOwnProperty.call(s, key)) {
          if (s[key] && typeof s[key] === 'object' && !Array.isArray(s[key])) {
            if (!t[key]) t[key] = {};
            merge(t[key], s[key]);
          } else {
            t[key] = s[key];
          }
        }
      }
      return t;
    };

    return merge(target, source);
  },
};
