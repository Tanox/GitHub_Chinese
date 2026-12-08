/**
 * 页面内容翻译（README / 文件正文）
 * @file src/userscript/translation-core/contentTranslator.js
 * @description 界面文案之外，按配置把 `.markdown-body` 内的正文文本节点做本地词典替换。
 *   只改文本节点，不摘除、不回插、不重排任何元素；代码块、行内代码与链接地址一律跳过。
 *   词典只有界面词条，长段落整句不会被改写（超过 120 字符只做精确匹配），因此这是
 *   「术语级补译」而非通用机器翻译——与项目「本地词典、离线、不改布局」的承诺一致。
 */
import { CONFIG } from '../config/index.js';
import { dictionaryManager } from './dictionaryManager.js';

/** README 页、文件页、Wiki 页的正文容器 */
const CONTENT_ROOT_SELECTOR = '.markdown-body';

/** 命中即整支文本不翻译的父标签 */
const SKIP_PARENT_TAGS = new Set([
  'PRE',
  'CODE',
  'SCRIPT',
  'STYLE',
  'TEXTAREA',
  'INPUT',
  'SVG',
  'IMG',
  'VIDEO',
  'AUDIO',
  'KBD',
  'SAMP',
  'VAR',
]);

/** 代码高亮、文件名、哈希等父 class 特征 */
const SKIP_PARENT_CLASS = /(highlight|token|language-|blob-code|code-line|diff-line)/;

/** 单次遍历的文本节点上限，避免超大 README 拖慢首屏 */
const MAX_NODES_PER_PASS = 800;

/** 已处理过的文本节点（DOM 节点无法挂属性，用 WeakSet 防重复改写） */
const processedNodes = new WeakSet();

/**
 * 判断文本节点是否参与内容翻译
 * @param {Node} node - 文本节点
 * @returns {boolean} 是否可翻译
 */
function acceptNode(node) {
  if (!node || node.nodeType !== 3) return false;
  if (processedNodes.has(node)) return false;

  const parent = node.parentElement;
  if (!parent) return false;
  if (SKIP_PARENT_TAGS.has(parent.tagName)) return false;
  if (SKIP_PARENT_CLASS.test(parent.className || '')) return false;
  if (parent.closest('pre, code')) return false;

  const text = node.nodeValue ? node.nodeValue.trim() : '';
  if (!text || !/[A-Za-z]/.test(text)) return false;

  // 链接的可见文字若是地址本身（href 或裸 URL），替换会把链接读成中文但地址不变，容易误解
  if (parent.tagName === 'A') {
    const href = parent.getAttribute('href') || '';
    if (text === href || /^https?:\/\//.test(text)) return false;
  }
  return true;
}

export const contentTranslator = {
  /** 上一次遍历命中的可翻译节点数（用于面板与调试输出） */
  lastRunCount: 0,

  /**
   * 内容翻译是否启用
   * @returns {boolean} 配置关闭时返回 false
   */
  isEnabled() {
    return CONFIG.performance?.enableContentTranslation !== false;
  },

  /**
   * 收集本次要处理的正文容器
   * @param {HTMLElement[]|null} scopeRoots - 增量翻译传入的容器；为空时全页扫描
   * @returns {HTMLElement[]} 正文容器列表
   */
  collectRoots(scopeRoots) {
    const set = new Set();
    if (Array.isArray(scopeRoots) && scopeRoots.length > 0) {
      scopeRoots.forEach((root) => {
        if (!root || root.nodeType !== 1) return;
        if (typeof root.matches === 'function' && root.matches(CONTENT_ROOT_SELECTOR)) {
          set.add(root);
        }
        if (typeof root.querySelectorAll === 'function') {
          root.querySelectorAll(CONTENT_ROOT_SELECTOR).forEach((el) => set.add(el));
        }
      });
      return Array.from(set);
    }
    if (typeof document !== 'undefined' && document.querySelectorAll) {
      return Array.from(document.querySelectorAll(CONTENT_ROOT_SELECTOR));
    }
    return [];
  },

  /**
   * 翻译当前页面（或指定范围内）的正文内容
   * @param {HTMLElement[]|null} [scopeRoots] - 增量翻译的容器范围
   * @returns {number} 实际改写的文本节点数
   */
  translate(scopeRoots = null) {
    if (!this.isEnabled()) return 0;
    if (typeof document === 'undefined' || typeof NodeFilter === 'undefined') return 0;

    const roots = this.collectRoots(scopeRoots);
    let changed = 0;
    for (const root of roots) {
      if (changed >= MAX_NODES_PER_PASS) break;
      changed += this.translateRoot(root, MAX_NODES_PER_PASS - changed);
    }

    this.lastRunCount = changed;
    if (CONFIG.debugMode && changed > 0) {
      console.log(`[GitHub 中文翻译] 内容翻译：改写 ${changed} 个文本节点`);
    }
    return changed;
  },

  /**
   * 处理单个正文容器
   * @param {HTMLElement} root - 正文容器
   * @param {number} budget - 本次剩余节点预算
   * @returns {number} 改写的文本节点数
   */
  translateRoot(root, budget = MAX_NODES_PER_PASS) {
    if (!root || budget <= 0) return 0;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) =>
        acceptNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });

    const nodes = [];
    while (walker.nextNode() && nodes.length < budget) {
      nodes.push(walker.currentNode);
    }

    let changed = 0;
    for (const node of nodes) {
      const original = node.nodeValue || '';
      const trimmed = original.trim();
      const translated = dictionaryManager.getTranslatedText(trimmed);
      if (!translated || translated === trimmed) {
        processedNodes.add(node);
        continue;
      }
      // 保留原文首尾空白，避免缩进与换行被吃掉
      const lead = original.slice(0, original.indexOf(trimmed));
      const tail = original.slice(original.indexOf(trimmed) + trimmed.length);
      node.nodeValue = `${lead}${translated}${tail}`;
      processedNodes.add(node);
      changed += 1;
    }
    return changed;
  },
};
