/**
 * DOM观察器元素检查模块
 * @file src/userscript/page-monitor/domObserver/elementChecker.js
 * @description 忽略 / 重要元素判定：按页面模式走内置规则，结果写入 WeakMap 缓存。
 *   此前的 ignoreElements / importantElements 参数恒由调用方传空数组，
 *   相关配置表已删除，函数签名同步收敛。
 */
import { pageAnalyzer } from '../pageAnalyzer.js';

/**
 * 判断元素是否应忽略（脚本 / 代码 / 终端等）
 * @param {Node} target - 目标节点
 * @param {WeakMap<Element, boolean>} [elementCheckCache] - 判定缓存
 * @param {string} [pageMode] - 页面模式
 * @returns {boolean} 是否忽略
 */
export function isElementIgnored(target, elementCheckCache, pageMode) {
  if (target.nodeType !== Node.ELEMENT_NODE) {
    return false;
  }

  const element = target;

  if (elementCheckCache && elementCheckCache.has(element)) {
    return elementCheckCache.get(element);
  }

  let shouldIgnore = false;

  if (!shouldIgnore && pageMode) {
    switch (pageMode) {
      case 'codespaces':
        shouldIgnore =
          element.classList.contains('terminal') ||
          element.tagName === 'PRE' ||
          element.classList.contains('command-input');
        break;
      case 'wiki':
        if (element.tagName === 'PRE' && element.classList.contains('codehilite')) {
          shouldIgnore = true;
        }
        break;
      case 'search':
        if (element.tagName === 'CODE' && !element.classList.contains('search-match')) {
          shouldIgnore = true;
        }
        break;
      default:
        break;
    }
  }

  if (elementCheckCache) {
    elementCheckCache.set(element, shouldIgnore);
  }

  return shouldIgnore;
}

/**
 * 判断元素是否属于「重要内容」（评论正文、wiki 正文、搜索结果等）
 * @param {Element} target - 目标元素
 * @param {WeakMap<Element, boolean>} [elementCheckCache] - 判定缓存
 * @param {string} [pageMode] - 页面模式
 * @returns {boolean} 是否重要
 */
export function isElementImportant(target, elementCheckCache, pageMode) {
  if (target.nodeType !== Node.ELEMENT_NODE) {
    return false;
  }

  if (pageMode && pageAnalyzer.shouldSkipElementByPageMode(target, pageMode)) {
    return false;
  }

  if (elementCheckCache && elementCheckCache.has(target)) {
    return elementCheckCache.get(target);
  }

  let isImportant = false;

  if (!isImportant && pageMode) {
    switch (pageMode) {
      case 'issues':
      case 'pullRequests':
        isImportant =
          target.classList.contains('comment-body') ||
          target.classList.contains('timeline-comment-header');
        break;
      case 'wiki':
        isImportant =
          target.classList.contains('markdown-body') ||
          target.tagName === 'H1' ||
          target.tagName === 'H2';
        break;
      case 'search':
        isImportant = target.classList.contains('search-match') || target.classList.contains('f4');
        break;
      case 'codespaces':
        isImportant = target.classList.contains('codespace-status');
        break;
      default:
        break;
    }
  }

  if (elementCheckCache) {
    elementCheckCache.set(target, isImportant);
  }

  return isImportant;
}
