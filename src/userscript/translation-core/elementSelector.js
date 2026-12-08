/**
 * 翻译元素选择模块
 * @file src\userscript\translation-core\elementSelector.js
 */
import { CONFIG } from '../config/index.js';
import virtualDomManager from '../core/virtualDom/index.js';
import { translateByPattern, patternTextOf } from './patternTranslations.js';

/** 跨子元素模板匹配的整串长度与节点数上限，与 elementTranslator 的阶段上限保持一致 */
const MAX_PATTERN_CONTAINER_LENGTH = 160;
const MAX_PATTERN_CONTAINER_NODES = 8;
import {
  isSkipTag,
  hasSkipClass,
  hasSkipId,
  isUserLabelElement,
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
      element.hasAttribute('hidden')
    ) {
      return false;
    }

    // 不再因 aria-hidden 直接跳过：GitHub 的贡献日历把完整日期放在 sr-only 里、
    // 把缩写（Dec / Sun）挂在 aria-hidden 上，跳过它会让视觉文本永远停在英文。
    // 复制类与技术类内容仍由 SKIP_CLASS_PATTERNS / SKIP_TAGS 兜住。

    if (hasSkipClass(element.className)) {
      return false;
    }

    // 仓库名是标识符，整串保留原文：仓库名可能就是一个普通英文单词（如 "Name"），
    // 一旦被词条精确命中就会变成「名称」，比拆词更荒谬
    if (element.getAttribute('itemprop') === 'name codeRepository') {
      return false;
    }

    if (hasSkipId(element.id)) {
      return false;
    }

    // Issue / PR 上的用户标签（带自定义色）保留原文，仓库可见性徽章 Public / Private 照常翻译
    if (isUserLabelElement(element)) {
      return false;
    }

    // 只看直接文本子节点：翻译器不再递归子元素，没有直接文本的元素无需进入候选，
    // 这一步同时替代了原先的 element.textContent 全子树遍历。
    // 例外：统计类短句常把孩子（数字）单独放进 span（`<span>12,894</span> 次…`），
    // 直接文本是纯数字或为空时整句仍可能命中模板规则，
    // 放行后由 translatePatternWithChildren 做整串替换。
    const directText = getDirectText(element);
    if (!directText || isNumericOrSpecialOnly(directText)) {
      const fullText = patternTextOf(element, MAX_PATTERN_CONTAINER_NODES);
      if (
        !element.childElementCount ||
        fullText.length > MAX_PATTERN_CONTAINER_LENGTH ||
        !translateByPattern(fullText)
      ) {
        return false;
      }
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
