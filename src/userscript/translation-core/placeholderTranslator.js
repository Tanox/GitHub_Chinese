/**
 * 占位提示翻译模块
 * @file src/userscript/translation-core/placeholderTranslator.js
 * @description 搜索框、筛选框的提示语写在 placeholder 属性里，不是文本节点，
 *   元素翻译的整条链路都碰不到（「Find a repository…」「Type / to search」）。
 *   这里单独扫一遍 input / textarea，只改属性值，不动任何节点结构。
 */
import { dictionaryManager } from './dictionaryManager.js';

/** 只处理带 placeholder 的输入控件 */
const PLACEHOLDER_SELECTOR = 'input[placeholder], textarea[placeholder]';

/** 提示语普遍很短，过长的（如正文预填）不碰 */
const MAX_PLACEHOLDER_LENGTH = 120;

/** 已处理标记：避免同一控件被反复查询与改写 */
const MARK_ATTRIBUTE = 'data-github-zh-placeholder';

/**
 * 翻译范围内的占位提示
 * @param {Document|HTMLElement} [scope=document] - 查询范围
 * @returns {number} 实际改写的数量
 */
export function translatePlaceholders(scope = document) {
  const root = scope && typeof scope.querySelectorAll === 'function' ? scope : document;
  let translated = 0;

  root.querySelectorAll(PLACEHOLDER_SELECTOR).forEach((element) => {
    if (element.hasAttribute(MARK_ATTRIBUTE)) return;

    const raw = element.getAttribute('placeholder') || '';
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > MAX_PLACEHOLDER_LENGTH) return;

    const result = dictionaryManager.getTranslatedText(trimmed);
    if (!result || typeof result !== 'string' || result === trimmed) return;

    element.setAttribute('placeholder', result);
    element.setAttribute(MARK_ATTRIBUTE, '1');
    translated += 1;
  });

  return translated;
}
