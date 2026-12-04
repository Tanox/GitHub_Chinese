/**
 * 可见 UI 文本提取的共享规则（Node 侧）
 * @file src/lib/extract-shared.js
 * @description 供 jsdom 离线提取（extract-html-text.js）复用的跳过标签、噪声类名、作用域根解析
 *   与内容噪声判定。浏览器侧 extract-page-text.js 必须保持自包含——page.evaluate 序列化会丢失
 *   模块闭包（T26 回归），禁止 import 本模块，只能同步常量值并保留内联实现。
 */

/** 跳过非 UI 文本节点标签（与浏览器端一致） */
export const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'SVG',
  'HEAD',
  'LINK',
  'META',
  'TITLE',
  'CODE',
  'PRE',
  'TEXTAREA',
  'INPUT',
]);

/** GitHub 内容型容器（噪声）：文本多为代码 / 正文 / 评论，非 UI 文案 */
export const CONTENT_NOISE_CLASSES = [
  'markdown-body',
  'highlight',
  'blob-code',
  'CodeMirror',
  'js-comment-body',
  'timeline-comment',
  'diff-view',
  'comment-body',
];

/**
 * 解析提取作用域根集合：SPA 根 / 主内容区回退 body；
 * 主根之外的全局头部（header / .AppHeader / .js-header-wrapper）额外纳入（T18-c）
 * @param {Document} document - jsdom document
 * @returns {Element[]} 作用域根元素集合
 */
export function resolveScopeRoots(document) {
  const primary =
    document.querySelector('#react-app') ||
    document.querySelector('.application-main') ||
    document.body;
  /** @type {Element[]} */
  const roots = [primary];
  document.querySelectorAll('header, .AppHeader, .js-header-wrapper').forEach((h) => {
    if (!primary.contains(h)) roots.push(h);
  });
  return roots;
}

/**
 * 判断元素是否落在内容型容器内（噪声）
 * @param {Element} el - 待判断元素
 * @returns {boolean}
 */
export function isContentNoise(el) {
  const cls = typeof el.className === 'string' ? el.className : '';
  return CONTENT_NOISE_CLASSES.some((token) => cls.split(/\s+/).includes(token));
}
