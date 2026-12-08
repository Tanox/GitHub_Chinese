/**
 * 动态文案规则表
 * @file src/userscript/translation-core/patternRules.js
 * @description 与 patternTranslations.js 分工：这里只放「怎么识别、怎么回填」，
 *   那边负责在页面上收集文本节点、按整串匹配。
 *   规则顺序即优先级，靠前的先试——「Updated 7 minutes ago」必须排在裸的
 *   「7 minutes ago」之前，否则前半截会被吞掉。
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

/** 英文时间单位的单复数 → 中文 */
const TIME_UNITS = {
  second: '秒',
  minute: '分钟',
  hour: '小时',
  day: '天',
  week: '周',
  month: '个月',
  year: '年',
};

const TIME_UNIT_NAMES = Object.keys(TIME_UNITS).join('|');

/** 相对时间短语：7 minutes ago → 7 分钟前；Updated 1 hour ago → 更新于 1 小时前 */
function relativeTime(match, amountIndex, unitIndex) {
  const unit = TIME_UNITS[String(match[unitIndex]).toLowerCase()];
  if (!unit) return null;
  return `${match[amountIndex]} ${unit}前`;
}

/** 规则表：re 负责识别，build 负责回填 */
export const PATTERN_RULES = [
  {
    name: 'contributions-in-last-year',
    re: new RegExp(`^(${NUM})\\s*contributions?\\s*in\\s*the\\s*last\\s*year$`, 'i'),
    build: (m) => `过去一年 ${m[1]} 次贡献`,
  },
  {
    name: 'created-commits-in-repositories',
    re: new RegExp(
      `^Created\\s+(${NUM})\\s+commit(?:s)?\\s+in\\s+(${NUM})\\s+repositor(?:y|ies)$`,
      'i',
    ),
    build: (m) => `创建了 ${m[1]} 次提交，涉及 ${m[2]} 个仓库`,
  },
  {
    name: 'created-repositories',
    re: new RegExp(`^Created\\s+(${NUM})\\s+repositor(?:y|ies)$`, 'i'),
    build: (m) => `创建了 ${m[1]} 个仓库`,
  },
  {
    name: 'contribution-date',
    re: new RegExp(
      `^This\\s+contribution\\s+was\\s+made\\s+on\\s+(${MONTH_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\.?$`,
      'i',
    ),
    build: (m) => {
      const date = formatMonthDay(`${m[1]} ${m[2]}`);
      return date ? `此贡献产生于 ${date}` : null;
    },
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
  {
    name: 'updated-ago',
    re: new RegExp(`^Updated\\s+(\\d+)\\s*(${TIME_UNIT_NAMES})s?\\s*ago$`, 'i'),
    build: (m) => {
      const rel = relativeTime(m, 1, 2);
      return rel ? `更新于 ${rel}` : null;
    },
  },
  {
    name: 'updated-just-now',
    re: /^Updated\s+just\s+now$/i,
    build: () => '刚刚更新',
  },
  {
    name: 'relative-time',
    re: new RegExp(`^(\\d+)\\s*(${TIME_UNIT_NAMES})s?\\s*ago$`, 'i'),
    build: (m) => relativeTime(m, 1, 2),
  },
];
