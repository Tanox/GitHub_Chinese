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
import {
  translateByPattern,
  collectPatternTextNodes,
  patternTextOf,
} from '../patternTranslations.js';

/** 合并匹配沿用词典「120 字符以上只做精确匹配」的上限，避免长段落被反复扫描 */
const MAX_MERGED_TEXT_LENGTH = 120;

/** 跨子元素模板匹配的长度与节点数上限：统计类是短句，超长、超碎都不碰 */
const MAX_PATTERN_TEXT_LENGTH = 160;
const MAX_PATTERN_TEXT_NODES = 8;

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

    // 缓存带文本快照：GitHub 是 React 页面，元素首次出现时文本可能还是占位或空，
    // 若无条件缓存会永久跳过后续写回的真实文案（"Previous"、"Achievements" 就这么漏的）
    const cached = elementSelector.elementCache.get(element);
    if (cached && cached.text === element.textContent) {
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

    // 含子元素时先试整串模板：`Updated <relative-time>Dec 8, 2026</relative-time>` 这类
    // 句子若先走逐点匹配，"Updated" 会被 "Update" 词条拆成「更新d」，整串模板就再没机会
    if (!hasTranslation && element.childElementCount > 0) {
      hasTranslation = this.translatePatternWithChildren(element);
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

    if (!hasTranslation) {
      hasTranslation = this.translatePatternWithChildren(element);
    }

    if (hasTranslation) {
      virtualDomManager.markElementAsTranslated(element);
    }

    elementSelector.elementCache.set(element, { text: element.textContent });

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

  /**
   * 跨子元素做模板匹配：GitHub 的统计句常把孩子（数字）单独放进 span
   * （`<span>12,894</span> contributions in the last year`），逐文本节点查词典
   * 只会把短语翻成半句。这里把整棵子树的文本拼成一句交给模板规则，
   * 命中后把译文写入首个文本节点、其余文本节点置空——元素节点一个不动，
   * 之后 React 写回仍有效。
   * @param {HTMLElement} element - 候选元素
   * @returns {boolean} 是否命中并写入
   */
  translatePatternWithChildren(element) {
    if (!element.childElementCount) return false;
    // 链接、按钮内部的文本承载交互语义，整串覆盖会让可点击区域失去文字
    if (element.querySelector('a, button')) return false;

    const full = patternTextOf(element, MAX_PATTERN_TEXT_NODES);
    if (!full || full.length > MAX_PATTERN_TEXT_LENGTH) return false;

    const translated = translateByPattern(full);
    if (!translated) return false;

    const nodes = collectPatternTextNodes(element, MAX_PATTERN_TEXT_NODES);
    if (!nodes) return false;

    nodes[0].nodeValue = toSafeText(translated);
    nodes.slice(1).forEach((node) => {
      node.nodeValue = '';
    });
    this.performanceData.textsTranslated++;
    return true;
  },

  async translateCriticalElementsOnly() {
    return translateCriticalElements((el) => this.translateElement(el));
  },
};
