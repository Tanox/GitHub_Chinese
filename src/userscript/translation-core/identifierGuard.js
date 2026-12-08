/**
 * 标识符识别模块
 * @file src/userscript/translation-core/identifierGuard.js
 * @description 判断文本是否属于仓库名 / 分支名 / topic 这类标识符。
 * 这类文本只认整串精确匹配，不做 Trie 部分匹配，避免被词条拆成中英混排。
 */

/** 形如 owner/repo 的标识符（"Tanox/OpenPNR" 会被 "Open" 命中去翻成 "Tanox/打开PNR"） */
const SLASH_IDENTIFIER_PATTERN = /^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)+$/;

/** 连字符/下划线连接的多段标识符（"JD-Auction-Search" → "JD-Auction-搜索"，"DNS_Shield" 同理） */
const DASHED_IDENTIFIER_PATTERN = /^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)+$/;

/** 驼峰标识符（"SmartHomeQuote" 会被 "Home" 命中去翻成 "Smart首页Quote"）；界面文案极少是这种形态 */
const CAMEL_IDENTIFIER_PATTERN = /^[A-Z][a-z0-9]*(?:[A-Z][a-z0-9]*)+$/;

/**
 * 是否为标识符类文本（应跳过部分匹配）
 * @param {string} text 待判定文本
 * @returns {boolean}
 */
export function isIdentifierLikeText(text) {
  return (
    SLASH_IDENTIFIER_PATTERN.test(text) ||
    DASHED_IDENTIFIER_PATTERN.test(text) ||
    CAMEL_IDENTIFIER_PATTERN.test(text)
  );
}
