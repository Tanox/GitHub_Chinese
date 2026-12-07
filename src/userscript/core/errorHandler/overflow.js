/**
 * 错误阈值判定与紧急降级措施
 * @file src/userscript/core/errorHandler/overflow.js
 * @version 1.13.35
 * @date 2026-12-07
 * @author Sut
 * @description 从 ErrorHandler 抽出的纯策略层：只读 CONFIG.performance 与注入的恢复钩子，
 *   不持有任何计数状态，便于单测与复用。
 */
import {
  DEFAULT_THRESHOLD,
  BATCH_DELAY_MIN_MS,
  BATCH_DELAY_TRANSLATION_MS,
  NETWORK_INTERVAL_MIN_MS,
  NETWORK_INTERVAL_MAX_MS,
  BATCH_DELAY_FALLBACK_MS,
  ERROR_TYPES,
} from './constants.js';

/**
 * 解析某类错误的触发阈值
 * @param {string} type - 错误类型
 * @param {Object} [performance] - CONFIG.performance 配置
 * @returns {number} 阈值
 */
export function resolveErrorThreshold(type, performance = {}) {
  const thresholds = {
    [ERROR_TYPES.TRANSLATION]: performance.maxTranslationErrorCount || 10,
    [ERROR_TYPES.DOM_OPERATION]: performance.maxDomErrorCount || DEFAULT_THRESHOLD,
    [ERROR_TYPES.DICTIONARY]: performance.maxDictionaryErrorCount || 5,
    [ERROR_TYPES.NETWORK]: performance.maxNetworkErrorCount || 3,
    [ERROR_TYPES.PERFORMANCE]: performance.maxPerformanceErrorCount || 15,
    [ERROR_TYPES.OTHER]: performance.maxOtherErrorCount || 25,
  };

  return thresholds[type] || DEFAULT_THRESHOLD;
}

/**
 * 按错误类型应用紧急降级措施（就地修改 performance 配置）
 * @param {string} type - 错误类型
 * @param {Object} performance - CONFIG.performance 配置对象
 * @param {null | (() => void)} dictionaryRecovery - 词典恢复钩子
 * @returns {void}
 */
export function applyEmergencyMeasure(type, performance, dictionaryRecovery) {
  switch (type) {
    case ERROR_TYPES.TRANSLATION:
      // 翻译类错误持续出现时降速，避免错误雪崩
      performance.batchDelay = Math.max(performance.batchDelay || 0, BATCH_DELAY_TRANSLATION_MS);
      break;
    case ERROR_TYPES.DOM_OPERATION:
      performance.batchDelay = Math.max(performance.batchDelay || 0, BATCH_DELAY_MIN_MS);
      break;
    case ERROR_TYPES.DICTIONARY:
      // 词典恢复由上层注册的钩子执行：不复用 translationCore.init()（后者会重复挂载卸载钩子与定时器）
      if (typeof dictionaryRecovery === 'function') {
        try {
          dictionaryRecovery();
        } catch (error) {
          console.error('[GitHub 中文翻译] 词典紧急恢复失败:', error);
        }
      }
      break;
    case ERROR_TYPES.NETWORK:
      // 网络异常时拉长间隔（上限），而非强制恒定值
      performance.networkRequestInterval = Math.min(
        Math.max(
          performance.networkRequestInterval || NETWORK_INTERVAL_MIN_MS,
          NETWORK_INTERVAL_MIN_MS,
        ),
        NETWORK_INTERVAL_MAX_MS,
      );
      break;
    default:
      performance.batchDelay = Math.max(performance.batchDelay || 0, BATCH_DELAY_FALLBACK_MS);
      break;
  }
}
