/**
 * 浮动入口按钮拖动回归测试
 * @file tests/floating-button-drag.test.mjs
 * @description 覆盖三件事：坐标夹取不会把按钮留在屏幕外、拖动会写位置并抑制随后的 click、
 *   刷新后能按存储位置恢复。jsdom 没有布局，按钮的 getBoundingClientRect 全为 0，
 *   因此断言只针对 left/top 的计算与存储，不针对像素尺寸。
 */
/* global localStorage */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'https://github.com/',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = dom.window.localStorage;

const { clampToViewport, makeDraggable, restoreDragPosition, POSITION_STORAGE_KEY } =
  await import('../src/userscript/ui/configUI/dragController.js');

after(() => {
  dom.window.close();
});

const VIEW = { width: 1024, height: 768 };
const SIZE = { width: 52, height: 52 };

/** jsdom 未实现 PointerEvent，用 MouseEvent 构造同名事件即可驱动 pointer 监听 */
function pointer(type, x, y) {
  return new dom.window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true });
}

function createButton() {
  const button = dom.window.document.createElement('button');
  dom.window.document.body.appendChild(button);
  return button;
}

test('坐标夹取：越界回弹到视口内，合法坐标原样保留', () => {
  assert.deepEqual(clampToViewport(-100, -50, SIZE), { left: 8, top: 8 });
  assert.deepEqual(clampToViewport(5000, 5000, SIZE), {
    left: VIEW.width - SIZE.width - 8,
    top: VIEW.height - SIZE.height - 8,
  });
  assert.deepEqual(clampToViewport(300, 200, SIZE), { left: 300, top: 200 });
});

test('拖动写入位置并抑制随后的 click', () => {
  localStorage.removeItem(POSITION_STORAGE_KEY);
  const button = createButton();
  const isDragClick = makeDraggable(button);

  button.dispatchEvent(pointer('pointerdown', 100, 100));
  button.dispatchEvent(pointer('pointermove', 101, 101));
  // 小于阈值的抖动仍算点击：此时不应写入任何位置
  assert.equal(isDragClick(), false);
  assert.equal(button.style.left, '');

  button.dispatchEvent(pointer('pointermove', 200, 220));
  button.dispatchEvent(pointer('pointerup', 200, 220));

  assert.equal(button.style.left, '100px');
  assert.equal(button.style.top, '120px');
  assert.equal(button.style.right, 'auto');
  assert.equal(button.style.bottom, 'auto');
  assert.deepEqual(JSON.parse(localStorage.getItem(POSITION_STORAGE_KEY)), {
    left: 100,
    top: 120,
  });
  // 拖动结束后紧跟着的 click 必须被吃掉一次，且只吃一次
  assert.equal(isDragClick(), true);
  assert.equal(isDragClick(), false);
});

test('刷新后按存储位置恢复，越界记录回弹到视口内', () => {
  localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify({ left: 300, top: 200 }));
  const button = createButton();
  restoreDragPosition(button);
  assert.equal(button.style.left, '300px');
  assert.equal(button.style.top, '200px');

  localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify({ left: 5000, top: 5000 }));
  const outOfBounds = createButton();
  restoreDragPosition(outOfBounds);
  assert.equal(outOfBounds.style.left, `${VIEW.width - SIZE.width - 8}px`);
  assert.equal(outOfBounds.style.top, `${VIEW.height - SIZE.height - 8}px`);
});

test('无存储记录时保持样式里的默认右下角定位', () => {
  localStorage.removeItem(POSITION_STORAGE_KEY);
  const button = createButton();
  restoreDragPosition(button);
  assert.equal(button.style.left, '');
  assert.equal(button.style.top, '');
});
