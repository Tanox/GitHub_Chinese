/**
 * GitHub 菜单链接结构回归测试
 * @file tests/menu-structure.test.mjs
 * @description 覆盖汉堡菜单 / 头像下拉 / 仓库 tab 的真实 DOM 结构：
 *   `<a><span><svg/></span><span>Issues</span></a>` —— 图标 span 不得进入候选、
 *   文本 span 命中词典，且图标节点不被摘除或替换。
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

// jsdom 未实现 checkVisibility，桩成「除 hidden 外均可见」，与浏览器语义对齐
dom.window.HTMLElement.prototype.checkVisibility = function checkVisibility() {
  return !this.hasAttribute('hidden');
};

const { dictionaryManager } =
  await import('../src/userscript/translation-core/dictionaryManager.js');
const { elementTranslator } =
  await import('../src/userscript/translation-core/elementTranslator/index.js');
const { elementSelector } = await import('../src/userscript/translation-core/elementSelector.js');
const { default: virtualDomManager } = await import('../src/userscript/core/virtualDom/index.js');

dictionaryManager.init();

// 虚拟 DOM 管理器在构造时启动了 60s 自动清理定时器，会阻止测试进程退出
after(() => {
  virtualDomManager.stopAutoCleanup();
  virtualDomManager.clear();
  dom.window.close();
});

test('GitHub 菜单链接：图标 span 不被改写，文本 span 命中词典', () => {
  const link = document.createElement('a');
  link.className = 'prc-components-UnderlineItem-7fP-n';

  const iconSpan = document.createElement('span');
  const svg = document.createElement('svg');
  iconSpan.appendChild(svg);

  const textSpan = document.createElement('span');
  textSpan.textContent = 'Issues';

  link.appendChild(iconSpan);
  link.appendChild(textSpan);
  document.body.appendChild(link);

  const candidates = elementSelector.getElementsToTranslate(link);
  assert.ok(candidates.includes(textSpan), '菜单文本 span 应进入候选');
  assert.ok(!candidates.includes(iconSpan), '图标 span 不得进入候选');
  assert.ok(!candidates.includes(link), '直接文本为空的链接容器不得进入候选');

  elementTranslator.translateElement(textSpan);

  assert.equal(textSpan.textContent, '问题');
  assert.equal(iconSpan.firstChild, svg, '图标节点不得被摘除或替换');
});

test('下拉菜单词条照常命中：Profile / Pull requests', () => {
  const dropdown = document.createElement('div');
  dropdown.className = 'dropdown-menu';

  const profile = document.createElement('a');
  const profileLabel = document.createElement('span');
  profileLabel.textContent = 'Profile';
  profile.appendChild(profileLabel);

  const pr = document.createElement('a');
  const prLabel = document.createElement('span');
  prLabel.textContent = 'Pull requests';
  pr.appendChild(prLabel);

  dropdown.appendChild(profile);
  dropdown.appendChild(pr);
  document.body.appendChild(dropdown);

  elementTranslator.translateElement(profileLabel);
  elementTranslator.translateElement(prLabel);

  assert.equal(profileLabel.textContent, '个人资料');
  assert.equal(prLabel.textContent, '拉取请求');
});
