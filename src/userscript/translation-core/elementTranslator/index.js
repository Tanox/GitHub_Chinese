/**
 * 元素翻译模块
 * @file src\userscript\translation-core\elementTranslator\index.js
 * @version 1.13.36
 * @description 只对元素自身的直接文本节点做原地替换：不搬移、不摘除、不递归子元素。
 *   旧实现把每个子元素 removeChild 到 fragment 再递归回插，等于对整棵子树做搬迁，
 *   在 GitHub 这类 React 页面上会打断组件的渲染流程（页面停在骨架屏），
 *   同时产生海量 MutationRecord 反过来触发翻译，形成卡死循环。
 */
import { CONFIG } from '../../config/index.js';
import virtualDomManager from '../../core/virtualDom/index.js';
import { dictionaryManager } from '../dictionaryManager.js';
import { elementSelector } from '../elementSelector.js';
import { initialPerformanceData } from './stats.js';
import { translateCriticalElements } from './critical.js';

/** 过滤掉控制字符，避免写入非法文本节点导致渲染异常 */
function toSafeText(text) {
  return [...text].filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127).join('');
}

export const elementTranslator = {
  performanceData: { ...initialPerformanceData },

  translateElement(element) {
    if (!element || !(element instanceof HTMLElement)) {
      return false;
    }

    if (elementSelector.elementCache.has(element)) {
      return false;
    }

    if (!elementSelector.shouldTranslateElement(element)) {
      return false;
    }

    this.performanceData.elementsProcessed++;

    let hasTranslation = false;
    const minLength = CONFIG.performance?.minTextLengthToTranslate || 3;

    // 仅处理直接文本子节点：子元素本身也在候选集中，由选择器单独命中
    for (const node of Array.from(element.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE) continue;

      const raw = node.nodeValue || '';
      const trimmed = raw.trim();
      if (!trimmed || trimmed.length < minLength) continue;

      const translated = dictionaryManager.getTranslatedText(trimmed);
      if (!translated || typeof translated !== 'string' || translated === trimmed) continue;

      const safeText = toSafeText(translated);
      if (!safeText || safeText === trimmed) continue;

      const offset = raw.indexOf(trimmed);
      if (offset < 0) continue;

      // 原地写入 nodeValue，保留原有的前后空白，避免影响行内排版
      node.nodeValue = raw.slice(0, offset) + safeText + raw.slice(offset + trimmed.length);
      hasTranslation = true;
      this.performanceData.textsTranslated++;
    }

    if (hasTranslation) {
      virtualDomManager.markElementAsTranslated(element);
    }

    elementSelector.elementCache.set(element, true);

    return hasTranslation;
  },

  async translateCriticalElementsOnly() {
    return translateCriticalElements((el) => this.translateElement(el));
  },
};
