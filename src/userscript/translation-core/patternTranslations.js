/**
 * 动态文案翻译模块
 * @file src/userscript/translation-core/patternTranslations.js
 * @description 词典只能整串精确命中，而 GitHub 的统计类文案带变量：
 *   「12,894 contributions in the last year」「Created 338 commits in 21 repositories」。
 *   这里用「数字占位 + 模板回填」处理这类句子，保持离线、不改布局——
 *   只把匹配到的整串文本替换成中文模板，变量原样回填。
 */

/** 月份全称与缩写 → 中文月份数字 */
const MONTH_NUMBERS = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const MONTH_NAMES = Object.keys(MONTH_NUMBERS).join('|');

/** 英文类数字串：可含千分位逗号 */
const NUM = '[\\d,]+';

/** 日期里常见的序数后缀去掉后只留数字 */
function dayNumber(raw) {
  return String(raw).replace(/(st|nd|rd|th)$/i, '');
}

/** 「Dec 3」「December 3rd」→「12 月 3 日」；无法识别返回 null */
export function formatMonthDay(text) {
  const m = new RegExp(`^(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?$`, 'i').exec(
    String(text).trim(),
  );
  if (!m) return null;
  const month = MONTH_NUMBERS[m[1].toLowerCase()];
  if (!month) return null;
  return `${month} 月 ${dayNumber(m[2])} 日`;
}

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
 * 规则表：re 负责识别，build 负责回填。
 * 顺序即优先级，逐条试到命中为止。
 */
export const PATTERN_RULES = [
  {
    name: 'contributions-in-last-year',
    re: new RegExp(`^(${NUM})\\s*contributions?\\s*in\\s*the\\s*last\\s*year$`, 'i'),
    build: (m) => `过去一年 ${m[1]} 次贡献`,
  },
  {
    name: 'created-commits-in-repositories',
    re: new RegExp(
      `^Created\\s*(${NUM})\\s*commits?\\s*in\\s*(${NUM})\\s*repositor(?:y|ies)$`,
      'i',
    ),
    build: (m) => `创建了 ${m[1]} 次提交，涉及 ${m[2]} 个仓库`,
  },
  {
    name: 'created-repositories',
    re: new RegExp(`^Created\\s*(${NUM})\\s*repositor(?:y|ies)$`, 'i'),
    build: (m) => `创建了 ${m[1]} 个仓库`,
  },
  {
    name: 'contribution-date',
    re: new RegExp(`^This contribution was made on (${MONTH_NAMES})\\s+(\\d{1,2})$`, 'i'),
    build: (m) => `此贡献产生于 ${formatMonthDay(`${m[1]} ${m[2]}`)}`,
  },
  {
    name: 'month-and-year',
    re: new RegExp(`^(${MONTH_NAMES})\\s+(\\d{4})$`, 'i'),
    build: (m) => {
      const month = MONTH_NUMBERS[m[1].toLowerCase()];
      return month ? `${m[2]} 年 ${month} 月` : null;
    },
  },
  {
    name: 'contributions-on-date',
    re: new RegExp(
      `^(${NUM})\\s*contributions?\\s*on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\.?$`,
      'i',
    ),
    build: (m) => {
      const date = formatMonthDay(`${m[2]} ${m[3]}`);
      return date ? `${m[1]} 次贡献，${date}` : null;
    },
  },
  {
    name: 'no-contributions-on-date',
    re: new RegExp(
      `^No\\s*contributions?\\s*on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\.?$`,
      'i',
    ),
    build: (m) => {
      const date = formatMonthDay(`${m[1]} ${m[2]}`);
      return date ? `${date}无贡献` : null;
    },
  },
];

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
