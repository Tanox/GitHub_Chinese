/**
 * DOM 观察器重要元素判定测试
 * @file tests/observer-trigger.test.mjs
 * @description 守卫 Text 节点进入元素判定链路时不抛 TypeError；
 *   缓存参数必须是 WeakMap，数组会让 `.has` 抛错导致快捷路径永不触发翻译。
 */
/* global document */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body><main></main></body></html>', {
  pretendToBeVisual: true,
  url: 'https://github.com/sutchan/GitHub_Chinese/issues',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.NodeFilter = dom.window.NodeFilter;
globalThis.location = dom.window.location;

const { isElementImportant, isElementIgnored } =
  await import('../src/userscript/page-monitor/domObserver/elementChecker.js');
const { detectImportantChanges } =
  await import('../src/userscript/page-monitor/domObserver/trigger.js');

after(() => dom.window.close());

test('Text 节点进入重要元素判定时返回 false 且不抛错', () => {
  const textNode = document.createTextNode('Insights');
  assert.equal(isElementImportant(textNode, new WeakMap(), 'issues'), false);
  assert.equal(isElementIgnored(textNode, new WeakMap(), 'issues'), false);
});

test('detectImportantChanges 混合 Element 与 Text 节点变更不抛错', () => {
  const textNode = document.createTextNode('Settings');
  const comment = document.createElement('div');
  comment.className = 'comment-body';
  comment.textContent = 'Looks good';

  const mutations = [
    { type: 'characterData', target: textNode, oldValue: null, addedNodes: [], removedNodes: [] },
    {
      type: 'childList',
      target: document.querySelector('main'),
      addedNodes: [comment],
      removedNodes: [],
    },
  ];

  assert.equal(detectImportantChanges(mutations, 'issues'), true);
});

test('issues 模式普通新增元素不触发重要变更', () => {
  const plain = document.createElement('div');
  plain.textContent = 'Plain copy';
  const mutations = [
    {
      type: 'childList',
      target: document.querySelector('main'),
      addedNodes: [plain],
      removedNodes: [],
    },
  ];
  assert.equal(detectImportantChanges(mutations, 'issues'), false);
});
