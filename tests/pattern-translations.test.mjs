/**
 * 动态文案模板翻译测试
 * @file tests/pattern-translations.test.mjs
 * @description 断言带变量的统计文案（贡献数、提交数、仓库数、日期）走模板回填，
 *   且普通文本与仓库名不会被模板误伤。
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.NodeFilter = dom.window.NodeFilter;

const { translateByPattern, formatMonthDay } =
  await import('../src/userscript/translation-core/patternTranslations.js');
const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');

dictionaryManager.init();

after(() => dom.window.close());

test('过去一年贡献数走模板', () => {
  assert.equal(
    translateByPattern('12,894 contributions in the last year'),
    '过去一年 12,894 次贡献',
  );
  assert.equal(
    translateByPattern('12,894contributions in the last year'),
    '过去一年 12,894 次贡献',
  );
});

test('创建提交与仓库数走模板', () => {
  assert.equal(
    translateByPattern('Created 338 commits in 21 repositories'),
    '创建了 338 次提交，涉及 21 个仓库',
  );
  assert.equal(
    translateByPattern('Created 1 commit in 1 repository'),
    '创建了 1 次提交，涉及 1 个仓库',
  );
  assert.equal(translateByPattern('Created 2 repositories'), '创建了 2 个仓库');
});

test('贡献日期与「月份 年份」走模板', () => {
  assert.equal(
    translateByPattern('This contribution was made on Dec 3'),
    '此贡献产生于 12 月 3 日',
  );
  assert.equal(translateByPattern('December 2026'), '2026 年 12 月');
  assert.equal(formatMonthDay('December 7th'), '12 月 7 日');
});

test('贡献统计 tooltip 走模板', () => {
  assert.equal(translateByPattern('2 contributions on December 7th.'), '2 次贡献，12 月 7 日');
  assert.equal(translateByPattern('No contributions on January 25th.'), '1 月 25 日无贡献');
});

test('普通文本与仓库名不被模板误伤', () => {
  assert.equal(translateByPattern('Repositories'), null);
  assert.equal(translateByPattern('sutchan/GitHub_Chinese'), null);
  assert.equal(translateByPattern('Create new repository'), null);
});

test('相对时间与更新提示走模板', () => {
  assert.equal(translateByPattern('Updated 7 minutes ago'), '更新于 7 分钟前');
  assert.equal(translateByPattern('Updated 1 hour ago'), '更新于 1 小时前');
  assert.equal(translateByPattern('Updated just now'), '刚刚更新');
  assert.equal(translateByPattern('Updated yesterday'), '更新于昨天');
  assert.equal(translateByPattern('Updated last week'), '更新于上周');
  assert.equal(translateByPattern('Updated Nov 30, 2026'), '更新于 2026 年 11 月 30 日');
  assert.equal(translateByPattern('Updated December 8, 2026'), '更新于 2026 年 12 月 8 日');
  assert.equal(translateByPattern('Nov 30, 2026'), '2026 年 11 月 30 日');
  assert.equal(translateByPattern('yesterday'), '昨天');
  assert.equal(translateByPattern('3 days ago'), '3 天前');
});

test('语言名不会被短词条拆开', () => {
  assert.equal(dictionaryManager.getTranslatedText('TypeScript'), 'TypeScript');
  assert.equal(dictionaryManager.getTranslatedText('JavaScript'), 'JavaScript');
  assert.equal(dictionaryManager.getTranslatedText('Dart'), 'Dart');
  // 短词条 Type 本身照常翻译（筛选按钮）
  assert.equal(dictionaryManager.getTranslatedText('Type'), '类型');
});

test('仓库名与标识符不被拆词翻译', () => {
  assert.equal(dictionaryManager.getTranslatedText('JD-Auction-Search'), null);
  assert.equal(dictionaryManager.getTranslatedText('SmartHomeQuote'), null);
  assert.equal(dictionaryManager.getTranslatedText('DNS_Shield'), null);
  assert.equal(dictionaryManager.getTranslatedText('my-service-dashboard'), null);
  // 普通界面文案仍走部分匹配
  assert.equal(dictionaryManager.getTranslatedText('Repositories'), '仓库');
});

test('许可证整串命中，不再残留 Public', () => {
  assert.equal(
    dictionaryManager.getTranslatedText('GNU Affero General Public License v3.0'),
    'GNU Affero 通用公共许可证 v3.0',
  );
  assert.equal(
    dictionaryManager.getTranslatedText('GNU General Public License v3.0'),
    'GNU 通用公共许可证 v3.0',
  );
});

test('占位提示按词典改写 placeholder 属性', async () => {
  const { translatePlaceholders } =
    await import('../src/userscript/translation-core/placeholderTranslator.js');
  const body = dom.window.document.body;
  const input = dom.window.document.createElement('input');
  input.setAttribute('placeholder', 'Find a repository…');
  const other = dom.window.document.createElement('input');
  other.setAttribute('placeholder', 'user/repo name');
  body.appendChild(input);
  body.appendChild(other);

  assert.equal(translatePlaceholders(body), 1);
  assert.equal(input.getAttribute('placeholder'), '查找仓库…');
  assert.equal(other.getAttribute('placeholder'), 'user/repo name');
});

test('Starred 精确命中，不再被拆成「星标red」', () => {
  assert.equal(dictionaryManager.getTranslatedText('Starred'), '星标');
});

test('词典查询对模板文案生效，且词典精确命中优先', () => {
  assert.equal(
    dictionaryManager.getTranslatedText('12,894 contributions in the last year'),
    '过去一年 12,894 次贡献',
  );
  assert.equal(dictionaryManager.getTranslatedText('Settings'), '设置');
});
