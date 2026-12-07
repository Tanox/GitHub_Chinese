/**
 * 翻译触发模块
 * @file src\userscript\page-monitor\translationTrigger.js
 * @version 1.13.35
 * @date 2026-06-10
 * @author Sut
 * @description 管理翻译触发和节流
 */
import { CONFIG } from '../config/index.js';
import { pageAnalyzer } from './pageAnalyzer.js';

export const translationTrigger = {
  lastTranslateTimestamp: 0,
  scheduledTranslate: null,
  /**
   * @type {null | { translate: Function, translateCriticalElementsOnly: Function }}
   * 翻译动作：由装配根注入，页面监控不直接依赖翻译核心门面
   */
  translateActions: null,

  /**
   * 注入翻译动作
   * @param {null | { translate: Function, translateCriticalElementsOnly: Function }} actions - 动作集合
   */
  setTranslateActions(actions) {
    this.translateActions = actions || null;
  },

  /**
   * 执行全页或指定元素翻译（动作未注入时静默跳过）
   * @param {HTMLElement[] | null} [elements] - 待翻译元素，省略则整页
   * @returns {Promise<void>}
   */
  async runTranslate(elements = null) {
    if (!this.translateActions) {
      if (CONFIG.debugMode) {
        console.warn('[GitHub 中文翻译] 翻译动作未注入，跳过本次翻译触发');
      }
      return;
    }
    await this.translateActions.translate(elements);
  },

  /**
   * 执行关键元素最小化翻译（错误恢复用）
   * @returns {Promise<void>}
   */
  async runTranslateCritical() {
    if (!this.translateActions) return;
    await this.translateActions.translateCriticalElementsOnly();
  },

  translateWithThrottle() {
    try {
      const now = Date.now();
      const minInterval = CONFIG.performance?.minTranslateInterval || 500;
      const useSmartThrottling = CONFIG.performance?.useSmartThrottling !== false;

      if (useSmartThrottling) {
        const complexityFactor = pageAnalyzer.isComplexPage() ? 2 : 1;
        const adjustedInterval = minInterval * complexityFactor;

        if (now - this.lastTranslateTimestamp >= adjustedInterval) {
          return this.delayedTranslate(0);
        }

        if (!this.scheduledTranslate) {
          this.scheduledTranslate = setTimeout(() => {
            this.scheduledTranslate = null;
            this.delayedTranslate(0);
          }, minInterval);
        }

        return null;
      }

      if (now - this.lastTranslateTimestamp >= minInterval) {
        return this.delayedTranslate(0);
      } else if (CONFIG.debugMode) {
        console.log(
          `[GitHub 中文翻译] 翻译请求被节流，距离上次翻译${now - this.lastTranslateTimestamp}ms`,
        );
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 翻译触发失败:', error);
    }

    return null;
  },

  async delayedTranslate() {
    try {
      this.lastTranslateTimestamp = Date.now();

      const keyAreas = pageAnalyzer.identifyKeyTranslationAreas();

      let startTime;

      if (CONFIG.debugMode && CONFIG.performance?.logTiming) {
        startTime = Date.now();
      }

      if (keyAreas.length > 0) {
        await this.processElementsInBatches(keyAreas);
        if (CONFIG.debugMode) {
          console.log(`[GitHub 中文翻译] 已翻译关键区域: ${keyAreas.length} 个`);
        }
      } else {
        await this.runTranslate();
        if (CONFIG.debugMode) {
          console.log('[GitHub 中文翻译] 已翻译整个页面');
        }
      }

      if (CONFIG.debugMode && CONFIG.performance?.logTiming) {
        console.log(`[GitHub 中文翻译] 翻译耗时: ${Date.now() - startTime}ms`);
      }
    } catch (error) {
      this.handleTranslationError(error);
    }
  },

  async processElementsInBatches(elements) {
    const batchSize = CONFIG.performance?.batchSize || 100;

    for (let i = 0; i < elements.length; i += batchSize) {
      const batch = elements.slice(i, i + batchSize);
      await this.runTranslate(batch);
    }
  },

  async handleTranslationError(error) {
    console.error('[GitHub 中文翻译] 翻译过程出错:', error);

    if (CONFIG.performance?.enableErrorRecovery !== false) {
      try {
        await this.runTranslateCritical();
        if (CONFIG.debugMode) {
          console.log('[GitHub 中文翻译] 已尝试最小化翻译恢复');
        }
      } catch (recoverError) {
        console.error('[GitHub 中文翻译] 错误恢复失败:', recoverError);
      }
    }
  },
};
