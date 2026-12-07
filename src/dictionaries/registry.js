/**
 * 词典分册清单（唯一来源）
 * @file src/dictionaries/registry.js
 * @description 所有词典分册在此登记：构建合并、覆盖率看板、门禁脚本共用同一份清单，
 *   避免「新增分册忘记接入」与「门禁按另一份名单校验」两类漂移。
 *   数组顺序即合并顺序，新增分册必须登记在此，并遵守 docs/coding-style.md §词典归属规则。
 */
import { navDictionary } from './common/nav.js';
import { repoDictionary } from './common/repo.js';
import { prDictionary } from './common/pr.js';
import { issueDictionary } from './common/issue.js';
import { miscOrganizationDictionary } from './common/miscOrganization.js';
import { miscMarketingDictionary } from './common/miscMarketing.js';
import { miscActionsDictionary } from './common/miscActions.js';
import { exploreDictionary } from './explore.js';

/**
 * @typedef {{ group: 'common'|'page', name: string, dict: Record<string, string> }} DictionaryPart
 */

/** @type {DictionaryPart[]} 顺序即合并顺序 */
export const DICTIONARY_PARTS = [
  { group: 'common', name: 'nav', dict: navDictionary },
  { group: 'common', name: 'repo', dict: repoDictionary },
  { group: 'common', name: 'pr', dict: prDictionary },
  { group: 'common', name: 'issue', dict: issueDictionary },
  { group: 'common', name: 'miscOrganization', dict: miscOrganizationDictionary },
  { group: 'common', name: 'miscMarketing', dict: miscMarketingDictionary },
  { group: 'common', name: 'miscActions', dict: miscActionsDictionary },
  { group: 'page', name: 'explore', dict: exploreDictionary },
];

/** 全站通用分册（跨页面复用，不含页面专有文案） */
export const COMMON_PARTS = DICTIONARY_PARTS.filter((part) => part.group === 'common');

/** 页面专有分册 */
export const PAGE_PARTS = DICTIONARY_PARTS.filter((part) => part.group === 'page');

/**
 * 按清单顺序合并若干分册
 * @param {DictionaryPart[]} parts - 分册清单
 * @returns {Record<string, string>} 合并后的词典
 */
export function mergeParts(parts) {
  return Object.assign({}, ...parts.map((part) => part.dict));
}
