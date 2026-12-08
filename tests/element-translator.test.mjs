/**
 * 翻译器 DOM 安全回归测试
 * @file tests/element-translator.test.mjs
 * @description 覆盖「只改文本、不搬移 DOM」的修复约束：
 *   旧实现把每个子元素 removeChild 到 fragment 再回插，在 GitHub 这类 React 页面上
 *   会打断组件的渲染流程（页面停在骨架屏）。这里用 jsdom 真实 DOM 断言结构保持不变。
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
const { VirtualNode } = await import('../src/userscript/core/virtualDom/node.js');
const { default: virtualDomManager } = await import('../src/userscript/core/virtualDom/index.js');

dictionaryManager.init();

// 虚拟 DOM 管理器在构造时启动了 60s 自动清理定时器，会阻止测试进程退出
after(() => {
  virtualDomManager.stopAutoCleanup();
  virtualDomManager.clear();
  dom.window.close();
});

test('翻译只改文本节点，不摘除、不重排子元素', () => {
  const host = document.createElement('div');
  const span = document.createElement('span');
  const textNode = document.createTextNode('Sign in');
  const badge = document.createElement('b');
  badge.textContent = 'now';
  span.appendChild(textNode);
  span.appendChild(badge);
  host.appendChild(span);
  document.body.appendChild(host);

  const translated = elementTranslator.translateElement(span);

  assert.equal(translated, true);
  assert.equal(span.childNodes.length, 2, '子节点数量不得变化');
  assert.equal(span.firstChild, textNode, '文本节点必须是同一个实例（原地改写）');
  assert.equal(span.lastChild, badge, '子元素不得被摘除或替换');
  assert.equal(badge.parentNode, span);
  assert.equal(span.textContent, '登录now');
});

test('替换时保留文本前后的空白', () => {
  const paragraph = document.createElement('p');
  paragraph.textContent = '  Pull request  ';
  document.body.appendChild(paragraph);

  elementTranslator.translateElement(paragraph);

  assert.equal(paragraph.textContent, '  拉取请求  ');
});

test('已翻译元素二次调用直接返回 false', () => {
  const button = document.createElement('button');
  button.textContent = 'Settings';
  document.body.appendChild(button);

  assert.equal(elementTranslator.translateElement(button), true);
  assert.equal(button.textContent, '设置');
  assert.equal(elementTranslator.translateElement(button), false);
});

test('父元素不递归改写子元素文本', () => {
  const container = document.createElement('div');
  const child = document.createElement('button');
  child.textContent = 'Pull request';
  container.appendChild(child);
  document.body.appendChild(container);

  assert.equal(elementTranslator.translateElement(container), false);
  assert.equal(child.textContent, 'Pull request', '子元素文本由自身命中处理，父元素不得越权改写');
});

test('hidden 元素不参与翻译', () => {
  const hidden = document.createElement('div');
  hidden.setAttribute('hidden', '');
  hidden.textContent = 'Sign in';
  document.body.appendChild(hidden);

  assert.equal(elementTranslator.translateElement(hidden), false);
  assert.equal(hidden.textContent, 'Sign in');
});

test('大容器的虚拟节点跳过内容指纹计算', () => {
  const container = document.createElement('div');
  for (let i = 0; i < 10; i++) {
    const span = document.createElement('span');
    span.textContent = 'Sign in';
    container.appendChild(span);
  }

  const node = new VirtualNode(container);

  assert.equal(node.contentHash, null, '容器不计算整棵子树的内容指纹');
  assert.equal(node.hasContentChanged(), false);
});

test('超长文本不做 Trie 部分匹配', () => {
  const longText = 'Sign in ' + 'a'.repeat(300);

  assert.equal(dictionaryManager.getTranslatedText(longText), null);
});

test('短文本仍走部分匹配', () => {
  assert.equal(dictionaryManager.getTranslatedText('Please Sign in now'), 'Please 登录 now');
});

test('被 React 拆成多个文本节点的整串文案仍能命中', () => {
  // 页面真实结构：Contribution<!-- --> settings —— 两个文本节点，分开查词典都落空
  const label = document.createElement('span');
  label.className = 'Button-label';
  label.appendChild(document.createTextNode('Contribution'));
  label.appendChild(document.createComment(''));
  label.appendChild(document.createTextNode(' settings'));
  document.body.appendChild(label);

  assert.equal(elementTranslator.translateElement(label), true);
  assert.equal(label.textContent.trim(), '贡献设置');
  assert.equal(label.childNodes.length, 3, '合并匹配也不得删除节点');
});

test('含子元素的统计句走模板整串翻译', () => {
  const heading = document.createElement('h2');
  heading.appendChild(document.createTextNode('12,899 '));
  const strong = document.createElement('strong');
  strong.textContent = 'contributions';
  heading.appendChild(strong);
  heading.appendChild(document.createTextNode(' in the last year'));
  document.body.appendChild(heading);

  // 数字在 strong 里、短语在文本节点里：逐节点只能翻半句，整串模板命中后整句中文
  assert.equal(elementTranslator.translateElement(heading), true);
  assert.equal(heading.textContent.trim(), '过去一年 12,899 次贡献');
});

test('非模板文本不做跨元素合并', () => {
  const box = document.createElement('div');
  box.appendChild(document.createTextNode('Hello '));
  const strong = document.createElement('strong');
  strong.textContent = 'World';
  box.appendChild(strong);
  document.body.appendChild(box);

  // 不含变量、不命中模板规则，子元素文本保持原文
  assert.equal(elementTranslator.translateElement(box), false);
  assert.equal(box.textContent, 'Hello World');
});

test('用户自定义标签保留原文，仓库可见性徽章照常翻译', () => {
  const userLabel = document.createElement('span');
  userLabel.className = 'Label Label--secondary';
  userLabel.setAttribute('style', '--label-r:255; --label-g:0; --label-b:0;');
  userLabel.textContent = 'beta';
  document.body.appendChild(userLabel);

  const badge = document.createElement('span');
  badge.className = 'Label Label--secondary';
  badge.textContent = 'Public';
  document.body.appendChild(badge);

  assert.equal(elementTranslator.translateElement(userLabel), false);
  assert.equal(userLabel.textContent, 'beta', '带自定义色的 Label 是用户内容');
  assert.equal(elementTranslator.translateElement(badge), true);
  assert.equal(badge.textContent, '公开');
});
