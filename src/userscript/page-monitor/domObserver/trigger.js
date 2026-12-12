/**
 * DOM观察器触发逻辑模块
 * @file src/userscript/page-monitor/domObserver/trigger.js
 */
import { CONFIG } from '../../config/index.js';
import { pageModeDetector } from '../../core/pageModeDetector.js';
import { pageAnalyzer } from '../pageAnalyzer.js';
import { isElementImportant } from './elementChecker.js';
import {
  isMutationContentRelated,
  processMutationBatch,
  checkWeightedThreshold,
} from './mutationAnalyzer.js';

export function shouldTriggerTranslation(mutations, inputPageMode) {
  const pageMode = inputPageMode || pageModeDetector.detectPageMode();
  try {
    if (!mutations || mutations.length === 0) {
      return false;
    }

    const { mutationThreshold = 30, maxMutationProcessing = 50 } = CONFIG.performance || {};

    const quickPathThreshold = pageAnalyzer.getQuickPathThresholdByPageMode(pageMode);
    if (mutations.length <= quickPathThreshold) {
      return detectImportantChanges(mutations, pageMode);
    }

    const maxCheckCount = Math.min(
      mutations.length,
      Math.max(mutationThreshold, maxMutationProcessing),
    );

    const batchResult = processMutationBatch(
      mutations.slice(0, maxCheckCount),
      maxCheckCount,
      pageMode,
    );

    if (batchResult.shouldTrigger) {
      return true;
    }

    return checkWeightedThreshold(
      batchResult.contentChanges,
      batchResult.importantChanges,
      maxCheckCount,
      pageMode,
    );
  } catch (error) {
    console.error('[GitHub 中文翻译] 判断翻译触发条件时出错:', error);
    return false;
  }
}

export function detectImportantChanges(mutations, pageMode) {
  const importantCache = new WeakMap();
  for (const mutation of mutations) {
    if (mutation.target && mutation.target.nodeType === Node.ELEMENT_NODE) {
      if (isElementImportant(mutation.target, importantCache, pageMode)) {
        return true;
      }
    }
    if (isMutationContentRelated(mutation, pageMode)) {
      return true;
    }
  }
  return false;
}
