/**
 * 词典统计工具
 * @file src/utils/tools/dictionaryStats.js
 * @version 1.12.8
 * @description 与 src/lib/dictionary-processor.js（采集清洗子进程桥接）同名易混，
 *   此处仅做词典合并与统计，不涉及任何子进程调用。
 *   完成率口径：值为「待翻译: x」占位或空值的条目视为未翻译，与 coverage-report 一致；
 *   旧实现的未翻译数依赖浏览器端字符串扫描，服务端恒为 0，完成率永远是 100%。
 */
import { mergeAllDictionaries } from '../../dictionaries/index.js';

/** 待翻译占位前缀（与 collect-dict.cjs / coverage-report.ts 同一口径） */
const UNTRANSLATED_PREFIX = '待翻译: ';

export class DictionaryStats {
  static mergeDictionaries() {
    return mergeAllDictionaries();
  }

  static validateDictionary() {
    const dictionary = DictionaryStats.mergeDictionaries();
    const entries = Object.entries(dictionary);
    const total = entries.length;
    const untranslated = entries.filter(
      ([, value]) =>
        typeof value !== 'string' || !value.trim() || value.startsWith(UNTRANSLATED_PREFIX),
    ).length;
    const translated = total - untranslated;
    return {
      totalEntries: total,
      translatedEntries: translated,
      completionRate: total > 0 ? ((translated / total) * 100).toFixed(2) : '0.00',
    };
  }

  static showStatisticsInConsole() {
    const stats = DictionaryStats.validateDictionary();
    console.log('[GitHub 中文翻译] 词典统计');
    console.log(`📊 总条目数: ${stats.totalEntries}`);
    console.log(`✅ 已翻译条目: ${stats.translatedEntries}`);
    console.log(`📈 完成率: ${stats.completionRate}%`);
  }
}
