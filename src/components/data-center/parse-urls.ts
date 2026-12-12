/**
 * 批量 URL 输入解析（纯函数，无 React 依赖）
 * @file src/components/data-center/parse-urls.ts
 * @description 逐行去空白、过滤非 http(s) 绝对地址、按字符串去重并保留首次出现，
 *   供提交批量采集与输入计数共用同一套归一化规则，避免两处判定不一致。
 */

/** 合法采集 URL 形态：http/https 绝对地址（拒绝协议相对、file、相对路径等） */
const URL_RE = /^https?:\/\//;

/**
 * 解析多行 URL 输入
 * @param raw - 多行输入文本（每行一个 URL）
 * @returns 归一化后的 URL 列表（已 trim、过滤、去重）
 */
export function parseUrls(raw: string): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!URL_RE.test(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    urls.push(trimmed);
  }
  return urls;
}
