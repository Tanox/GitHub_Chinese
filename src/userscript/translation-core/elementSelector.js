/**
 * 翻译元素选择模块
 * @file src\userscript\translation-core\elementSelector.js
 */
import { CONFIG } from '../config/index.js';
import virtualDomManager from '../core/virtualDom/index.js';
import {
  isSkipTag,
  hasSkipClass,
  hasSkipId,
  isHiddenElement,
  getDirectText,
  isNumericOrSpecialOnly,
} from './selectorUtils/index.js';

export const elementSelector = {
  elementCache: new WeakMap(),

  /**
   * 收集指定范围内的待翻译元素
   * @param {Document|HTMLElement} [root=document] - 查询范围；可传入关键区域容器做增量翻译
   */
  getElementsToTranslate(root = document) {
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const uniqueElements = new Set();
    const allSelectors = [...CONFIG.selectors.primary, ...CONFIG.selectors.popupMenus];

    if (allSelectors.length <= 10) {
      const combinedSelector = allSelectors.join(', ');
      try {
        const allElements = scope.querySelectorAll(combinedSelector);
        Array.from(allElements).forEach((element) => {
          if (this.shouldTranslateElement(element)) {
            uniqueElements.add(element);
          }
        });
        if (CONFIG.debugMode && CONFIG.performance?.logTiming) {
          console.log(
            `[GitHub 中文翻译] 合并查询选择器: ${combinedSelector}, 结果数量: ${allElements.length}`,
          );
        }
        return Array.from(uniqueElements);
      } catch (error) {
        if (CONFIG.debugMode) {
          console.warn('[GitHub 中文翻译] 合并选择器查询失败，回退到逐个查询:', error);
        }
      }
    }

    allSelectors.forEach((selector) => {
      try {
        const matchedElements = scope.querySelectorAll(selector);
        Array.from(matchedElements).forEach((element) => {
          if (this.shouldTranslateElement(element)) {
            uniqueElements.add(element);
          }
        });
      } catch (error) {
        if (CONFIG.debugMode) {
          console.warn(`[GitHub 中文翻译] 选择器 "${selector}" 解析失败:`, error);
        }
      }
    });

    return Array.from(uniqueElements).filter((element) => element instanceof HTMLElement);
  },

  shouldTranslateElement(element) {
    if (!element || !(element instanceof HTMLElement)) {
      return false;
    }

    if (element.hasAttribute('data-github-zh-translated')) {
      return false;
    }

    if (isSkipTag(element.tagName)) {
      return false;
    }

    if (
      element.hasAttribute('data-no-translate') ||
      (element.hasAttribute('translate') && element.getAttribute('translate') === 'no') ||
      element.hasAttribute('aria-hidden') ||
      element.hasAttribute('hidden')
    ) {
      return false;
    }

    if (hasSkipClass(element.className)) {
      return false;
    }

    if (hasSkipId(element.id)) {
      return false;
    }

    // 只看直接文本子节点：翻译器不再递归子元素，没有直接文本的元素无需进入候选，
    // 这一步同时替代了原先的 element.textContent 全子树遍历
    const directText = getDirectText(element);
    if (!directText || isNumericOrSpecialOnly(directText)) {
      return false;
    }

    if (isHiddenElement(element)) {
      return false;
    }

    return true;
  },

  shouldTranslate(element) {
    return virtualDomManager.shouldTranslate(element);
  },
};
