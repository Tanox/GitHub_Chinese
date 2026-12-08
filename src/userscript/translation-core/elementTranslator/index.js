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

/** 合并匹配沿用词典「120 字符以上只做精确匹配」的上限，避免长段落被反复扫描 */
const MAX_MERGED_TEXT_LENGTH = 120;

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
    const textNodes = Array.from(element.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE);
    const onlyText = Array.from(element.childNodes).every(
      (n) => n.nodeType === Node.TEXT_NODE || n.nodeType === Node.COMMENT_NODE,
    );

    // 纯文本元素被 React 拆成多个节点时（`Contribution<!-- --> settings`），
    // 必须先整串匹配再逐点匹配：逐点会把 " settings" 单独翻成「设置」，
    // 留下 "Contribution 设置" 这种半翻结果，反而比不翻更糟。
    if (onlyText && textNodes.length > 1) {
      hasTranslation = this.translateMergedText(textNodes, minLength);
    }

    // 仅处理直接文本子节点：子元素本身也在候选集中，由选择器单独命中
    if (!hasTranslation) {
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
    }

    if (hasTranslation) {
      virtualDomManager.markElementAsTranslated(element);
    }

    elementSelector.elementCache.set(element, true);

    return hasTranslation;
  },

  /**
   * 把同一元素的多个文本节点合并成整串再查词典
   * @param {Node[]} textNodes - 该元素的全部文本子节点
   * @param {number} minLength - 最小翻译长度
   * @returns {boolean} 是否命中并写入
   * @description 命中后译文写入首个文本节点，其余文本节点置空但保留节点本身，
   *   React 后续更新仍能写回；不删除、不新增任何节点。
   */
  translateMergedText(textNodes, minLength) {
    const merged = textNodes.map((n) => n.nodeValue || '').join('');
    const mergedTrimmed = merged.trim();
    if (mergedTrimmed.length < minLength || mergedTrimmed.length > MAX_MERGED_TEXT_LENGTH) {
      return false;
    }

    const translated = dictionaryManager.getTranslatedText(mergedTrimmed);
    const safeText = translated ? toSafeText(translated) : '';
    if (!safeText || safeText === mergedTrimmed) {
      return false;
    }

    const offset = merged.indexOf(mergedTrimmed);
    textNodes[0].nodeValue = merged.slice(0, offset) + safeText;
    textNodes.slice(1).forEach((node) => {
      node.nodeValue = '';
    });
    this.performanceData.textsTranslated++;
    return true;
  },

  async translateCriticalElementsOnly() {
    return translateCriticalElements((el) => this.translateElement(el));
  },
};
