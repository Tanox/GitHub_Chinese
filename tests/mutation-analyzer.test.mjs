/**
 * DOM 观察器变化判定测试
 * @file tests/mutation-analyzer.test.mjs
 * @description 断言「按需展开」类页面（profile / settings 等）新增的带文本节点会触发翻译，
 *   同时 issues / search 等页面的既有严格判定不被放宽。
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body><main></main></body></html>', {
  pretendToBeVisual: true,
  url: 'https://github.com/sutchan?tab=repositories',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.NodeFilter = dom.window.NodeFilter;
globalThis.location = dom.window.location;

const { isMutationContentRelated } =
  await import('../src/userscript/page-monitor/domObserver/mutationAnalyzer.js');

after(() => dom.window.close());

/** 构造一条 childList mutation */
function childListMutation(addedNodes) {
  return {
    type: 'childList',
    target: dom.window.document.querySelector('main'),
    addedNodes,
    removedNodes: [],
  };
}

test('profile 模式下按需展开的带文本区块会触发翻译', () => {
  const form = dom.window.document.createElement('form');
  const label = dom.window.document.createElement('label');
  label.textContent = 'Social accounts';
  form.appendChild(label);

  assert.equal(isMutationContentRelated(childListMutation([form]), 'profile'), true);
  assert.equal(isMutationContentRelated(childListMutation([label]), 'dashboard'), true);
});

test('profile 模式下纯中文或无文本的新增节点不触发', () => {
  const box = dom.window.document.createElement('div');
  box.textContent = '现代化、高效的小区管理系统';
  const icon = dom.window.document.createElement('svg');

  assert.equal(isMutationContentRelated(childListMutation([box]), 'profile'), false);
  assert.equal(isMutationContentRelated(childListMutation([icon]), 'profile'), false);
});

test('已知页面的严格判定保持不变', () => {
  const plain = dom.window.document.createElement('div');
  plain.textContent = 'Some English copy here';
  assert.equal(isMutationContentRelated(childListMutation([plain]), 'issues'), false);

  const comment = dom.window.document.createElement('div');
  comment.className = 'comment-body';
  comment.textContent = 'Looks good';
  assert.equal(isMutationContentRelated(childListMutation([comment]), 'issues'), true);
});
