/**
 * autoScroll 序列化闭包回归测试
 * @file tests/auto-scroll-evaluate.test.mjs
 * @version 1.17.0
 * @description 守护 page.evaluate 回调的自包含性：回调源码不得引用任何 Node 侧模块常量
 *   （典型为 SCROLL_PAUSE_MS），两个依赖值 steps/pauseMs 必须作为显式实参传入。
 *   用 mock page 捕获实参 + node:vm 模拟浏览器序列化边界，不启动真实浏览器、不引入新依赖。
 */
/* global document, window */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { autoScroll, SCROLL_STEPS, SCROLL_PAUSE_MS } from '../src/lib/page-navigation.js';

/**
 * 构造只记录 evaluate 实参的 mock page
 * @returns {{ calls: Array<{ fn: Function, args: any[] }>, evaluate: Function }}
 */
function createMockPage() {
  const calls = [];
  return {
    calls,
    async evaluate(fn, ...args) {
      calls.push({ fn, args });
    },
  };
}

/**
 * 按 puppeteer 的方式"序列化-重建"回调，并在不含 Node 模块常量的隔离沙箱中执行。
 * 若回调闭包引用 SCROLL_PAUSE_MS，重建后的函数在沙箱里会抛 ReferenceError，
 * 精确复现线上 bug；同时记录滚动位置与每步停顿，验证依赖值确实来自实参。
 * @param {Function} fn - page.evaluate 收到的回调
 * @param {any[]} args - 传给回调的实参
 * @param {number} [scrollHeight] - 模拟的页面高度
 * @returns {Promise<{ positions: number[], delays: number[] }>}
 */
async function runSerializedCallback(fn, args, scrollHeight = 900) {
  const positions = [];
  const delays = [];
  const sandbox = {
    document: { body: { scrollHeight } },
    window: { scrollTo: (_x, y) => positions.push(y) },
    setTimeout: (resolve, delay) => {
      delays.push(delay);
      resolve(); // 立即 resolve，避免测试真实等待 pauseMs
      return 0;
    },
  };
  vm.createContext(sandbox);
  const browserFn = vm.runInContext(`(${fn.toString()})`, sandbox, {
    filename: 'autoScroll-callback.js',
  });
  await browserFn(...args);
  return { positions, delays };
}

test('autoScroll 默认参数：evaluate 收到回调 + steps/pauseMs 两个显式实参，源码不引用模块常量', async () => {
  const page = createMockPage();
  await autoScroll(page);

  assert.equal(page.calls.length, 1);
  const { fn, args } = page.calls[0];
  assert.equal(typeof fn, 'function');
  const src = fn.toString();
  assert.doesNotMatch(src, /\bSCROLL_PAUSE_MS\b/, '回调源码不得引用 Node 侧 SCROLL_PAUSE_MS');
  assert.doesNotMatch(src, /\bSCROLL_STEPS\b/, '回调源码不得引用 Node 侧 SCROLL_STEPS');
  assert.equal(args.length, 2, 'steps 与 pauseMs 必须作为两个独立实参显式传入');
  assert.equal(args[0], SCROLL_STEPS);
  assert.equal(args[1], SCROLL_PAUSE_MS);
});

test('autoScroll 自定义 steps/pauseMs 经序列化后按实参滚动，不依赖闭包常量', async () => {
  const page = createMockPage();
  await autoScroll(page, { steps: 4, pauseMs: 7 });

  const { fn, args } = page.calls[0];
  assert.deepEqual(args, [4, 7]);
  const { positions, delays } = await runSerializedCallback(fn, args, 800);
  assert.deepEqual(positions, [200, 400, 600, 800, 0], '滚动步数与位置来自传入的 steps');
  assert.deepEqual(delays, [7, 7, 7, 7], '每步停顿来自传入的 pauseMs');
});

test('防护点自证：旧写法（回调闭包引用 SCROLL_PAUSE_MS）在沙箱中确实抛 ReferenceError', async () => {
  // 模拟回归前的写法：回调体直接引用 Node 侧模块常量，而非通过参数传入
  const buggyCallback = async (scrollSteps) => {
    const height = document.body.scrollHeight;
    for (let i = 1; i <= scrollSteps; i += 1) {
      window.scrollTo(0, (height * i) / scrollSteps);
      await new Promise((resolve) => setTimeout(resolve, SCROLL_PAUSE_MS));
    }
    window.scrollTo(0, 0);
  };

  await assert.rejects(
    () => runSerializedCallback(buggyCallback, [2]),
    /SCROLL_PAUSE_MS is not defined/,
  );
});
