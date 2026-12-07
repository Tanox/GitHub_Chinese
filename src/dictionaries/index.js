/**
 * 翻译词典合并模块
 * @file src/dictionaries/index.js
 * @description 对外暴露两套结构：`translationModule` 供按组取词（工作台按模块统计），
 *   `mergeAllDictionaries()` 供运行时构建扁平查询表。分册清单见 registry.js。
 */
import { DICTIONARY_PARTS, PAGE_PARTS, mergeParts } from './registry.js';
import { commonDictionary } from './common.js';

/**
 * 翻译词典对象，按「通用 / 页面专有」分组暴露
 */
export const translationModule = {
  common: commonDictionary,
  ...Object.fromEntries(PAGE_PARTS.map((part) => [part.name, part.dict])),
};

/**
 * 合并所有词典为一个完整的词典对象（分册顺序取自 registry.js）
 * @returns {Record<string, string>} 合并后的词典
 */
export function mergeAllDictionaries() {
  return mergeParts(DICTIONARY_PARTS);
}
