/**
 * 模板规则用的日期格式化工具
 * @file src/userscript/translation-core/patternDates.js
 * @description 月份缩写/全称与「Dec 3」「Nov 30, 2026」这类日期片段的解析，
 *   供 patternRules.js 的规则回填时复用。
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

/** 正则里用的月份名分支：Jan|January|Feb|… */
export const MONTH_NAMES = Object.keys(MONTH_NUMBERS).join('|');

/** 月份名（缩写或全称）→ 数字；无法识别返回 null */
export function monthNumber(name) {
  return MONTH_NUMBERS[String(name).toLowerCase()] || null;
}

/** 日期里常见的序数后缀去掉后只留数字 */
export function dayNumber(raw) {
  return String(raw).replace(/(st|nd|rd|th)$/i, '');
}

/** 「Dec 3」「December 3rd」→「12 月 3 日」；无法识别返回 null */
export function formatMonthDay(text) {
  const m = new RegExp(`^(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?$`, 'i').exec(
    String(text).trim(),
  );
  if (!m) return null;
  const month = monthNumber(m[1]);
  if (!month) return null;
  return `${month} 月 ${dayNumber(m[2])} 日`;
}

/** 「Nov 30, 2026」→「2026 年 11 月 30 日」；无法识别返回 null */
export function formatFullDate(monthName, day, year) {
  const month = monthNumber(monthName);
  if (!month) return null;
  return `${year} 年 ${month} 月 ${dayNumber(day)} 日`;
}
