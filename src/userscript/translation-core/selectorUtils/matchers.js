/**
 * 翻译元素选择匹配模块
 * @file src/userscript/translation-core/selectorUtils/matchers.js
 */
import { SKIP_TAGS, SKIP_CLASS_PATTERNS, SKIP_ID_PATTERNS } from './patterns.js';

export function isSkipTag(tagName) {
  return SKIP_TAGS.includes(tagName.toLowerCase());
}

export function hasSkipClass(className) {
  if (!className) return false;
  if (typeof className !== 'string') return false;
  return SKIP_CLASS_PATTERNS.some((pattern) => pattern.test(className));
}

export function hasSkipId(id) {
  if (!id) return false;
  return SKIP_ID_PATTERNS.some((pattern) => pattern.test(id));
}

export function isHiddenElement(element) {
  if (!element) return true;
  if (element.hidden) return true;

  // checkVisibility 是浏览器内建判定，走渲染树的可见性缓存；
  // 旧实现对每个候选元素调用 getComputedStyle，数千元素会强制反复样式计算，
  // 主线程被占满后 GitHub 的懒加载与骨架屏替换无法完成（页面看起来没加载完）
  if (typeof element.checkVisibility === 'function') {
    try {
      return !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    } catch (_error) {
      // 参数不被支持时回退到样式判定
    }
  }

  const computedStyle = window.getComputedStyle(element);
  return (
    computedStyle.display === 'none' ||
    computedStyle.visibility === 'hidden' ||
    computedStyle.opacity === '0'
  );
}

/** 只统计元素自身的直接文本子节点，避免为判定内容而遍历整棵子树 */
export function getDirectText(element) {
  let text = '';
  for (const node of element.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.nodeValue) {
      text += node.nodeValue;
    }
  }
  return text.trim();
}

export function isNumericOrSpecialOnly(text) {
  return /^[0-9.,\s()[\]{}/*^$#@!~`|:;"'?>+-]+$/i.test(text);
}
