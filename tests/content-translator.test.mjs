/**
 * 页面内容翻译回归测试
 * @file tests/content-translator.test.mjs
 * @description 断言正文补译只替换词典命中的文本节点：代码块、链接地址、开关关闭时保持原文。
 */
/* global document */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.NodeFilter = dom.window.NodeFilter;

const { CONFIG } = await import('../src/userscript/config/index.js');
const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { contentTranslator } =
  await import('../src/userscript/translation-core/contentTranslator.js');

dictionaryManager.init();

after(() => {
  dom.window.close();
});

/**
 * 构造一个正文容器
 * @param {string} inner - 容器 HTML
 * @returns {HTMLElement} 正文容器
 */
function buildReadme(inner) {
  const readme = document.createElement('article');
  readme.className = 'markdown-body';
  readme.innerHTML = inner;
  document.body.appendChild(readme);
  return readme;
}

test('正文里的词典词条被替换，代码块与链接地址保持原文', () => {
  const readme = buildReadme(
    [
      '<h2>Pull requests</h2>',
      '<p>Settings</p>',
      '<pre><code>Settings</code></pre>',
      '<p><a href="https://example.com/Settings">https://example.com/Settings</a></p>',
    ].join(''),
  );

  contentTranslator.translate([readme]);

  assert.equal(readme.querySelector('h2').textContent, '拉取请求');
  assert.equal(readme.querySelectorAll('p')[0].textContent, '设置');
  assert.equal(readme.querySelector('code').textContent, 'Settings');
  assert.equal(readme.querySelector('a').textContent, 'https://example.com/Settings');
});

test('关闭 contentTranslation 开关时正文保持原文', () => {
  const original = CONFIG.performance.enableContentTranslation;
  CONFIG.performance.enableContentTranslation = false;

  const readme = buildReadme('<p>Issues</p>');
  contentTranslator.translate([readme]);

  assert.equal(readme.querySelector('p').textContent, 'Issues');
  CONFIG.performance.enableContentTranslation = original;
});

test('同一文本节点不会在二次遍历中被重复改写', () => {
  const readme = buildReadme('<p>New repository</p>');
  contentTranslator.translate([readme]);
  const first = readme.querySelector('p').textContent;
  contentTranslator.translate([readme]);

  assert.equal(readme.querySelector('p').textContent, first);
  assert.equal(first, '新建仓库');
});
