/**
 * 动态文案翻译模块
 * @file src/userscript/translation-core/patternTranslations.js
 * @description 词典只能整串精确命中，而 GitHub 的统计类文案带变量：
 *   「12,894 contributions in the last year」「Created 338 commits in 21 repositories」。
 *   这里用「数字占位 + 模板回填」处理这类句子，保持离线、不改布局——
 *   只把匹配到的整串文本替换成中文模板，变量原样回填。
 *   识别与回填用的规则表在 patternRules.js。
 */
import { PATTERN_RULES } from './patternRules.js';
import { formatMonthDay } from './patternDates.js';

export { formatMonthDay };

/** 辅助技术专用文本（sr-only 等）不参与整串匹配 */
const VISUALLY_HIDDEN_PATTERN = /sr-only|srOnly|VisuallyHidden|visually-hidden/;

/** NodeFilter.SHOW_TEXT 的数值常量（个别运行环境没有 NodeFilter 全局） */
const SHOW_TEXT_NODES = 4;

/** 统计类文案默认的文本节点上限，超过即判为“太碎、可能是列表容器” */
const DEFAULT_MAX_TEXT_NODES = 8;

/**
 * 收集元素内参与模板匹配的文本节点
 * @param {HTMLElement} element - 目标元素
 * @param {number} [maxNodes] - 节点数上限
 * @returns {Node[]|null} 文本节点列表；无节点或超过上限返回 null
 * @description 跳过 sr-only 这类只给读屏用的文本：GitHub 把「Expand」等
 *   辅助说明塞在同一按钮里，带上它们整句就对不上模板了。
 */
export function collectPatternTextNodes(element, maxNodes = DEFAULT_MAX_TEXT_NODES) {
  if (!element || !element.ownerDocument) return null;
  const walker = element.ownerDocument.createTreeWalker(element, SHOW_TEXT_NODES);
  const nodes = [];

  while (walker.nextNode()) {
    const node = walker.currentNode;
    let parent = node.parentElement;
    let hidden = false;
    while (parent && parent !== element) {
      const cls = parent.getAttribute ? parent.getAttribute('class') : null;
      if (cls && VISUALLY_HIDDEN_PATTERN.test(cls)) {
        hidden = true;
        break;
      }
      parent = parent.parentElement;
    }
    if (hidden) continue;
    if (!(node.nodeValue || '').trim()) continue;
    nodes.push(node);
    if (nodes.length > maxNodes) return null;
  }

  return nodes.length ? nodes : null;
}

/**
 * 元素内可参与模板匹配的整串文本（与 collectPatternTextNodes 同口径）
 * @param {HTMLElement} element - 目标元素
 * @param {number} [maxNodes] - 节点数上限
 * @returns {string} 拼接后的文本；无可用节点返回空串
 */
export function patternTextOf(element, maxNodes = DEFAULT_MAX_TEXT_NODES) {
  const nodes = collectPatternTextNodes(element, maxNodes);
  if (!nodes) return '';
  return nodes
    .map((node) => node.nodeValue || '')
    .join('')
    .trim();
}

/**
 * 按规则表翻译动态文案
 * @param {string} text - 已 trim 的文本
 * @returns {string|null} 命中返回译文，未命中返回 null
 */
export function translateByPattern(text) {
  if (!text || typeof text !== 'string') return null;
  const source = text.trim();
  if (!source) return null;

  for (const rule of PATTERN_RULES) {
    let match;
    try {
      match = rule.re.exec(source);
    } catch (_error) {
      continue;
    }
    if (!match) continue;
    const translated = rule.build(match);
    if (translated) return translated;
  }
  return null;
}
