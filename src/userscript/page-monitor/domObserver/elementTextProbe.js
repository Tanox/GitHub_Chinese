/**
 * 新增节点文本探测
 * @file src/userscript/page-monitor/domObserver/elementTextProbe.js
 * @description 判断新插入的元素里是否含有需要翻译的英文文本。
 *   用于 profile / dashboard / settings 这类「内容按需展开」的页面：
 *   原先 childList 一律判 false，展开后的表单与列表永远不会被翻译。
 */

/** 探测节点数量上限，避免超大容器被逐个文本扫描 */
const MAX_TEXT_PROBE_NODES = 60;

/** NodeFilter.SHOW_TEXT 的常量，个别环境没有 NodeFilter 全局 */
const SHOW_TEXT_NODE_FILTER = 4;

/**
 * 新增元素里是否含有需要翻译的英文文本
 * @param {HTMLElement} element - 新增的元素节点
 * @param {number} minLength - 该页面的最小文本长度
 * @returns {boolean} 找到第一段「够长且含拉丁字母」的文本即返回 true
 */
export function containsTranslatableText(element, minLength) {
  if (!element || !element.ownerDocument) return false;

  const walker = element.ownerDocument.createTreeWalker(element, SHOW_TEXT_NODE_FILTER);
  let checked = 0;
  let node = walker.nextNode();

  while (node && checked < MAX_TEXT_PROBE_NODES) {
    checked += 1;
    const text = (node.nodeValue || '').trim();
    if (text.length >= minLength && /[A-Za-z]/.test(text)) return true;
    node = walker.nextNode();
  }

  return false;
}
