/**
 * 页面可见 UI 文本提取（Node 侧，jsdom）
 * @file src/lib/extract-html-text.js
 * @version 1.13.28
 * @date 2026-11-06
 * @description T18-b：离线段提取器，复用与浏览器端 extractPageText 一致的降噪策略，
 *   供 HAR / 会话导入等无需启动浏览器的采集路径使用。基于 jsdom 构造 DOM，作用域优先
 *   #react-app / .application-main，跳过 script/style 等内容噪声；不做 CSS display 判定
 *   （静态导入场景无法获取计算样式，以属性（aria-hidden / hidden）降噪为主）。
 */

import { JSDOM } from 'jsdom';
import { SKIP_TAGS, isContentNoise, resolveScopeRoots } from './extract-shared.js';

/**
 * 从 HTML 字符串提取可见 UI 文本块（Node 侧）
 * @param {string} html - 页面 HTML
 * @param {{ minLength?: number, maxLength?: number }} [options] - 文本长度区间（含）
 * @returns {string[]} 文本块列表
 */
export function extractVisibleText(html, { minLength = 2, maxLength = 300 } = {}) {
  if (!html || typeof html !== 'string') return [];
  const dom = new JSDOM(html);
  try {
    return collectVisibleText(dom.window, minLength, maxLength);
  } finally {
    // 每个 HTML 页面都会创建一个 jsdom window，批量 HAR 导入时必须显式释放
    dom.window.close();
  }
}

/**
 * 在 jsdom window 内遍历文本节点（与生命周期管理解耦，便于测试）
 * @param {import('jsdom').DOMWindow} win - jsdom window
 * @param {number} minLength - 文本最小长度
 * @param {number} maxLength - 文本最大长度
 * @returns {string[]} 文本块列表
 */
function collectVisibleText(win, minLength, maxLength) {
  const { document, NodeFilter } = win;
  const roots = resolveScopeRoots(document);
  const collected = [];
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      const text = (node.textContent ?? '').trim();
      if (text.length >= minLength && text.length <= maxLength) {
        let el = node.parentElement;
        let skip = false;
        while (el && el !== root) {
          if (SKIP_TAGS.has(el.tagName) || isContentNoise(el)) {
            skip = true;
            break;
          }
          if (el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('hidden')) {
            skip = true;
            break;
          }
          el = el.parentElement;
        }
        if (!skip) collected.push(text);
      }
      node = walker.nextNode();
    }
  }
  return collected;
}
