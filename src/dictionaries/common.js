/**
 * 通用翻译词典（门面）
 * @file src/dictionaries/common.js
 * @description 通用分册由 registry.js 统一登记后在此合并，本文件不再维护 import 清单，
 *   新增通用分册只需在 registry.js 追加一行。
 */
import { COMMON_PARTS, mergeParts } from './registry.js';

/**
 * 全站通用词典（导航 / 仓库 / PR / Issue / 杂项）
 */
export const commonDictionary = mergeParts(COMMON_PARTS);
