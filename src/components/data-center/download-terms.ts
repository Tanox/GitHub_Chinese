/**
 * 数据中心导出工具
 * @file src/components/data-center/download-terms.ts
 * @description 将清洗出的词条导出为 JSON 文件，委托统一的 `@/lib/download-json` 入口，
 *   避免在各组件内重复实现 Blob 下载与 URL 回收逻辑。
 */
import type { TermEntry } from '@/hooks/useCollector';
import { downloadJson } from '@/lib/download-json';

/**
 * 将词条导出为 JSON 文件
 * @param terms - 当前清洗出的词条
 */
export function downloadTermsAsJson(terms: TermEntry[]): void {
  downloadJson(`github-i18n-terms-${Date.now()}.json`, {
    exportedAt: new Date().toISOString(),
    total: terms.length,
    terms,
  });
}
