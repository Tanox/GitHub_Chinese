/**
 * 翻译批处理模块
 * @file src/userscript/translation-core/batchProcessor.js
 */
import { CONFIG } from '../config/index.js';
import { ErrorHandler } from '../core/errorHandler/index.js';
import virtualDomManager from '../core/virtualDom/index.js';
import { elementTranslator } from './elementTranslator/index.js';

export async function processElementsInBatches(inputElements, getCurrentPageModeConfig) {
  // 开关此前只存在于配置面板、没有任何代码读取，属于「假开关」；
  // 关闭时跳过虚拟 DOM 的状态判定，直接用候选集合翻译
  const elements =
    CONFIG.performance?.enableVirtualDom === false
      ? Array.from(inputElements || [])
      : virtualDomManager.processElements(inputElements);
  const modeConfig = getCurrentPageModeConfig();
  const batchSize = modeConfig.batchSize || CONFIG.performance?.batchSize || 50;
  const delay = CONFIG.performance?.batchDelay || 0;

  if (!elements || !Array.isArray(elements) || elements.length === 0) {
    return Promise.resolve();
  }

  const validElements = elements.filter((element) => element instanceof HTMLElement);

  if (validElements.length <= batchSize) {
    validElements.forEach((element) => {
      try {
        elementTranslator.translateElement(element);
      } catch (error) {
        ErrorHandler.handleError('翻译元素', error, ErrorHandler.ERROR_TYPES.DOM_OPERATION);
      }
    });
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const processBatch = (startIndex) => {
      try {
        const endIndex = Math.min(startIndex + batchSize, validElements.length);
        const batch = validElements.slice(startIndex, endIndex);

        batch.forEach((element) => {
          try {
            elementTranslator.translateElement(element);
          } catch (error) {
            ErrorHandler.handleError('翻译元素', error, ErrorHandler.ERROR_TYPES.DOM_OPERATION);
          }
        });

        if (
          CONFIG.performance?.logTiming &&
          (endIndex % (batchSize * 5) === 0 || endIndex === validElements.length)
        ) {
          const progress = Math.round((endIndex / validElements.length) * 100);
          console.log(
            `[GitHub 中文翻译] 翻译进度: ${progress}%, 已处理: ${endIndex}/${validElements.length} 元素`,
          );
        }

        if (endIndex < validElements.length) {
          // 使用 setTimeout 而非 requestAnimationFrame：后台标签页中 rAF 被浏览器暂停，
          // 会让返回的 Promise 永久挂起，错误恢复链也无法完成
          setTimeout(() => processBatch(endIndex), delay);
        } else {
          resolve();
        }
      } catch (error) {
        ErrorHandler.handleError('批处理过程', error, ErrorHandler.ERROR_TYPES.TRANSLATION);
        resolve();
      }
    };

    processBatch(0);
  });
}
