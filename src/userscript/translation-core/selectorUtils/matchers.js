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

/**
 * 判定是否为「用户自定义标签」（Issue / PR 上的 label）
 * @param {HTMLElement} element - 目标元素
 * @returns {boolean} 是否应跳过
 * @description Label 组件既承载用户标签（`bug`、`help wanted`，不可翻译），
 *   也承载仓库可见性徽章（`Public` / `Private`，属于界面文案）。
 *   区分依据是自定义色：用户标签会带 `--label-r/--label-g/--label-b` 内联变量，
 *   徽章只有 `Label--secondary` 这类预设样式。旧版用 `/label/` 一刀切，
 *   连 `Button-label`、`p-label`、`UnderlineNav-item-label` 这些文案容器一起挡掉了。
 */
export function isUserLabelElement(element) {
  if (!element) return false;
  const className = element.className;
  if (!className || typeof className !== 'string') return false;
  if (!/(^|\s)Label(\s|--|$)/.test(className)) return false;
  const style = element.getAttribute('style') || '';
  return style.includes('--label-');
}

export function isHiddenElement(element) {
  if (!element) return true;
  if (element.hidden) return true;

  // checkVisibility 是浏览器内建判定，走渲染树的可见性缓存；
  // 旧实现对每个候选元素调用 getComputedStyle，数千元素会强制反复样式计算，
  // 主线程被占满后 GitHub 的懒加载与骨架屏替换无法完成（页面看起来没加载完）
  // 注意不要传 checkOpacity：GitHub 的下拉弹层用 opacity 淡入，
  // 动画期间元素被判「隐藏」后就不再翻（SelectMenu 一直停在英文）
  if (typeof element.checkVisibility === 'function') {
    try {
      return !element.checkVisibility({ checkVisibilityCSS: true });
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
