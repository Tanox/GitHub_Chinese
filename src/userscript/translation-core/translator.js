/**
 * 翻译执行逻辑模块
 * @file src/userscript/translation-core/translator.js
 * @version 1.13.28
 * @description 恢复操作改为 await 真实 Promise 结果，避免异步恢复失败时外层 Promise 永不 settle。
 */
import { CONFIG } from '../config/index.js';
import { ErrorHandler } from '../core/errorHandler/index.js';
import { pageModeDetector } from '../core/pageModeDetector.js';
import { dictionaryManager } from './dictionaryManager.js';
import { elementSelector } from './elementSelector.js';
import { elementTranslator } from './elementTranslator/index.js';
import { contentTranslator } from './contentTranslator.js';
import { translatePlaceholders } from './placeholderTranslator.js';
import { performanceMonitor } from './performanceMonitor.js';
import { processElementsInBatches } from './batchProcessor.js';

/** 占位提示不在文本节点里，按本次翻译范围单独扫一遍 */
function runPlaceholderTranslation(targetElements) {
  if (Array.isArray(targetElements)) {
    targetElements.forEach((root) => {
      if (root && typeof root.querySelectorAll === 'function') translatePlaceholders(root);
    });
    return;
  }
  translatePlaceholders(document);
}

/** 翻译完成后统一记录性能数据 */
function finishPerformance() {
  elementTranslator.performanceData.translateEndTime = Date.now();
  performanceMonitor.logPerformanceData();
}

/**
 * 批处理失败后执行「关键元素」恢复，并把恢复结果映射到外层 Promise
 * @param {unknown} batchError - 原始批处理错误
 * @param {() => void} resolve - 外层 Promise resolve
 * @param {(error: unknown) => void} reject - 外层 Promise reject
 * @returns {void}
 */
function recoverFromBatchError(batchError, resolve, reject) {
  const recovery = ErrorHandler.handleError(
    '批处理过程',
    batchError,
    ErrorHandler.ERROR_TYPES.TRANSLATION,
    {
      retryable: true,
      // 必须返回 Promise：recoveryManager 会 await 它并据此判断是否重试
      recoveryFn: () => translateCriticalElementsOnly(),
      maxRetries: 2,
    },
  );
  Promise.resolve(recovery)
    .then((ok) => {
      finishPerformance();
      if (ok) resolve();
      else reject(batchError);
    })
    .catch((recoverError) => {
      finishPerformance();
      reject(recoverError);
    });
}

export async function translate(targetElements = null) {
  if (!dictionaryManager.dictionary || Object.keys(dictionaryManager.dictionary).length === 0) {
    dictionaryManager.init();
  }

  const pageMode = pageModeDetector.detectPageMode();
  const modeConfig = pageModeDetector.getCurrentPageModeConfig();

  if (CONFIG.debugMode) {
    console.log(`[GitHub 中文翻译] 当前页面模式: ${pageMode}`, modeConfig);
  }

  performanceMonitor.resetPerformanceData();
  elementTranslator.performanceData.translateStartTime = Date.now();

  return new Promise((resolve, reject) => {
    try {
      let elements;

      if (Array.isArray(targetElements)) {
        // 增量触发传入的是关键区域容器；翻译器只处理元素自身的直接文本节点，
        // 因此这里必须把容器展开成范围内的可翻译元素集合，否则增量翻译会失效
        const collected = new Set();
        targetElements.forEach((root) => {
          if (!root || !(root instanceof HTMLElement)) return;
          if (elementSelector.shouldTranslateElement(root)) {
            collected.add(root);
          }
          elementSelector.getElementsToTranslate(root).forEach((el) => collected.add(el));
        });
        elements = Array.from(collected);
        if (CONFIG.debugMode) {
          console.log(`[GitHub 中文翻译] 翻译特定区域，目标元素数量: ${elements.length}`);
        }
      } else {
        elements = elementSelector.getElementsToTranslate();
        if (CONFIG.debugMode) {
          console.log(`[GitHub 中文翻译] 翻译整个页面，目标元素数量: ${elements.length}`);
        }
      }

      if (!elements || elements.length === 0) {
        if (CONFIG.debugMode) {
          console.log('[GitHub 中文翻译] 没有找到需要翻译的元素');
        }
        // 界面元素可能为 0，但 README / 文件正文仍在，内容翻译不能跟着跳过
        contentTranslator.translate(Array.isArray(targetElements) ? targetElements : null);
        runPlaceholderTranslation(targetElements);
        performanceMonitor.logPerformanceData();
        resolve();
        return;
      }

      processElementsInBatches(elements, () => pageModeDetector.getCurrentPageModeConfig())
        .then(() => {
          // 界面文案翻译完成后再做正文补译：正文文本节点与界面选择器不重叠，串行更易排查
          contentTranslator.translate(Array.isArray(targetElements) ? targetElements : null);
          runPlaceholderTranslation(targetElements);
          finishPerformance();
          resolve();
        })
        .catch((batchError) => recoverFromBatchError(batchError, resolve, reject));
    } catch (error) {
      recoverFromBatchError(error, resolve, reject);
    }
  });
}

export function translateCriticalElementsOnly() {
  return elementTranslator.translateCriticalElementsOnly();
}
