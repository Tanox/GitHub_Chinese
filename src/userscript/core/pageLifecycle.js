/**
 * 页面生命周期状态与卸载事件统一注册
 * @file src/userscript/core/pageLifecycle.js
 * @description 全脚本唯一的「页面是否正在卸载」事实源，以及统一的 beforeunload /
 *   unload / pagehide 注册清单。此前该状态在 6 个对象上各自维护一份、perfPanel 还读了一个
 *   从未被赋值的 window 全局，现统一收口到本模块。
 */

/** 页面卸载事件清单（三个事件覆盖刷新、关闭、往返缓存） */
export const PAGE_UNLOAD_EVENTS = ['beforeunload', 'unload', 'pagehide'];

/** @type {boolean} 页面是否进入卸载流程（模块级单例状态） */
let pageUnloading = false;

/**
 * 标记页面进入卸载流程（幂等，可重复调用）
 * @returns {void}
 */
export function markPageUnloading() {
  pageUnloading = true;
}

/**
 * 查询页面是否正在卸载
 * @returns {boolean} 正在卸载返回 true
 */
export function isPageUnloading() {
  return pageUnloading;
}

/**
 * 注册页面卸载处理
 * @param {Function} handler - 卸载回调
 * @param {(type: string, handler: Function) => void} [register] - 自定义注册器；
 *   默认直接绑定到 window（需要记录监听器以便清理的域可传入自己的注册器）
 * @returns {void}
 */
export function registerPageUnloadHandler(handler, register) {
  const add =
    register ||
    ((type, fn) => {
      window.addEventListener(type, fn);
    });
  for (const type of PAGE_UNLOAD_EVENTS) add(type, handler);
}
